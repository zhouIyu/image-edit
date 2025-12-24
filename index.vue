<template>
  <div class="image-editor" v-loading="loading">
    <div class="image-editor__mask"></div>
    <div class="image-editor__body">
      <div class="image-editor__container">
        <canvas id="canvas" ref="canvas"></canvas>
      </div>
      <div class="image-editor__tool">
        <div class="image-editor__tool_left">
          <div
            class="icon move"
            :class="{ active: activeType === TYPE_MAP.MOVE }"
            @click="setType(TYPE_MAP.MOVE)"
          ></div>
          <div
            class="icon select"
            :class="{ active: activeType === TYPE_MAP.SELECT }"
            @click="setType(TYPE_MAP.SELECT)"
          ></div>
          <div
            class="icon pencil"
            :class="{ active: activeType === TYPE_MAP.PENCIL }"
            @click.stop.prevent="setType(TYPE_MAP.PENCIL)"
            @mouseover="showPencilPanel = true"
            @mouseleave="showPencilPanel = false"
          >
            <ColorPanel
              v-show="showPencilPanel"
              :type="TYPE_MAP.PENCIL"
              :size="pencilWidth"
              :color="pencilColor"
              @change="handlePanelChange"
            />
          </div>
          <div
            class="icon text"
            :class="{ active: activeType === TYPE_MAP.TEXT }"
            @click.stop.prevent="setType(TYPE_MAP.TEXT)"
            @mouseover="showTextPanel = true"
            @mouseleave="showTextPanel = false"
          >
            <ColorPanel
              v-show="showTextPanel"
              :type="TYPE_MAP.TEXT"
              :size="textFontSize"
              :color="textColor"
              @change="handlePanelChange"
            />
          </div>
          <div
            class="icon right"
            :class="{ active: activeType === TYPE_MAP.RIGHT }"
            @click="setType(TYPE_MAP.RIGHT)"
          ></div>
          <div
            class="icon wrong"
            :class="{ active: activeType === TYPE_MAP.WRONG }"
            @click="setType(TYPE_MAP.WRONG)"
          ></div>
          <div
            class="icon circle"
            :class="{ active: activeType === TYPE_MAP.ELLIPSE }"
            @click="setType(TYPE_MAP.ELLIPSE)"
          ></div>
          <div class="icon whiteboard" :class="{active: activeWhiteBoard}" @click="toggleWhiteBoard">
          </div>
          <div class="icon undo" :class="{active: canUndo}" @click="doAction(ACTION_MAP.UNDO)"></div>
          <div class="icon redo" :class="{active: canRedo}" @click="doAction(ACTION_MAP.REDO)"></div>
          <div class="icon remove" :class="{active: canRemove}" @click="doAction(ACTION_MAP.REMOVE)"></div>
        </div>
        <div class="image-editor__tool_right">
          <div class="icon zoomIn" @click="doAction(ACTION_MAP.ZOOM_IN)"></div>
          <div class="icon zoomOut" @click="doAction(ACTION_MAP.ZOOM_OUT)"></div>
          <div class="icon rotate" @click="doAction(ACTION_MAP.ROTATE)"></div>
        </div>
      </div>
      <div class="image-editor__footer">
        <el-button @click="onCancel">取消</el-button>
        <el-button type="primary" @click="onsubmit">确认</el-button>
      </div>
    </div>
  </div>
</template>

<script>
import Editor from './core/Editor'
import {
  ACTION_MAP, COLOR_LIST, EMIT_EVENT_MAP, emitter, FONT_SIZE_LIST, PENCIL_WIDTH, TYPE_MAP
} from '@/components/ImageEdit/core/constants'
import ColorPanel from '@/components/ImageEdit/ColorPanel'
import { readBase64AsFile, uploadFile } from '@/utils/upload'
import { sensorsTrack } from '@/views/CompositeCloud/lib/sensor'

export default {
  name: 'ImageEdit',
  components: { ColorPanel },
  computed: {
    ACTION_MAP () {
      return ACTION_MAP
    },
    TYPE_MAP () {
      return TYPE_MAP
    }
  },
  props: {
    url: {
      type: String,
      required: true
    },
    index: {
      type: Number,
      default: 0
    }
  },
  data () {
    return {
      editor: null,
      activeType: TYPE_MAP.MOVE,
      textColor: COLOR_LIST[0],
      textFontSize: FONT_SIZE_LIST[1],
      pencilColor: COLOR_LIST[0],
      pencilWidth: PENCIL_WIDTH[0],
      showTextPanel: false,
      showPencilPanel: false,
      activeWhiteBoard: false,
      loading: false,
      canRedo: false,
      canUndo: false,
      canRemove: false
    }
  },
  created () {
    // 禁止滚动
    document.body.style.overflow = 'hidden'
  },
  mounted () {
    this.loading = true
    this.editor = new Editor('canvas', this.url)
    const {
      student_id,
      assignment_id,
      org_class_id,
      org_lesson_id,
      lesson_id
    } = this.$route.query
    const key = `${student_id}_${assignment_id}_${org_class_id}_${org_lesson_id}_${lesson_id}_${this.index}`
    this.editor.init(key)
    emitter.on(EMIT_EVENT_MAP.READY, ({ whiteboard }) => {
      this.loading = false
      this.activeWhiteBoard = whiteboard
    })
    emitter.on(EMIT_EVENT_MAP.CHANGE_TYPE, () => {
      this.activeType = this.editor.type
    })
    emitter.on(EMIT_EVENT_MAP.HISTORY_CHANGE, ({
      canRedo,
      canUndo
    }) => {
      this.canRedo = canRedo
      this.canUndo = canUndo
    })
    emitter.on(EMIT_EVENT_MAP.REMOVE_CHANGE, (canRemove) => {
      this.canRemove = canRemove
    })
  },
  destroyed () {
    // 恢复滚动
    document.body.style.overflow = ''
  },
  methods: {
    toggleWhiteBoard () {
      this.activeWhiteBoard = !this.activeWhiteBoard
      this.editor.toggleWhiteBoard()
    },
    setType (type) {
      this.activeType = type
      this.editor.setType(type)
      this.setSensorsTrack(type)
    },
    doAction (action) {
      this.setSensorsTrack(action)
      if (action === ACTION_MAP.ROTATE) {
        if (this.editor.hasDraw()) {
          return this.$confirm('旋转图片，所有编辑内容会丢失，是否继续?', '提示', {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }).then(() => {
            this.editor.setAction(action)
          }).catch(() => {})
        }
      } else if (action === ACTION_MAP.REMOVE) {
        if (!this.canRemove) {
          return
        }
      } else if (action === ACTION_MAP.UNDO) {
        if (!this.canUndo) {
          return
        }
      } else if (action === ACTION_MAP.REDO) {
        if (!this.canRedo) {
          return
        }
      }
      this.editor.setAction(action)
    },
    handlePanelChange ({
      color,
      size,
      type
    }) {
      if (this.activeType !== type) {
        this.setType(type)
      }
      if (type === TYPE_MAP.PENCIL) {
        this.pencilColor = color
        this.pencilWidth = size
      } else {
        this.textColor = color
        this.textFontSize = size
      }
      this.editor.setStrokeColor(color)
      this.editor.setStrokeWidth(size)
    },
    setSensorsTrack (type) {
      const typeMap = {
        [TYPE_MAP.RIGHT]: 'Right',
        [TYPE_MAP.WRONG]: 'Wrong',
        [TYPE_MAP.ELLIPSE]: 'Circle',
        [TYPE_MAP.MOVE]: 'Move',
        [TYPE_MAP.SELECT]: 'SELECT',
        [TYPE_MAP.PENCIL]: 'Pen',
        [TYPE_MAP.TEXT]: 'Text',
        [ACTION_MAP.UNDO]: 'Revoke',
        [ACTION_MAP.REDO]: 'Recovery',
        [ACTION_MAP.REMOVE]: 'Delete',
        [ACTION_MAP.ZOOM_IN]: 'Enlarge',
        [ACTION_MAP.ZOOM_OUT]: 'Reduce',
        [ACTION_MAP.ROTATE]: 'Rotate',
        whiteboard: 'Whiteboard'
      }
      const name = 'PCAssignmentEdit_' + typeMap[type]
      sensorsTrack(name)
    },

    async onsubmit () {
      let url = ''
      if (!this.editor.hasDraw()) {
        url = this.url
      } else {
        // 添加loading
        this.loading = true
        this.imgBase64 = this.editor.getDataURL()
        const file = readBase64AsFile(this.imgBase64, '涂鸦.png')
        const res = await uploadFile(file, 'homework')
        this.loading = false
        if (res) {
          url = res
          console.log(url)
        } else {
          return this.$message.error('上传失败')
        }
      }
      this.$emit('ok', url)
    },
    onCancel () {
      return this.$emit('cancel')
    }
  }
}
</script>

<style lang="scss" scoped>
@mixin flex($justify: center, $align: center, $direction: row) {
  display: flex;
  justify-content: $justify;
  align-items: $align;
  flex-direction: $direction;
}

.image-editor {
  min-width: 1048px;
  width: 100%;
  height: 100%;
  z-index: 100;
  position: fixed;
  inset: 0;

  &__mask {
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.5);
    position: absolute;
    top: 0;
    left: 0;
  }

  &__body {
    width: 100%;
    height: 100%;
    position: relative;
    z-index: 100;
  }

  &__container {
    width: 100%;
    height: calc(100% - 60px);
    display: flex;
    justify-content: center;
  }

  &__tool {
    & > div {
      width: 50px;
      background-color: #454961;
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      opacity: 0.9;
      @include flex(center, center, column);
    }

    .icon {
      width: 24px;
      height: 24px;
      padding: 4px;
      margin-bottom: 8px;
      position: relative;
      box-sizing: content-box;
      cursor: pointer;
      color: #fffdef;
      font-size: 20px;
      display: flex;
      align-items: center;
      justify-content: center;

      &.whiteboard {
        font-size: 12px;
      }

      &:last-child {
        margin-bottom: 0;
      }

      @each $item in right, wrong, circle, select, pencil, text, undo, redo, zoomIn,
      zoomOut, rotate, move, whiteboard, remove {
        &.#{$item} {
          background-image: url(~@/assets/imageEdit/icons/#{$item}.png);
          background-repeat: no-repeat;
          background-size: 100% 100%;
          background-origin: content-box;

          &:hover,
          &.active {
            background-color: #282a37;
            background-image: url(~@/assets/imageEdit/icons/#{$item}_active.png);
            border-radius: 2px;
          }
        }
      }

      &.undo, &.redo, &.remove {
        cursor: not-allowed;

        &:hover {
          background-color: transparent !important;
        }

        &.active {
          cursor: pointer;

          &:hover {
            background-color: #282a37 !important;
          }
        }
      }
    }

    &_left {
      height: 450px;
      left: 0;
      border-radius: 0px 10px 10px 0px;
    }

    &_right {
      height: 130px;
      right: 0;
      border-radius: 10px 0px 0px 10px;
    }
  }

  &__footer {
    width: 100%;
    height: 60px;
    background: #fff;
    display: flex;
    justify-content: center;
    align-items: center;
  }
}
</style>
