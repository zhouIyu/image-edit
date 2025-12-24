import {
  emitter, EMIT_EVENT_MAP, LOCAL_STORAGE_KEY, TYPE_MAP
} from './constants'
import { getEditorHistory, removeEditorHistory, setEditorHistory } from './db'
import { addTextEvent } from './createUtil'

export default class History {
  processing = false

  undoStack = []
  redoStack = []

  canvas = null

  current = null

  constructor (canvas, key) {
    this.canvas = canvas
    this.key = key || LOCAL_STORAGE_KEY
  }

  async init () {
    const history = await getEditorHistory(this.key)
    if (history) {
      this.current = JSON.parse(history)
      await this.loadHistory()
    } else {
      this.current = this.getJson()
    }
    this.addEvent()
    this.fireHistoryChange()
    return !!history
  }

  addEvent () {
    // 监听画布事件
    this.canvas.on('object:added', this.onSave.bind(this))
    this.canvas.on('object:modified', this.onSave.bind(this))
  }

  fireHistoryChange () {
    emitter.emit(EMIT_EVENT_MAP.HISTORY_CHANGE, {
      canUndo: this.canUndo(),
      canRedo: this.canRedo()
    })
    setEditorHistory(this.key, JSON.stringify(this.current))
  }

  getJson () {
    return JSON.stringify(this.canvas.toDatalessJSON())
  }

  onSave (e) {
    if (this.processing) return
    if (!e || (e.target && !e.target.excludeFromExport)) {
      const json = this.current
      this.undoStack.push(json)
      this.current = this.getJson()
      this.fireHistoryChange()
    }
  }

  async loadHistory () {
    return new Promise(resolve => {
      this.canvas.loadFromJSON(this.current, () => {
        // 处理文字失去监听事件的问题
        const objects = this.canvas.getObjects()
        const texts = objects.filter(item => item.type === TYPE_MAP.TEXT)
        texts.forEach(text => {
          const distance = {
            dx: 0,
            dy: 0
          }
          text.set({
            hasControls: false,
            borderColor: 'red'
          })
          addTextEvent(this.canvas, text, distance)
        })
        const images = this.canvas.getObjects()[0]
        images.set({
          uid: 'init-image',
          selectable: false
        })
        this.canvas.renderAll()
        this.processing = false
        resolve()
      })
    })
  }

  canUndo () {
    return this.undoStack.length > 0
  }

  async undo () {
    this.processing = true
    const currentHistory = this.undoStack.pop()
    if (currentHistory) {
      this.redoStack.push(this.getJson())
      this.current = currentHistory
      await this.loadHistory()
      this.fireHistoryChange()
    } else {
      this.processing = false
    }
  }

  canRedo () {
    return this.redoStack.length > 0
  }

  async redo () {
    this.processing = true
    const currentHistory = this.redoStack.pop()

    if (currentHistory) {
      this.undoStack.push(this.getJson())
      this.current = currentHistory
      await this.loadHistory()
      this.fireHistoryChange()
    } else {
      this.processing = false
    }
  }

  async clear () {
    this.undoStack = []
    this.redoStack = []
    this.current = this.getJson()
    this.fireHistoryChange()
    await removeEditorHistory(this.key)
  }
}
