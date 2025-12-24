import mitt from 'mitt'

// 类型映射
export const TYPE_MAP = {
  MOVE: 'move',
  SELECT: 'select',
  PENCIL: 'pencil',
  TEXT: 'i-text',
  RIGHT: 'right',
  WRONG: 'wrong',
  ELLIPSE: 'ellipse'
}

// action映射
export const ACTION_MAP = {
  // 放大
  ZOOM_IN: 'zoomIn', // 缩小
  ZOOM_OUT: 'zoomOut', // 旋转
  ROTATE: 'rotate', // 撤销
  UNDO: 'undo', // 重做
  REDO: 'redo',
  REMOVE: 'remove'
}

// 事件总线
export const emitter = mitt()

// 事件
export const EMIT_EVENT_MAP = {
  READY: 'image-editor:ready',
  CHANGE_TYPE: 'image-editor:changeType',
  HISTORY_CHANGE: 'image-editor:historyChange',
  REMOVE_CHANGE: 'image-editor:removeChange',
  WHITEBOARD_CHANGE: 'image-editor:whiteboardChange',
  TEXT_EXIT_EDIT: 'image-editor:textExitEdit',
  TEXT_ENTER_EDIT: 'mage-editor:textEnterEdit'
}

// localStorage key
export const LOCAL_STORAGE_KEY = 'image_editor_correct'

// 颜色列表
export const COLOR_LIST = ['#ff2d2d', '#2d5bff', '#ffdf2d', '#20da59', '#000000', '#FFFFFF', '#8d6fc6', '#ee6c2d', '#f29b9d']

// 字号列表
export const FONT_SIZE_LIST = [12, 14, 16, 18, 20, 24, 28, 32]

// 铅笔粗细列表
export const PENCIL_WIDTH = [2, 4, 6, 8, 10]
