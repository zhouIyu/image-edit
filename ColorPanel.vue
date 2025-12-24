<template>
  <div class="image-scrawl_color-panel">
    <div class="size-container pencil" v-if="type === TYPE_MAP.PENCIL">
      <div
        class="size-item--pencil"
        :class="{ active: item === size }"
        v-for="item in sizeList"
        :key="item"
        @click.stop="handleSizeChange(item)"
      >
        <div class="pencil-spot"></div>
      </div>
    </div>
    <div class="size-container text" v-if="type === TYPE_MAP.TEXT">
      <span class="size-item--label">字号：</span>
      <select
        class="size-item--select"
        @change="handleSizeChange(+$event.target.value)"
      >
        <option
          v-for="item in sizeList"
          :key="item"
          :value="item"
        >
          {{ item }}
        </option>
      </select>
    </div>
    <div class="color-container">
      <template v-for="c in colors">
        <div
          :key="c"
          class="color-item"
          :class="{ active: c === color }"
          :style="{ background: c }"
          @click.stop="handleColorChange(c)"
        ></div>
      </template>
      <div class="color-item border-none"></div>
    </div>
  </div>
</template>

<script>
import { COLOR_LIST, FONT_SIZE_LIST, PENCIL_WIDTH, TYPE_MAP } from '@/components/ImageEdit/core/constants'

export default {
  name: 'ColorPanel',
  props: {
    type: {
      type: String,
      required: true
    },
    color: {
      type: String,
      required: true
    },
    size: {
      type: Number,
      required: true
    }
  },
  data () {
    return {
      colors: COLOR_LIST,
      TYPE_MAP: TYPE_MAP
    }
  },
  computed: {
    sizeList () {
      return this.type === TYPE_MAP.PENCIL ? PENCIL_WIDTH : FONT_SIZE_LIST
    }
  },
  methods: {
    handleSizeChange (size) {
      this.$emit('change', {
        type: this.type,
        size,
        color: this.color
      })
    },
    handleColorChange (color) {
      this.$emit('change', {
        type: this.type,
        size: this.size,
        color
      })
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

.image-scrawl_color-panel {
  padding: 15px 20px;
  box-sizing: border-box;
  width: 242px;
  height: 161px;
  background: #454961;
  box-shadow: 0px 0px 10px 0px rgba(17, 25, 51, 0.6);
  border-radius: 6px;
  opacity: 0.9;
  position: absolute;
  left: 30px;

  .size-container {
    width: 100%;
    height: 37px;
    @include flex();
    margin-bottom: 15px;
    border-bottom: solid 1px rgba(255, 255, 255, 0.15);

    &.text {
      display: flex;
      align-items: center;
      justify-content: space-between;

      .size-item--label {
        color: #fff;
        font-size: 14px;
        margin-right: 10px;
      }

      .size-item--select {
        flex: 1;
        height: 24px;
        border: none;
        border-radius: 4px;
        color: #fff;
        font-size: 14px;
        cursor: pointer;
        background: transparent;
        outline: none;
      }
    }
  }

  .size-item--pencil {
    width: 22px;
    height: 22px;
    margin-right: 15px;
    @include flex();

    &:hover,
    &.active {
      .pencil-spot {
        background: #fff;
      }
    }

    .pencil-spot {
      background: #9799aa;
      border-radius: 50%;
      cursor: pointer;
    }

    $size: 5;
    @for $index from 1 through 5 {
      &:nth-of-type(#{$index}) .pencil-spot {
        $_size: $size + $index * 2;
        width: #{$_size}px;
        height: #{$_size}px;
      }
    }
  }

  .color-container {
    width: 100%;
    height: 84px;
    flex-wrap: wrap;
    @include flex();
  }

  .color-item {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 1px solid #000;
    margin-right: 15px;
    margin-bottom: 15px;
    cursor: pointer;

    &:hover,
    &.active {
      border: 1px solid #fff;
    }

    &.border-none {
      border-color: transparent;
    }
  }
}
</style>
