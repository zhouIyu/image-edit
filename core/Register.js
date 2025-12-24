import {
  COLOR_LIST, EMIT_EVENT_MAP, emitter, FONT_SIZE_LIST, PENCIL_WIDTH, TYPE_MAP
} from './constants'
import { fabric } from 'fabric'
import {
  createEditableDiv, createEllipse, createPencil, createRight, createWrong,
  setAllObjectSelectable
} from './createUtil'

export default class Register {
  type = TYPE_MAP.MOVE
  isMouseDown = false
  textEditing = false

  mouseDownPoint = {
    x: 0,
    y: 0
  }

  moveDistance = {
    dx: 0,
    dy: 0
  }

  activeObject = null

  pencilColor = COLOR_LIST[0]

  pencilWidth = PENCIL_WIDTH[0]

  textColor = COLOR_LIST[0]

  fontSize = FONT_SIZE_LIST[1]

  constructor (editor, canvas) {
    this.editor = editor
    this.canvas = canvas
    this.type = TYPE_MAP.MOVE
    this.addEvent()
  }

  addEvent () {
    // // 监听文本编辑事件
    emitter.on(EMIT_EVENT_MAP.TEXT_EXIT_EDIT, () => {
      setTimeout(() => {
        this.textEditing = false
      }, 100)
    })

    emitter.on(EMIT_EVENT_MAP.TEXT_ENTER_EDIT, () => {
      this.textEditing = true
    })

    this.canvas.on('selection:created', () => {
      if (this.textEditing) return
      emitter.emit(EMIT_EVENT_MAP.REMOVE_CHANGE, true)
    })

    this.canvas.on('selection:cleared', () => {
      emitter.emit(EMIT_EVENT_MAP.REMOVE_CHANGE, false)
    })

    this.canvas.on('mouse:down', this.handleMouseDown.bind(this))
    this.canvas.on('mouse:move', this.handleMouseMove.bind(this))
    this.canvas.on('mouse:up', this.handleMouseUp.bind(this))
    this.canvas.on('mouse:wheel', this.handleMouseWheel.bind(this))

    // 监听窗口变化
    window.addEventListener('resize', this.handleResize.bind(this))

    // 监听键盘事件
    window.addEventListener('keydown', this.handleKeyDown.bind(this))
  }

  handleResize () {
    const ele = this.canvas.wrapperEl.parentElement
    const width = ele.clientWidth
    const height = ele.clientHeight
    this.canvas.setDimensions({
      width,
      height
    })
  }

  setStrokeColor (color) {
    if (this.type === TYPE_MAP.PENCIL) {
      this.pencilColor = color
      this.changeType(TYPE_MAP.PENCIL)
    } else if (this.type === TYPE_MAP.TEXT) {
      this.textColor = color
    }
  }

  setStrokeWidth (width) {
    if (this.type === TYPE_MAP.PENCIL) {
      this.pencilWidth = width
      this.changeType(TYPE_MAP.PENCIL)
    } else if (this.type === TYPE_MAP.TEXT) {
      this.fontSize = width
    }
  }

  changeType (type) {
    this.type = type
    setAllObjectSelectable(this.canvas, this.type !== TYPE_MAP.MOVE)
    this.canvas.defaultCursor = 'crosshair'
    if (type === TYPE_MAP.MOVE) {
      this.canvas.defaultCursor = 'grab'
      this.canvas.discardActiveObject()
      this.canvas.selection = false
    } else if (type === TYPE_MAP.SELECT) {
      this.canvas.defaultCursor = 'default'
      this.canvas.selection = true
    } else if (type === TYPE_MAP.PENCIL) {
      this.canvas.defaultCursor = 'crosshair'
      createPencil(this.canvas, {
        color: this.pencilColor,
        width: this.pencilWidth
      })
    } else {
      this.canvas.discardActiveObject()
      setAllObjectSelectable(this.canvas, false)
    }
  }

  handleKeyDown (e) {
    const keyCode = e.keyCode
    if (this.textEditing) {
      return false
    }
    if (keyCode === 46 || keyCode === 8) {
      this.editor.handleRemove()
    }
  }

  handleMouseDown (e) {
    console.log('handleMouseDown')
    if (this.textEditing) {
      return false
    }
    this.isMouseDown = true
    this.mouseDownPoint = this.canvas.getPointer(e.e)

    // 判断是否选中了文字
    const activeObject = this.canvas.getActiveObject()
    if (activeObject && activeObject.type === TYPE_MAP.TEXT) {
      return
    }
    if (this.type === TYPE_MAP.TEXT) {
      this.handleCreateText(e)
    } else if (this.type === TYPE_MAP.ELLIPSE) {
      this.activeObject = createEllipse(this.canvas, this.mouseDownPoint)
    } else if (this.type === TYPE_MAP.RIGHT) {
      createRight(this.canvas, {
        left: this.mouseDownPoint.x,
        top: this.mouseDownPoint.y
      })
    } else if (this.type === TYPE_MAP.WRONG) {
      createWrong(this.canvas, {
        left: this.mouseDownPoint.x,
        top: this.mouseDownPoint.y
      })
    }
  }

  handleMouseMove (e) {
    if (!this.isMouseDown) {
      return false
    }

    if (this.type === TYPE_MAP.MOVE) {
      this.handleMoveCanvas(e)
    } else if (this.type === TYPE_MAP.ELLIPSE) {
      this.handleMoveEllipse(e)
      setAllObjectSelectable(this.canvas, false)
    }
    if (this.type !== TYPE_MAP.SELECT) {
      this.canvas.discardActiveObject()
      setAllObjectSelectable(this.canvas, false)
    }
  }

  handleMouseUp () {
    this.isMouseDown = false
    if (this.type === TYPE_MAP.MOVE) {
      this.canvas.defaultCursor = 'grab'
    } else if (this.type === TYPE_MAP.ELLIPSE) {
      this.canvas.add(this.activeObject)
      this.canvas.renderAll()
    }
    this.activeObject = null
  }

  // 移动画布
  handleMoveCanvas (e) {
    this.canvas.defaultCursor = 'grabbing'
    const {
      movementX,
      movementY
    } = e.e
    // 计算移动的距离
    this.moveDistance.dx += movementX
    this.moveDistance.dy += movementY
    const point = new fabric.Point(movementX, movementY)
    this.canvas.relativePan(point)
  }

  // 缩放画布
  handleMouseWheel (e) {
    if (this.type !== TYPE_MAP.MOVE) {
      return false
    }
    const { e: { deltaY } } = e
    const zoom = this.canvas.getZoom()
    const newZoom = zoom + deltaY / 1000
    // 最大放大倍数 5 倍 最小 0.2 倍
    if (newZoom < 0.2 || newZoom > 5) {
      return
    }
    this.canvas.zoomToPoint(new fabric.Point(e.e.offsetX, e.e.offsetY), newZoom)
  }

  // 处理创建文本
  handleCreateText (e) {
    if (this.textEditing) {
      return false
    }
    // 判断是否选中了文字
    this.textEditing = true
    createEditableDiv(this.canvas, this.mouseDownPoint, this.moveDistance, {
      color: this.textColor,
      fontSize: this.fontSize
    })
  }

  // 创建椭圆
  handleMoveEllipse (e) {
    if (!this.activeObject) {
      return false
    }
    const {
      x,
      y
    } = e.pointer
    const dx = x - this.mouseDownPoint.x
    const dy = y - this.mouseDownPoint.y
    const rx = Math.abs(dx) / 2
    const ry = Math.abs(dy) / 2
    const left = dx > 0 ? this.mouseDownPoint.x : this.mouseDownPoint.x - rx * 2
    const top = dy > 0 ? this.mouseDownPoint.y : this.mouseDownPoint.y - ry * 2
    this.activeObject.set({
      left,
      top,
      rx,
      ry
    })
    this.canvas.renderAll()
  }
}
