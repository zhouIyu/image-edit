import { fabric } from 'fabric'
import { COLOR_LIST, EMIT_EVENT_MAP, emitter } from './constants'
import RightImage from '@/assets/imageEdit/right.png'
import WrongImage from '@/assets/imageEdit/wrong.png'

/**
 * 创建铅笔
 */
export function createPencil (canvas, options) {
  const pencil = new fabric.PencilBrush(canvas)
  pencil.color = options.color
  pencil.width = options.width
  canvas.freeDrawingBrush = pencil
  canvas.isDrawingMode = true
}

/**
 * 创建可编辑div
 */
export function createEditableDiv (canvas, points, distance, options, text = '') {
  const div = document.createElement('div')
  // 判断是否canvas 是否移动
  div.style.position = 'absolute'
  div.style.left = points.x + distance.dx + 'px'
  div.style.top = points.y + distance.dy + 'px'
  div.style.color = options.color
  div.style.padding = '5px'
  div.style.fontSize = options.fontSize + 'px'
  div.style.zIndex = 102
  div.style.outline = '2px solid #d1d1d1'
  div.style.borderRadius = '2px'
  div.style.userSelect = 'text'
  div.style.webkitUserSelect = 'text'
  div.innerText = text
  div.contentEditable = true
  const parentElm = canvas.wrapperEl.parentElement
  div.addEventListener('blur', () => {
    const text = div.innerText
    parentElm.removeChild(div)
    if (text !== '') {
      createEditText(canvas, points, distance, options, text)
    }
    emitter.emit(EMIT_EVENT_MAP.TEXT_EXIT_EDIT)
  })
  parentElm.appendChild(div)
  setTimeout(() => {
    div.focus()
    emitter.emit(EMIT_EVENT_MAP.TEXT_ENTER_EDIT)
  }, 0)
}

export function addTextEvent (canvas, text, distance) {
  text.on('editing:entered', () => {
    console.log('editing:entered')
    emitter.emit(EMIT_EVENT_MAP.TEXT_ENTER_EDIT)
    createEditableDiv(canvas, {
      x: text.left - 5,
      y: text.top - 5
    }, distance, {
      color: text.fill,
      fontSize: text.fontSize
    }, text.text)
    canvas.remove(text)
  })
}

/**
 * 创建个编辑文本
 */
export function createEditText (canvas, points, distance, options, str) {
  const text = new fabric.IText(str, {
    left: points.x + 5,
    top: points.y + 5,
    fill: options.color,
    fontSize: options.fontSize,
    hasControls: false,
    borderColor: options.color
  })

  addTextEvent(canvas, text, distance)

  canvas.add(text)
  canvas.renderAll()
}

/**
 * 创建椭圆
 * @param canvas
 * @param point
 * @returns {Ellipse}
 */
export function createEllipse (canvas, point) {
  const strokeWidth = 2
  const ellipse = new fabric.Ellipse({
    left: point.x,
    top: point.y,
    rx: 0,
    ry: 0,
    fill: 'transparent',
    stroke: COLOR_LIST[0],
    strokeWidth
  })
  canvas.add(ellipse)
  return ellipse
}

/**
 * 设置所有对象是否可选
 * @param canvas
 * @param selectable
 */
export function setAllObjectSelectable (canvas, selectable) {
  canvas.forEachObject(obj => {
    if (obj.uid === 'init-image') return
    obj.selectable = selectable
  })
  canvas.renderAll()
}

/**
 * 创建图片
 * @param canvas
 * @param url
 * @param option
 * @returns {Promise<void>}
 */
export async function createImageIcon (canvas, url, option) {
  return new Promise((resolve, reject) => {
    fabric.Image.fromURL(url, img => {
      img.set({
        scaleX: 0.35,
        scaleY: 0.35,
        left: option.left,
        top: option.top,
        originX: 'center',
        originY: 'center'
      })
      canvas.add(img)
      canvas.renderAll()
      resolve(img)
    }, { crossOrigin: 'anonymous' })
  })
}

export async function createRight (canvas, options) {
  return await createImageIcon(canvas, RightImage, options)
}

export async function createWrong (canvas, options) {
  return await createImageIcon(canvas, WrongImage, options)
}
