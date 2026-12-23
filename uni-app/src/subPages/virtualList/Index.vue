<template>
  <page-wraper>
    <view class="page-virtual-list">
      <demo-group title="组件类型">
        <demo-group-item title="基础万条列表与定位跳转">
          <view class="page-virtual-list__stats" data-testid="basic-stats">
            <text class="page-virtual-list__stat-text">
              总计 {{ basicList.length }} 项 · 渲染 {{ basicRange.renderedCount }} 项 · 可视 [{{ basicRange.visibleStartIndex }}..{{
                basicRange.visibleEndIndex
              }}] · offset {{ Math.round(basicScrollTop) }}px
            </text>
          </view>
          <view class="page-virtual-list__actions">
            <wd-button size="small" data-testid="btn-top" @click="jumpBasicTop">顶部</wd-button>
            <wd-button size="small" data-testid="btn-index-500" @click="jumpBasicIndex(499, 'start')">第 500 项</wd-button>
            <wd-button size="small" data-testid="btn-index-5000" @click="jumpBasicIndex(4999, 'center')">第 5000 项</wd-button>
            <wd-button size="small" data-testid="btn-bottom" @click="jumpBasicBottom">底部</wd-button>
          </view>
          <view class="page-virtual-list__frame">
            <wd-virtual-list
              ref="basicListRef"
              :data="basicList"
              :item-height="64"
              :height="320"
              :buffer="5"
              item-key="id"
              data-testid="basic-virtual-list"
              @scroll="handleBasicScroll"
              @visible-change="handleBasicVisibleChange"
              @item-click="handleBasicItemClick"
            >
              <template #default="{ item, index }">
                <view class="page-virtual-list__row" :data-row-id="item.id">
                  <view class="page-virtual-list__index">
                    <text class="page-virtual-list__index-text">#{{ index + 1 }}</text>
                  </view>
                  <view class="page-virtual-list__content">
                    <text class="page-virtual-list__title">{{ item.title }}</text>
                    <text class="page-virtual-list__desc">{{ item.desc }}</text>
                  </view>
                  <wd-tag plain type="primary">{{ item.tag }}</wd-tag>
                </view>
              </template>
            </wd-virtual-list>
          </view>
        </demo-group-item>

        <demo-group-item title="动态增删重排与空状态">
          <view class="page-virtual-list__stats" data-testid="mutation-stats">
            <text class="page-virtual-list__stat-text">当前 {{ mutableList.length }} 项 · offset {{ Math.round(mutableScrollTop) }}px</text>
          </view>
          <view class="page-virtual-list__actions">
            <wd-button size="small" data-testid="btn-append" @click="handleAppend">追加 50 项</wd-button>
            <wd-button size="small" data-testid="btn-prepend" @click="handlePrepend">头部插入</wd-button>
            <wd-button size="small" data-testid="btn-reverse" @click="handleReverse">反转重排</wd-button>
            <wd-button size="small" data-testid="btn-shrink" @click="handleShrink">缩短至 5 项</wd-button>
            <wd-button size="small" type="warning" data-testid="btn-clear" @click="handleClear">清空</wd-button>
            <wd-button size="small" type="info" data-testid="btn-reset" @click="handleReset">重置 100 项</wd-button>
          </view>
          <view class="page-virtual-list__frame">
            <wd-virtual-list
              ref="mutableListRef"
              :data="mutableList"
              :item-height="56"
              :height="240"
              :buffer="3"
              item-key="id"
              data-testid="mutable-virtual-list"
              @scroll="handleMutableScroll"
            >
              <template #default="{ item, index }">
                <view class="page-virtual-list__row page-virtual-list__row--compact" :data-row-id="item.id">
                  <text class="page-virtual-list__title">{{ index + 1 }}. {{ item.title }}</text>
                  <text class="page-virtual-list__meta">key={{ item.id }}</text>
                </view>
              </template>
              <template #empty>
                <view class="page-virtual-list__empty" data-testid="mutable-empty">
                  <text class="page-virtual-list__empty-text">暂无列表数据，点击“重置 100 项”恢复</text>
                </view>
              </template>
            </wd-virtual-list>
          </view>
        </demo-group-item>
      </demo-group>

      <demo-group title="交互与状态隔离">
        <demo-group-item title="稳定 Key 交互与外部 Popup 详情">
          <view class="page-virtual-list__stats">
            <text class="page-virtual-list__stat-text">修改任意行数量后滚出视口再返回，状态按业务 key 准确保留；浮层置于列表外避免裁剪。</text>
          </view>
          <view class="page-virtual-list__actions">
            <wd-button size="small" data-testid="btn-state-jump-80" @click="jumpStateIndex(80)">跳至第 81 项</wd-button>
            <wd-button size="small" data-testid="btn-state-jump-top" @click="jumpStateIndex(0)">回到顶部</wd-button>
          </view>
          <view class="page-virtual-list__frame">
            <wd-virtual-list
              ref="stateListRef"
              :data="interactiveList"
              :item-height="64"
              :height="256"
              :buffer="4"
              item-key="id"
              data-testid="state-virtual-list"
            >
              <template #default="{ item }">
                <view v-for="row in [item]" :key="row.id" class="page-virtual-list__row" :data-row-id="row.id">
                  <view class="page-virtual-list__content">
                    <text class="page-virtual-list__title">{{ row.title }}</text>
                    <text class="page-virtual-list__desc">数量：{{ row.quantity }}</text>
                  </view>
                  <view class="page-virtual-list__row-controls">
                    <wd-button size="small" plain :data-testid="`dec-${row.id}`" @click.stop="changeQuantity(row, -1)">-</wd-button>
                    <text class="page-virtual-list__qty" :data-testid="`qty-${row.id}`">{{ row.quantity }}</text>
                    <wd-button size="small" plain :data-testid="`inc-${row.id}`" @click.stop="changeQuantity(row, 1)">+</wd-button>
                    <wd-button size="small" type="primary" :data-testid="`detail-${row.id}`" @click.stop="openDetail(row)">详情</wd-button>
                  </view>
                </view>
              </template>
            </wd-virtual-list>
          </view>
        </demo-group-item>
      </demo-group>

      <demo-group title="容器尺寸与缓冲配置">
        <demo-group-item title="容器高度 Resize 与 Buffer 切换">
          <view class="page-virtual-list__stats" data-testid="resize-stats">
            <text class="page-virtual-list__stat-text">
              高度 {{ dynamicHeight }}px · buffer={{ dynamicBuffer }} · 渲染 {{ resizeRange.renderedCount }} 项
            </text>
          </view>
          <view class="page-virtual-list__actions">
            <wd-button size="small" data-testid="btn-toggle-height" @click="toggleDynamicHeight">
              切换高度 ({{ dynamicHeight === 200 ? '360px' : '200px' }})
            </wd-button>
            <wd-button size="small" data-testid="btn-toggle-buffer" @click="cycleDynamicBuffer">切换 Buffer ({{ dynamicBuffer }})</wd-button>
          </view>
          <view class="page-virtual-list__frame">
            <wd-virtual-list
              ref="resizeListRef"
              :data="resizeList"
              :item-height="50"
              :height="dynamicHeight"
              :buffer="dynamicBuffer"
              item-key="id"
              data-testid="resize-virtual-list"
              @visible-change="handleResizeVisibleChange"
            >
              <template #default="{ item, index }">
                <view class="page-virtual-list__row page-virtual-list__row--compact">
                  <text class="page-virtual-list__title">条目 {{ index + 1 }} · {{ item.title }}</text>
                  <text class="page-virtual-list__meta">50px</text>
                </view>
              </template>
            </wd-virtual-list>
          </view>
        </demo-group-item>
      </demo-group>
    </view>

    <wd-popup v-model="detailVisible" position="bottom" custom-style="padding: 24px 16px;" data-testid="detail-popup">
      <view v-if="activeItem" class="page-virtual-list__popup">
        <text class="page-virtual-list__popup-title">{{ activeItem.title }}</text>
        <text class="page-virtual-list__popup-desc">业务 Key：{{ activeItem.id }} · 当前数量：{{ activeItem.quantity }}</text>
        <view class="page-virtual-list__popup-actions">
          <wd-button block type="primary" data-testid="btn-close-popup" @click="detailVisible = false">关闭</wd-button>
        </view>
      </view>
    </wd-popup>
  </page-wraper>
</template>

<script lang="ts" setup>
import { ref } from 'vue'
import type {
  VirtualListExpose,
  VirtualListItemClickPayload,
  VirtualListScrollAlign,
  VirtualListScrollPayload,
  VirtualListVisibleRange
} from '@/uni_modules/wot-ui/components/wd-virtual-list/types'

interface BasicItem {
  id: string
  title: string
  desc: string
  tag: string
}

interface InteractiveItem {
  id: string
  title: string
  quantity: number
}

const tags = ['推荐', '热销', '新品', '精选']

const basicList = Array.from(
  { length: 10000 },
  (_, index): BasicItem => ({
    id: `basic-${index + 1}`,
    title: `虚拟列表项 #${index + 1}`,
    desc: `稳定键 basic-${index + 1} · 固定高度 64px`,
    tag: tags[index % tags.length]
  })
)

const basicListRef = ref<VirtualListExpose>()
const basicScrollTop = ref(0)
const basicRange = ref<VirtualListVisibleRange>({
  startIndex: 0,
  endIndex: 9,
  visibleStartIndex: 0,
  visibleEndIndex: 4,
  total: basicList.length,
  renderedCount: 10
})

function handleBasicScroll(payload: VirtualListScrollPayload) {
  basicScrollTop.value = payload.scrollTop
}

function handleBasicVisibleChange(range: VirtualListVisibleRange) {
  basicRange.value = range
}

function handleBasicItemClick(payload: VirtualListItemClickPayload) {
  uni.showToast({ title: `点击了第 ${payload.index + 1} 项`, icon: 'none' })
}

function jumpBasicTop() {
  basicScrollTop.value = basicListRef.value?.scrollToTop() ?? 0
}

function jumpBasicIndex(index: number, align: VirtualListScrollAlign) {
  basicScrollTop.value = basicListRef.value?.scrollToIndex(index, { align }) ?? 0
}

function jumpBasicBottom() {
  basicScrollTop.value = basicListRef.value?.scrollToBottom() ?? 0
}

let seed = 100
function createMutableItems(count: number, startId = 1) {
  return Array.from({ length: count }, (_, idx) => ({
    id: `m-${startId + idx}`,
    title: `动态记录 #${startId + idx}`
  }))
}

const mutableListRef = ref<VirtualListExpose>()
const mutableList = ref(createMutableItems(100))
const mutableScrollTop = ref(0)

function handleMutableScroll(payload: VirtualListScrollPayload) {
  mutableScrollTop.value = payload.scrollTop
}

function handleAppend() {
  const next = createMutableItems(50, seed + 1)
  seed += 50
  mutableList.value = [...mutableList.value, ...next]
}

function handlePrepend() {
  seed += 1
  mutableList.value = [{ id: `m-top-${seed}`, title: `头部新增 #${seed}` }, ...mutableList.value]
}

function handleReverse() {
  mutableList.value = [...mutableList.value].reverse()
}

function handleShrink() {
  mutableList.value = mutableList.value.slice(0, 5)
  mutableScrollTop.value = mutableListRef.value?.getScrollOffset() ?? 0
}

function handleClear() {
  mutableList.value = []
  mutableScrollTop.value = 0
}

function handleReset() {
  seed = 100
  mutableList.value = createMutableItems(100)
  mutableScrollTop.value = mutableListRef.value?.scrollToTop() ?? 0
}

const stateListRef = ref<VirtualListExpose>()
const interactiveList = ref<InteractiveItem[]>(
  Array.from({ length: 200 }, (_, index) => ({
    id: `item-${index + 1}`,
    title: `商品项 #${index + 1}`,
    quantity: (index % 5) + 1
  }))
)

const detailVisible = ref(false)
const activeItem = ref<InteractiveItem | null>(null)

function changeQuantity(row: InteractiveItem, delta: number) {
  row.quantity = Math.max(0, row.quantity + delta)
}

function openDetail(row: InteractiveItem) {
  activeItem.value = row
  detailVisible.value = true
}

function jumpStateIndex(index: number) {
  stateListRef.value?.scrollToIndex(index)
}

const resizeListRef = ref<VirtualListExpose>()
const resizeList = Array.from({ length: 500 }, (_, index) => ({
  id: `r-${index + 1}`,
  title: `尺寸响应项 #${index + 1}`
}))
const dynamicHeight = ref(200)
const bufferOptions = [0, 5, 12]
const bufferStep = ref(1)
const dynamicBuffer = ref(5)
const resizeRange = ref<VirtualListVisibleRange>({
  startIndex: 0,
  endIndex: 8,
  visibleStartIndex: 0,
  visibleEndIndex: 3,
  total: resizeList.length,
  renderedCount: 9
})

function toggleDynamicHeight() {
  dynamicHeight.value = dynamicHeight.value === 200 ? 360 : 200
}

function cycleDynamicBuffer() {
  bufferStep.value = (bufferStep.value + 1) % bufferOptions.length
  dynamicBuffer.value = bufferOptions[bufferStep.value]
}

function handleResizeVisibleChange(range: VirtualListVisibleRange) {
  resizeRange.value = range
}
</script>

<style lang="scss" scoped>
.page-virtual-list {
  padding-bottom: $padding-extra-loose;

  &__stats {
    margin-bottom: $spacing-tight;
    padding: $padding-tight $padding-main;
    border-radius: $radius-main;
    background: $filled-bottom;
  }

  &__stat-text {
    font-size: $typography-label-size-main;
    line-height: $typography-label-line-height-size-main;
    color: $text-secondary;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: $spacing-tight;
    margin-bottom: $spacing-main;
  }

  &__frame {
    border: $stroke-main solid $border-main;
    border-radius: $radius-main;
    overflow: hidden;
    background: $filled-oppo;
  }

  &__row {
    height: 100%;
    padding: 0 $padding-main;
    display: flex;
    align-items: center;
    justify-content: space-between;
    box-sizing: border-box;
    border-bottom: $stroke-main solid $border-main;
    background: $filled-oppo;

    &--compact {
      justify-content: space-between;
    }
  }

  &__index {
    width: 56px;
    flex-shrink: 0;
  }

  &__index-text {
    font-size: $typography-label-size-main;
    color: $primary-6;
    font-weight: $font-weight-medium;
  }

  &__content {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    margin-right: $spacing-tight;
  }

  &__title {
    font-size: $typography-body-size-main;
    line-height: $typography-body-line-height-size-main;
    color: $text-main;
    font-weight: $font-weight-medium;
  }

  &__desc {
    font-size: $typography-label-size-main;
    line-height: $typography-label-line-height-size-main;
    color: $text-secondary;
  }

  &__meta {
    font-size: $typography-label-size-main;
    color: $text-secondary;
  }

  &__row-controls {
    display: flex;
    align-items: center;
    gap: $spacing-super-tight;
    flex-shrink: 0;
  }

  &__qty {
    min-width: 24px;
    text-align: center;
    font-size: $typography-body-size-main;
    color: $text-main;
  }

  &__empty {
    padding: $padding-extra-loose;
    text-align: center;
  }

  &__empty-text {
    font-size: $typography-body-size-main;
    color: $text-secondary;
  }

  &__popup {
    display: flex;
    flex-direction: column;
    gap: $spacing-main;
  }

  &__popup-title {
    font-size: $typography-body-size-extra-large;
    font-weight: $font-weight-medium;
    color: $text-main;
  }

  &__popup-desc {
    font-size: $typography-body-size-main;
    color: $text-secondary;
  }

  &__popup-actions {
    margin-top: $spacing-tight;
  }
}
</style>
