import { fabric } from 'fabric'
import { emitter, EMIT_EVENT_MAP, TYPE_MAP, ACTION_MAP } from './constants'
import Register from './Register'
import History from './History'
import {
  getEditorHistory, setEditorHistory
} from '@/components/ImageEdit/core/db'

export default class CoreEditor {
  isOpenWhiteBoard = false
  image = null
  type = ''
  angle = 0
  cacheKey = ''
  whiteboardCacheKey = ''

  constructor(el, url) {
    if (!el) {
      throw new Error('el is required')
    }
    if (!url) {
      throw new Error('url is required')
    }
    this.url = url
    this.el = el
  }

  async init(key) {
    this.initCanvas()
    this.cacheKey = key
    this.whiteboardCacheKey = key + '-whiteboard'
    // 初始化历史记录
    this.history = new History(this.canvas, key)
    const hasHistory = await this.history.init()
    // 如果有历史记录，不需要重新初始化图片
    if (hasHistory) {
      this.image = this.canvas.getObjects()[0]
      this.image.set({
        uid: 'init-image',
        selectable: false
      })
      this.angle = this.image.angle
    } else {
      // 初始化图片
      await this.initImage()
      this.history.clear()
    }
    await this.initWhiteBoard(true)
    this.register = new Register(this, this.canvas)
    this.setType(TYPE_MAP.MOVE)
    emitter.emit(EMIT_EVENT_MAP.READY, {
      whiteboard: this.isOpenWhiteBoard
    })
  }

  // 初始化canvas
  initCanvas() {
    const ele = document.getElementById(this.el)
    const parentEle = ele.parentElement
    const width = parentEle.clientWidth
    const height = parentEle.clientHeight
    this.canvas = new fabric.Canvas(this.el, {
      width,
      height,
      selection: false,
      stopContextMenu: true,
      preserveObjectStacking: true
    })
    this.createStaticCanvas(parentEle)
  }

  //  创建StaticCanvas
  createStaticCanvas(parentEle) {
    const ele = document.createElement('canvas')
    ele.style.width = '100%'
    ele.style.height = '100%'
    ele.style.position = 'absolute'
    ele.style.top = '0'
    ele.style.left = '0'
    ele.style.display = 'none'
    ele.style.pointerEvents = 'none'
    parentEle.appendChild(ele)
    this.staticCanvas = new fabric.StaticCanvas(ele, {
      width: parentEle.clientWidth,
      height: parentEle.clientHeight,
      preserveObjectStacking: true
    })
  }

  // 同步主画布到静态画布
  syncToStaticCanvas() {
    this.staticCanvas.clear()
    const objects = this.canvas.getObjects()
    if (this.isOpenWhiteBoard) {
      this.staticCanvas.set({
        backgroundColor: '#fff'
      })
    } else {
      this.staticCanvas.set({
        backgroundColor: 'transparent'
      })
    }
    objects.forEach(obj => {
      // 克隆对象以避免引用问题
      const clonedObj = fabric.util.object.clone(obj)
      // 保持原始属性
      clonedObj.set({
        left: obj.left,
        top: obj.top,
        scaleX: obj.scaleX,
        scaleY: obj.scaleY,
        angle: obj.angle,
        opacity: obj.opacity,
        visible: obj.visible,
        selectable: false,
        evented: false
      })
      this.staticCanvas.add(clonedObj)
    })
    this.staticCanvas.renderAll()
  }

  // 初始化图片
  async initImage() {
    return new Promise((resolve, reject) => {
      fabric.Image.fromURL(this.url, image => {
        const height = this.canvas.height > image.height
          ? image.height
          : this.canvas.height
        const scale = height / image.height
        const left = this.canvas.width / 2
        const top = this.canvas.height / 2
        image.set({
          selectable: false,
          originX: 'center',
          originY: 'center',
          top,
          left,
          scaleX: scale,
          scaleY: scale,
          uid: 'init-image'
        })
        this.canvas.add(image)
        this.image = image
        resolve(image)
      }, { crossOrigin: 'anonymous' })
    })
  }

  setWhiteBoard() {
    // 获取白板状态
    const clipPath = this.isOpenWhiteBoard ? null : this.image
    const backgroundColor = this.isOpenWhiteBoard ? '#fff' : 'transparent'
    this.canvas.clipPath = clipPath
    this.canvas.set({ backgroundColor })
    this.canvas.renderAll()
  }

  async initWhiteBoard() {
    this.isOpenWhiteBoard = await getEditorHistory(this.whiteboardCacheKey)
    this.setWhiteBoard()
  }

  // 切换白板
  toggleWhiteBoard() {
    this.isOpenWhiteBoard = !this.isOpenWhiteBoard
    this.setWhiteBoard()
    setEditorHistory(this.whiteboardCacheKey, this.isOpenWhiteBoard)
  }

  // 设置所有对象是否可选
  setType(type) {
    this.canvas.isDrawingMode = false
    this.register.changeType(type)
    this.canvas.renderAll()
  }

  getCenterPoint() {
    const canvas = this.canvas
    const width = canvas.width
    const height = canvas.height
    const centerX = width / 2
    const centerY = height / 2
    return {
      x: centerX,
      y: centerY
    }
  }

  setZoom(isZoomIn) {
    const val = isZoomIn ? 0.1 : -0.1
    let zoom = this.canvas.getZoom() + parseFloat(val)
    zoom = Math.max(0.2, zoom)
    zoom = Math.min(5, zoom)
    const point = this.getCenterPoint()
    this.canvas.zoomToPoint(point, zoom)
  }

  async setRotate() {
    // 删除所有对象
    this.canvas.clear()
    // 旋转角度
    this.angle += 90
    this.angle = this.angle % 360
    // 重新添加图片
    this.image.set({
      angle: this.angle
    })
    this.canvas.add(this.image)
    await this.initWhiteBoard()
    // 删除历史记录
    await this.history.clear()
  }

  setAction(action) {
    console.log('setAction', action)
    if (action === ACTION_MAP.ZOOM_IN) {
      this.setZoom(true)
    } else if (action === ACTION_MAP.ZOOM_OUT) {
      this.setZoom(false)
    } else if (action === ACTION_MAP.ROTATE) {
      this.setRotate()
    } else if (action === ACTION_MAP.UNDO) {
      this.history.undo()
      this.setType(this.register.type)
    } else if (action === ACTION_MAP.REDO) {
      this.history.redo()
      this.setType(this.register.type)
    } else if (action === ACTION_MAP.REMOVE) {
      this.handleRemove()
    }
  }

  handleRemove() {
    if (this.register.textEditing) return
    const activeObjects = this.canvas.getActiveObjects()
    if (activeObjects.length > 0) {
      activeObjects.forEach((item) => {
        this.canvas.remove(item)
      })
      this.canvas.requestRenderAll()
      this.canvas.discardActiveObject()
      this.history.onSave()
    }
  }

  setStrokeColor(color) {
    this.register.setStrokeColor(color)
  }

  setStrokeWidth(width) {
    this.register.setStrokeWidth(width)
  }

  // 判断是否有绘制
  hasDraw() {
    const objects = this.canvas.getObjects()
    return objects.length > 1
  }

  // 获取图片base64
  getDataURL() {
    // 判断是否开启白板
    // 如果开启白板，返回整个canvas的base64；
    // 如果没有开启白板，返回图片区域的base64
    let option = null
    if (this.isOpenWhiteBoard) {
      option = this.getAllAreaDataURL()
    } else {
      option = this.getImageObject(this.image)
    }

    // 同步主画布到静态画布
    this.syncToStaticCanvas()

    return this.staticCanvas.toDataURL({
      ...option,
      format: 'jpeg',
      quality: 1,
      enableRetinaScaling: true
    })
  }

  getImageObject(obj) {
    let { left, top, width, height, scaleX: scale } = obj
    // 判断是否旋转
    if (obj.uid === 'init-image') {
      if (this.angle % 180 !== 0) {
        const temp = width
        width = height
        height = temp
      }
    }
    const zoomedWidth = width * scale
    const zoomedHeight = height * scale
    left = left - zoomedWidth / 2
    top = top - zoomedHeight / 2
    return {
      left,
      top,
      width: zoomedWidth,
      height: zoomedHeight
    }
  }

  // 获取对象的矩形区域, 归一化参数到左上角
  getObjectRect(obj) {
    let _obj = null
    if (obj.type === 'image') {
      _obj = this.getImageObject(obj)
    } else {
      _obj = obj
    }
    return {
      left: _obj.left,
      top: _obj.top,
      bottom: _obj.top + _obj.height,
      right: _obj.left + _obj.width
    }
  }

  // 获取所有数据base64
  getAllAreaDataURL() {
    const objects = this.canvas.getObjects()
    let left = objects.reduce((min, obj) => {
      const rect = this.getObjectRect(obj)
      return Math.min(min, rect.left)
    }, Infinity)
    let top = objects.reduce((min, obj) => {
      const rect = this.getObjectRect(obj)
      return Math.min(min, rect.top)
    }, Infinity)
    const right = objects.reduce((max, obj) => {
      const rect = this.getObjectRect(obj)
      return Math.max(max, rect.right)
    }, 0)
    const bottom = objects.reduce((max, obj) => {
      const rect = this.getObjectRect(obj)
      return Math.max(max, rect.bottom)
    }, 0)
    // 添加padding
    const padding = 5
    const width = right - left + padding * 2
    const height = bottom - top + padding * 2
    left = left - padding
    top = top - padding
    return {
      left,
      top,
      width,
      height
    }
  }
}
