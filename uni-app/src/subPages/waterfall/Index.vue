<template>
  <page-wraper>
    <view class="page-waterfall">
      <demo-group :title="$t('zu-jian-lei-xing')" transparent>
        <demo-group-item :title="$t('jiBenYongFa')" no-padding>
          <view class="page-waterfall__section">
            <wd-waterfall
              :list="basicList"
              width-key="width"
              height-key="height"
              :column="2"
              :column-gap="10"
              :row-gap="10"
              @item-click="handleItemClick"
            >
              <template #default="{ item }">
                <view class="page-waterfall__card">
                  <image :src="item.image" mode="aspectFill" class="page-waterfall__image" :style="{ height: `${item.previewHeight}px` }" />
                  <view class="page-waterfall__body">
                    <text class="page-waterfall__title">{{ item.title }}</text>
                    <text class="page-waterfall__desc">{{ item.desc }}</text>
                    <view class="page-waterfall__meta">
                      <text class="page-waterfall__tag">{{ item.tag }}</text>
                      <text class="page-waterfall__price">¥{{ item.price }}</text>
                    </view>
                  </view>
                </view>
              </template>
            </wd-waterfall>
          </view>
        </demo-group-item>

        <demo-group-item :title="$t('waterfall-height-measure')" no-padding>
          <view class="page-waterfall__section">
            <wd-waterfall
              ref="measureWaterfallRef"
              :list="measureList"
              mode="height"
              wait-load
              :max-wait="800"
              :column="2"
              :column-gap="10"
              :row-gap="10"
            >
              <template #default="{ item, loadToken }">
                <view class="page-waterfall__card">
                  <image
                    :src="item.image"
                    mode="widthFix"
                    class="page-waterfall__image-auto"
                    @load="handleMeasureImageSettled(loadToken)"
                    @error="handleMeasureImageSettled(loadToken)"
                  />
                  <view class="page-waterfall__body">
                    <text class="page-waterfall__title">{{ item.title }}</text>
                    <text class="page-waterfall__desc">{{ item.desc }}</text>
                  </view>
                </view>
              </template>
            </wd-waterfall>
          </view>
        </demo-group-item>

        <demo-group-item :title="$t('waterfall-order-mode')" no-padding>
          <view class="page-waterfall__section">
            <wd-waterfall :list="orderList" mode="order" :column="2" :column-gap="10" :row-gap="10">
              <template #default="{ item, index }">
                <view class="page-waterfall__card">
                  <view class="page-waterfall__cover" :class="`page-waterfall__cover--${item.tone}`" :style="{ height: `${item.height}px` }">
                    <text class="page-waterfall__cover-tag">#{{ index + 1 }}</text>
                  </view>
                  <view class="page-waterfall__body">
                    <text class="page-waterfall__title">{{ item.title }}</text>
                  </view>
                </view>
              </template>
            </wd-waterfall>
          </view>
        </demo-group-item>
      </demo-group>

      <demo-group :title="$t('zu-jian-bian-ti')" transparent>
        <demo-group-item :title="$t('zi-ding-yi-lie-shu')" no-padding>
          <view class="page-waterfall__section">
            <view class="page-waterfall__toolbar">
              <wd-button size="small" :type="dynamicColumn === 2 ? 'primary' : 'info'" @click="dynamicColumn = 2">2 列</wd-button>
              <wd-button size="small" :type="dynamicColumn === 3 ? 'primary' : 'info'" @click="dynamicColumn = 3">3 列</wd-button>
            </view>
            <wd-waterfall :list="columnList" :column="dynamicColumn" :column-gap="8" :row-gap="8" height-key="height">
              <template #default="{ item }">
                <view class="page-waterfall__card">
                  <view class="page-waterfall__cover" :class="`page-waterfall__cover--${item.tone}`" :style="{ height: `${item.height}px` }">
                    <text class="page-waterfall__cover-tag">{{ item.tag }}</text>
                  </view>
                  <view class="page-waterfall__body">
                    <text class="page-waterfall__title">{{ item.title }}</text>
                  </view>
                </view>
              </template>
            </wd-waterfall>
          </view>
        </demo-group-item>

        <demo-group-item :title="$t('waterfall-responsive-column')" no-padding>
          <view class="page-waterfall__section">
            <wd-waterfall :list="columnList" :column="responsiveBreakpoints" :column-gap="8" :row-gap="8" height-key="height">
              <template #default="{ item }">
                <view class="page-waterfall__card">
                  <view class="page-waterfall__cover" :class="`page-waterfall__cover--${item.tone}`" :style="{ height: `${item.height}px` }">
                    <text class="page-waterfall__cover-tag">{{ item.tag }}</text>
                  </view>
                  <view class="page-waterfall__body">
                    <text class="page-waterfall__title">{{ item.title }}</text>
                  </view>
                </view>
              </template>
            </wd-waterfall>
          </view>
        </demo-group-item>

        <demo-group-item :title="$t('waterfall-span-banner')" no-padding>
          <view class="page-waterfall__section">
            <wd-waterfall
              :list="spanList"
              span-key="fullWidth"
              height-key="height"
              :column="2"
              :column-gap="10"
              :row-gap="10"
              @item-click="handleItemClick"
            >
              <template #span="{ item }">
                <view class="page-waterfall__banner">
                  <text class="page-waterfall__banner-title">{{ item.title }}</text>
                  <text class="page-waterfall__banner-desc">{{ item.desc }}</text>
                </view>
              </template>
              <template #default="{ item }">
                <view class="page-waterfall__card">
                  <image :src="item.image" mode="aspectFill" class="page-waterfall__image" :style="{ height: `${item.height}px` }" />
                  <view class="page-waterfall__body">
                    <text class="page-waterfall__title">{{ item.title }}</text>
                  </view>
                </view>
              </template>
            </wd-waterfall>
          </view>
        </demo-group-item>

        <demo-group-item :title="$t('waterfall-column-slot')" no-padding>
          <view class="page-waterfall__section">
            <wd-waterfall :list="slotList" use-column-slot height-key="height" :column="2" :column-gap="10" :row-gap="10">
              <template #left="{ list }">
                <view v-for="(item, idx) in list" :key="item.id" class="page-waterfall__slot-item" :class="{ 'is-first': idx === 0 }">
                  <view class="page-waterfall__card">
                    <view class="page-waterfall__cover" :class="`page-waterfall__cover--${item.tone}`" :style="{ height: `${item.height}px` }">
                      <text class="page-waterfall__cover-tag">左列</text>
                    </view>
                    <view class="page-waterfall__body">
                      <text class="page-waterfall__title">{{ item.title }}</text>
                    </view>
                  </view>
                </view>
              </template>
              <template #right="{ list }">
                <view v-for="(item, idx) in list" :key="item.id" class="page-waterfall__slot-item" :class="{ 'is-first': idx === 0 }">
                  <view class="page-waterfall__card">
                    <view class="page-waterfall__cover" :class="`page-waterfall__cover--${item.tone}`" :style="{ height: `${item.height}px` }">
                      <text class="page-waterfall__cover-tag">右列</text>
                    </view>
                    <view class="page-waterfall__body">
                      <text class="page-waterfall__title">{{ item.title }}</text>
                    </view>
                  </view>
                </view>
              </template>
            </wd-waterfall>
          </view>
        </demo-group-item>
      </demo-group>

      <demo-group :title="$t('zu-jian-zhuang-tai')" transparent>
        <demo-group-item :title="$t('waterfall-dynamic-ops')" no-padding>
          <view class="page-waterfall__section">
            <view class="page-waterfall__toolbar">
              <wd-button size="small" type="primary" @click="handleAppend">追加数据</wd-button>
              <wd-button size="small" type="warning" @click="handleRemoveFirst">移除首项</wd-button>
              <wd-button size="small" type="info" @click="handleReset">重置数据</wd-button>
              <wd-button size="small" plain @click="handleRelayout">重新排版</wd-button>
            </view>
            <wd-waterfall ref="waterfallRef" :list="dynamicList" height-key="height" @item-click="handleItemClick">
              <template #default="{ item }">
                <view class="page-waterfall__card">
                  <image :src="item.image" mode="aspectFill" class="page-waterfall__image" :style="{ height: `${item.height}px` }" />
                  <view class="page-waterfall__body">
                    <text class="page-waterfall__title">{{ item.title }}</text>
                    <text class="page-waterfall__desc">{{ item.desc }}</text>
                  </view>
                </view>
              </template>
            </wd-waterfall>
            <view class="page-waterfall__loadmore">
              <wd-loadmore :state="loadMoreState" @reload="handleAppend" />
            </view>
          </view>
        </demo-group-item>
      </demo-group>
    </view>
  </page-wraper>
</template>

<script lang="ts" setup>
import { ref } from 'vue'
import { useToast } from '@/uni_modules/wot-ui'
import type { WaterfallColumnBreakpoints, WaterfallExpose, WaterfallItemClickPayload } from '@/uni_modules/wot-ui/components/wd-waterfall/types'
import blackMao from '../static/images/black-mao.png'
import blackMaoWide from '../static/images/black-mao-1.png'
import blackMaoSquare from '../static/images/black-mao-square.png'

interface DemoCardItem {
  id: number
  title: string
  desc: string
  tag: string
  price?: string
  image?: string
  previewHeight?: number
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'info'
  height: number
  width?: number
  fullWidth?: boolean
}

const toast = useToast()
const waterfallRef = ref<WaterfallExpose>()
const measureWaterfallRef = ref<WaterfallExpose>()

const responsiveBreakpoints: WaterfallColumnBreakpoints = {
  0: 2,
  520: 3,
  768: 4
}

const basicList = ref<DemoCardItem[]>([
  {
    id: 1,
    title: '治愈黑猫挂画',
    desc: '按图片宽高比零闪烁同步分栏',
    tag: '热卖',
    price: '128',
    image: blackMao,
    width: 300,
    height: 420,
    previewHeight: 168
  },
  {
    id: 2,
    title: '午后咖啡杯垫',
    desc: '支持图文混排与多行摘要',
    tag: '精选',
    price: '39',
    image: blackMaoSquare,
    width: 300,
    height: 300,
    previewHeight: 120
  },
  {
    id: 3,
    title: '极简猫咪桌面摆件',
    desc: '弹性多列流天然避免卡片重叠',
    tag: '新品',
    price: '89',
    image: blackMaoWide,
    width: 400,
    height: 280,
    previewHeight: 108
  },
  {
    id: 4,
    title: '手作毛毡挂饰',
    desc: '适配小程序、H5 与 App 多端',
    tag: '好物',
    price: '66',
    image: blackMao,
    width: 300,
    height: 400,
    previewHeight: 158
  },
  {
    id: 5,
    title: '棉麻收纳托盘',
    desc: '轻量响应列宽自动适配',
    tag: '居家',
    price: '52',
    image: blackMaoSquare,
    width: 300,
    height: 300,
    previewHeight: 124
  },
  {
    id: 6,
    title: '萌宠主题帆布袋',
    desc: '自动补齐较短列保持底部齐平',
    tag: '限时',
    price: '79',
    image: blackMaoWide,
    width: 400,
    height: 300,
    previewHeight: 132
  }
])

const measureList = ref<DemoCardItem[]>([
  { id: 101, title: '自适应宽图 A', desc: '未知尺寸时按实时列高测量落位，配合 notifyLoad 联动图片加载', tag: '实测', image: blackMao, height: 0 },
  { id: 102, title: '自适应方图 B', desc: '简短文案', tag: '实测', image: blackMaoSquare, height: 0 },
  { id: 103, title: '自适应横图 C', desc: '图片加载完成即通知推进下一项测量', tag: '实测', image: blackMaoWide, height: 0 },
  { id: 104, title: '自适应图文 D', desc: '不同文案行数也会实时纳入列高比较，减少高低差', tag: '实测', image: blackMaoSquare, height: 0 }
])

const orderList = ref<DemoCardItem[]>([
  { id: 11, title: '顺序项 1', desc: '', tag: '1', tone: 'primary', height: 90 },
  { id: 12, title: '顺序项 2', desc: '', tag: '2', tone: 'success', height: 110 },
  { id: 13, title: '顺序项 3', desc: '', tag: '3', tone: 'warning', height: 100 },
  { id: 14, title: '顺序项 4', desc: '', tag: '4', tone: 'info', height: 84 }
])

const dynamicColumn = ref(3)
const columnList = ref<DemoCardItem[]>([
  { id: 21, title: '设计系统', desc: '', tag: 'UI', tone: 'primary', height: 96 },
  { id: 22, title: '主题令牌', desc: '', tag: 'Token', tone: 'success', height: 124 },
  { id: 23, title: '暗黑模式', desc: '', tag: 'Dark', tone: 'info', height: 82 },
  { id: 24, title: '多端适配', desc: '', tag: 'Uni', tone: 'warning', height: 112 },
  { id: 25, title: '平滑分栏', desc: '', tag: 'Flow', tone: 'danger', height: 88 },
  { id: 26, title: '高性能', desc: '', tag: 'Fast', tone: 'primary', height: 108 }
])

const spanList = ref<DemoCardItem[]>([
  { id: 41, title: '上段推荐 A', desc: '', tag: 'A', image: blackMao, height: 132 },
  { id: 42, title: '上段推荐 B', desc: '', tag: 'B', image: blackMaoSquare, height: 104 },
  { id: 43, title: '通栏活动横幅（span-key）', desc: '横跨全部列展示，自动切分上下多列流并重新对齐顶部', tag: '通栏', height: 80, fullWidth: true },
  { id: 44, title: '下段推荐 C', desc: '', tag: 'C', image: blackMaoWide, height: 112 },
  { id: 45, title: '下段推荐 D', desc: '', tag: 'D', image: blackMao, height: 144 }
])

const slotList = ref<DemoCardItem[]>([
  { id: 51, title: '具名插槽项 1', desc: '', tag: 'L', tone: 'primary', height: 120 },
  { id: 52, title: '具名插槽项 2', desc: '', tag: 'R', tone: 'success', height: 92 },
  { id: 53, title: '具名插槽项 3', desc: '', tag: 'R', tone: 'warning', height: 106 },
  { id: 54, title: '具名插槽项 4', desc: '', tag: 'L', tone: 'info', height: 96 }
])

let seedId = 200
const demoImages = [blackMao, blackMaoSquare, blackMaoWide]
const heights = [104, 144, 118, 156, 98, 134]
const loadMoreState = ref<'loading' | 'finished' | 'error'>('finished')

function createDynamicBatch(count: number): DemoCardItem[] {
  return Array.from({ length: count }, () => {
    const id = ++seedId
    return {
      id,
      title: `动态图文 #${id}`,
      desc: '增量追加或删除不会造成其余列抖动',
      tag: '动态',
      image: demoImages[id % demoImages.length],
      height: heights[id % heights.length]
    }
  })
}

const dynamicList = ref<DemoCardItem[]>(createDynamicBatch(4))

function handleMeasureImageSettled(loadToken: string) {
  measureWaterfallRef.value?.notifyLoad(loadToken)
}

function handleAppend() {
  loadMoreState.value = 'loading'
  dynamicList.value = [...dynamicList.value, ...createDynamicBatch(2)]
  loadMoreState.value = dynamicList.value.length >= 12 ? 'finished' : 'loading'
}

function handleRemoveFirst() {
  if (dynamicList.value.length === 0) {
    toast.show('列表已为空')
    return
  }
  dynamicList.value = dynamicList.value.slice(1)
}

function handleReset() {
  dynamicList.value = createDynamicBatch(4)
  loadMoreState.value = 'finished'
}

function handleRelayout() {
  waterfallRef.value?.relayout()
  toast.show('已重新排版')
}

function handleItemClick(payload: WaterfallItemClickPayload) {
  if (payload.isSpan) {
    toast.show(`点击通栏项（第 ${payload.index + 1} 项）`)
    return
  }
  toast.show(`点击第 ${payload.index + 1} 项（第 ${payload.columnIndex + 1} 列）`)
}
</script>

<style lang="scss" scoped>
.page-waterfall {
  padding-bottom: $padding-extra-loose;

  &__section {
    padding: $padding-main;
    box-sizing: border-box;
  }

  &__toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: $spacing-tight;
    margin-bottom: $spacing-main;
  }

  &__card {
    background-color: $filled-oppo;
    border-radius: $radius-large;
    overflow: hidden;
    box-shadow: $n-0 $n-2 $n-8 $opac-2_04;
  }

  &__image {
    display: block;
    width: 100%;
  }

  &__image-auto {
    display: block;
    width: 100%;
  }

  &__cover {
    width: 100%;
    display: flex;
    align-items: flex-end;
    justify-content: flex-start;
    padding: $padding-tight;
    box-sizing: border-box;

    &--primary {
      background-color: $primary-1;
    }

    &--success {
      background-color: $success-surface;
    }

    &--warning {
      background-color: $warning-surface;
    }

    &--danger {
      background-color: $danger-surface;
    }

    &--info {
      background-color: $filled-bottom;
    }
  }

  &__cover-tag {
    padding: $n-2 $padding-tight;
    border-radius: $radius-small;
    background-color: $filled-oppo;
    color: $text-main;
    font-size: $typography-label-size-main;
    line-height: $typography-label-line-height-size-main;
  }

  &__body {
    display: flex;
    flex-direction: column;
    padding: $padding-tight $padding-main;
  }

  &__title {
    color: $text-main;
    font-size: $typography-body-size-main;
    font-weight: $font-weight-medium;
    line-height: $typography-body-line-height-size-main;
  }

  &__desc {
    margin-top: $n-4;
    color: $text-secondary;
    font-size: $typography-label-size-main;
    line-height: $typography-label-line-height-size-main;
  }

  &__meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: $spacing-tight;
  }

  &__tag {
    padding: $n-2 $padding-extra-tight;
    border-radius: $radius-small;
    background-color: $primary-1;
    color: $primary-6;
    font-size: $typography-label-size-small;
    line-height: $typography-label-line-height-size-small;
  }

  &__price {
    color: $danger-main;
    font-size: $typography-body-size-main;
    font-weight: $font-weight-semibold;
    line-height: $typography-body-line-height-size-main;
  }

  &__banner {
    display: flex;
    flex-direction: column;
    padding: $padding-loose $padding-extra-loose;
    border-radius: $radius-large;
    background-color: $primary-1;
    box-sizing: border-box;
  }

  &__banner-title {
    color: $primary-6;
    font-size: $typography-body-size-large;
    font-weight: $font-weight-semibold;
    line-height: $typography-body-line-height-size-large;
  }

  &__banner-desc {
    margin-top: $n-4;
    color: $text-secondary;
    font-size: $typography-label-size-main;
    line-height: $typography-label-line-height-size-main;
  }

  &__slot-item {
    margin-top: $spacing-main;

    &.is-first {
      margin-top: $n-0;
    }
  }

  &__loadmore {
    margin-top: $spacing-main;
  }
}
</style>
