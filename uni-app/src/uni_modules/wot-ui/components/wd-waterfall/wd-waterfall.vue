<template>
  <view :class="`wd-waterfall ${customClass}`" :style="customStyle">
    <view v-for="(section, sectionIndex) in sectionsData" :key="section.key" class="wd-waterfall__section" :style="getSectionStyle(sectionIndex)">
      <!-- 通栏跨列项（两层 v-for 生成复合字符串插槽键，避免小程序端单层数字索引产生稀疏数组 null 项落入默认插槽） -->
      <view v-if="section.type === 'span' && section.entry" :class="`wd-waterfall__span ${customItemClass}`" @click="handleSpanClick(section.entry)">
        <template v-for="spanEntry in [section.entry]" :key="spanEntry.key">
          <slot name="span" :item="spanEntry.item" :index="spanEntry.index" />
        </template>
      </view>

      <!-- 按列具名插槽模式（2 列使用 #left / #right，其余使用 #column） -->
      <view v-else-if="useColumnSlot && columnCount === 2" class="wd-waterfall__columns">
        <view
          :class="`wd-waterfall__column ${sectionIndex === activeMasonryIndex ? 'wd-waterfall__column--active' : ''} ${customColumnClass}`"
          :style="getColumnStyle(0)"
        >
          <template v-for="colIdx in [0]" :key="colIdx">
            <slot name="left" :list="getSectionColumnItems(sectionIndex, colIdx)" :load-tokens="getSectionColumnLoadTokens(sectionIndex, colIdx)" />
          </template>
        </view>
        <view
          :class="`wd-waterfall__column ${sectionIndex === activeMasonryIndex ? 'wd-waterfall__column--active' : ''} ${customColumnClass}`"
          :style="getColumnStyle(1)"
        >
          <template v-for="colIdx in [1]" :key="colIdx">
            <slot name="right" :list="getSectionColumnItems(sectionIndex, colIdx)" :load-tokens="getSectionColumnLoadTokens(sectionIndex, colIdx)" />
          </template>
        </view>
      </view>

      <view v-else-if="useColumnSlot" class="wd-waterfall__columns">
        <view
          v-for="(col, colIndex) in section.columns"
          :key="colIndex"
          :class="`wd-waterfall__column ${sectionIndex === activeMasonryIndex ? 'wd-waterfall__column--active' : ''} ${customColumnClass}`"
          :style="getColumnStyle(colIndex)"
        >
          <slot
            name="column"
            :list="getSectionColumnItems(sectionIndex, colIndex)"
            :load-tokens="getSectionColumnLoadTokens(sectionIndex, colIndex)"
            :column-index="colIndex"
          />
        </view>
      </view>

      <!-- 默认单项插槽模式 -->
      <view v-else class="wd-waterfall__columns">
        <view
          v-for="(col, colIndex) in section.columns"
          :key="colIndex"
          :class="`wd-waterfall__column ${sectionIndex === activeMasonryIndex ? 'wd-waterfall__column--active' : ''} ${customColumnClass}`"
          :style="getColumnStyle(colIndex)"
        >
          <view
            v-for="(entry, itemIndex) in col"
            :key="entry.key"
            :class="`wd-waterfall__item ${customItemClass}`"
            :style="getItemStyle(itemIndex)"
            @click="handleItemClick(entry, colIndex, itemIndex)"
          >
            <slot :item="entry.item" :index="entry.index" :column-index="colIndex" :item-index="itemIndex" :load-token="entry.loadToken" />
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script lang="ts">
export default {
  name: 'wd-waterfall',
  options: {
    addGlobalClass: true,
    // #ifndef MP-TOUTIAO
    virtualHost: true,
    // #endif
    styleIsolation: 'shared'
  }
}
</script>

<script lang="ts" setup>
import { waterfallProps, type WaterfallChangePayload, type WaterfallExpose, type WaterfallItemClickPayload } from './types'
import { useWaterfall } from './use-waterfall'

const props = defineProps(waterfallProps)

const emit = defineEmits<{
  'load-start': []
  'load-end': [payload: WaterfallChangePayload]
  change: [payload: WaterfallChangePayload]
  'item-click': [payload: WaterfallItemClickPayload]
}>()

const {
  columnCount,
  sectionsData,
  activeMasonryIndex,
  getSectionStyle,
  getColumnStyle,
  getItemStyle,
  getSectionColumnItems,
  getSectionColumnLoadTokens,
  handleItemClick,
  handleSpanClick,
  expose
} = useWaterfall(props, emit)

defineExpose<WaterfallExpose>(expose)
</script>

<style lang="scss">
@use './index.scss';
</style>
