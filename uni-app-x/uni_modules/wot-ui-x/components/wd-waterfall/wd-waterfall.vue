<template>
  <view :class="['wd-waterfall', props.customClass]" :style="props.customStyle">
    <view v-for="(section, sectionIndex) in sectionsData" :key="section.key" class="wd-waterfall__section" :style="getSectionStyle(sectionIndex)">
      <view
        v-if="section.type === 'span' && section.entry"
        :class="['wd-waterfall__span', props.customItemClass]"
        @click="handleSpanClick(section.entry)"
      >
        <template v-for="spanEntry in [section.entry]" :key="spanEntry.key">
          <slot name="span" :item="spanEntry.item" :index="spanEntry.index" />
        </template>
      </view>

      <view v-else-if="props.useColumnSlot && columnCount === 2" class="wd-waterfall__columns">
        <view
          :class="['wd-waterfall__column', sectionIndex === activeMasonryIndex ? 'wd-waterfall__column--active' : '', props.customColumnClass]"
          :style="getColumnStyle(0)"
        >
          <template v-for="colIdx in [0]" :key="colIdx">
            <slot name="left" :list="getSectionColumnItems(sectionIndex, colIdx)" :load-tokens="getSectionColumnLoadTokens(sectionIndex, colIdx)" />
          </template>
        </view>
        <view
          :class="['wd-waterfall__column', sectionIndex === activeMasonryIndex ? 'wd-waterfall__column--active' : '', props.customColumnClass]"
          :style="getColumnStyle(1)"
        >
          <template v-for="colIdx in [1]" :key="colIdx">
            <slot name="right" :list="getSectionColumnItems(sectionIndex, colIdx)" :load-tokens="getSectionColumnLoadTokens(sectionIndex, colIdx)" />
          </template>
        </view>
      </view>

      <view v-else-if="props.useColumnSlot" class="wd-waterfall__columns">
        <view
          v-for="(col, colIndex) in section.columns"
          :key="colIndex"
          :class="['wd-waterfall__column', sectionIndex === activeMasonryIndex ? 'wd-waterfall__column--active' : '', props.customColumnClass]"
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

      <view v-else class="wd-waterfall__columns">
        <view
          v-for="(col, colIndex) in section.columns"
          :key="colIndex"
          :class="['wd-waterfall__column', sectionIndex === activeMasonryIndex ? 'wd-waterfall__column--active' : '', props.customColumnClass]"
          :style="getColumnStyle(colIndex)"
        >
          <view
            v-for="(entry, itemIndex) in col"
            :key="entry.key"
            :class="['wd-waterfall__item', props.customItemClass]"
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

<script setup lang="ts">
import { waterfallProps, type WaterfallChangePayload, type WaterfallExpose, type WaterfallItemClickPayload } from './types'
import { useWaterfall } from './use-waterfall'

defineOptions({
  name: 'wd-waterfall',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class', 'custom-column-class', 'custom-item-class']
})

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
