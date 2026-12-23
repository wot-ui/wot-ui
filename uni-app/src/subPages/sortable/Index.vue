<template>
  <page-wraper :demo-config="{ transparent: true }">
    <view class="page-sortable">
      <demo-group title="基础用法">
        <demo-group-item title="整行拖动排序（支持触摸与 H5 鼠标）">
          <view class="page-sortable__status" data-testid="basic-order">当前顺序：{{ basicOrderText }}</view>
          <view class="page-sortable__meta" data-testid="basic-event">最近排序：{{ basicLastChange }} ｜ 点击计数：{{ basicClickCount }}</view>
          <wd-sortable
            v-model="basicList"
            item-key="id"
            :item-height="52"
            :gap="8"
            custom-class="page-sortable__basic"
            @change="onBasicChange"
            @item-click="onBasicItemClick"
          />
          <view class="page-sortable__actions">
            <wd-button size="small" variant="plain" @click="resetBasic">重置列表</wd-button>
          </view>
        </demo-group-item>
      </demo-group>

      <demo-group title="触发方式与自定义插槽">
        <demo-group-item title="手柄拖动 + 自定义 #item 与 #handle">
          <view class="page-sortable__status" data-testid="handle-order">手柄列表顺序：{{ handleOrderText }}</view>
          <view class="page-sortable__meta" data-testid="handle-click">内容区点击次数：{{ handleClickCount }}</view>
          <wd-sortable
            v-model="handleList"
            item-key="id"
            :item-height="60"
            :gap="8"
            handle
            custom-class="page-sortable__handle-list"
            @change="onHandleChange"
            @item-click="onHandleItemClick"
          >
            <template #item="{ item, visualIndex, dragging }">
              <view class="page-sortable__row">
                <view class="page-sortable__badge">{{ visualIndex + 1 }}</view>
                <view class="page-sortable__info">
                  <text class="page-sortable__title">{{ item.title }}</text>
                  <text class="page-sortable__desc">{{ dragging ? '拖拽中...' : item.desc }}</text>
                </view>
              </view>
            </template>
            <template #handle="{ dragging }">
              <view :class="['page-sortable__custom-handle', dragging ? 'is-active' : '']">
                <text class="page-sortable__handle-text">≡</text>
              </view>
            </template>
          </wd-sortable>
        </demo-group-item>

        <demo-group-item title="长按拖动（不阻塞常规滚动与点击）">
          <view class="page-sortable__status" data-testid="longpress-order">长按列表顺序：{{ longpressOrderText }}</view>
          <wd-sortable
            v-model="longpressList"
            item-key="id"
            :item-height="52"
            :gap="8"
            longpress
            :longpress-delay="260"
            custom-class="page-sortable__longpress-list"
            @change="onLongpressChange"
          />
        </demo-group-item>
      </demo-group>

      <demo-group title="状态控制与中断保护">
        <demo-group-item title="禁用态、外部更新中断与 cancel()">
          <view class="page-sortable__toolbar">
            <view class="page-sortable__switch-row">
              <text class="page-sortable__switch-label">禁用排序</text>
              <wd-switch v-model="isDisabled" size="22px" />
            </view>
            <wd-button size="small" variant="plain" @click="triggerExternalUpdate">外部插入项</wd-button>
            <wd-button size="small" variant="plain" @click="triggerCancel">调用 cancel()</wd-button>
          </view>
          <view class="page-sortable__status" data-testid="control-order">受控顺序：{{ controlOrderText }}</view>
          <view class="page-sortable__meta" data-testid="control-cancel">取消记录：{{ lastCancelReason }}</view>
          <wd-sortable
            ref="controlSortableRef"
            v-model="controlList"
            item-key="id"
            :item-height="52"
            :gap="8"
            :disabled="isDisabled"
            custom-class="page-sortable__control-list"
            @cancel="onControlCancel"
          />
        </demo-group-item>
      </demo-group>
    </view>
  </page-wraper>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import type { SortableCancelPayload, SortableChangePayload, SortableExpose } from '@/uni_modules/wot-ui'

interface DemoTask {
  id: string
  label: string
  title?: string
  desc?: string
}

const createInitialBasic = (): DemoTask[] => [
  { id: 'task-1', label: '01 · 需求评审与范围确认' },
  { id: 'task-2', label: '02 · 交互原型与组件拆分' },
  { id: 'task-3', label: '03 · 跨端适配与单测回归' },
  { id: 'task-4', label: '04 · 真实设备验收与发版' }
]

const basicList = ref<DemoTask[]>(createInitialBasic())
const basicLastChange = ref('未排序')
const basicClickCount = ref(0)

const handleList = ref<DemoTask[]>([
  { id: 'h-1', label: '首页推荐位', title: '首页推荐位', desc: '仅按住右侧手柄可拖动' },
  { id: 'h-2', label: '活动横幅区', title: '活动横幅区', desc: '内容区可正常点击与滚动' },
  { id: 'h-3', label: '商品瀑布流', title: '商品瀑布流', desc: '松手后更新外部 v-model' },
  { id: 'h-4', label: '猜你喜欢模块', title: '猜你喜欢模块', desc: '稳定 key 保留节点状态' }
])
const handleClickCount = ref(0)

const longpressList = ref<DemoTask[]>([
  { id: 'lp-1', label: '长按 260ms 拖动 · 待办 A' },
  { id: 'lp-2', label: '长按 260ms 拖动 · 待办 B' },
  { id: 'lp-3', label: '长按 260ms 拖动 · 待办 C' },
  { id: 'lp-4', label: '长按 260ms 拖动 · 待办 D' }
])

const isDisabled = ref(true)
const controlSortableRef = ref<SortableExpose | null>(null)
const lastCancelReason = ref('无')
let externalCounter = 4
const controlList = ref<DemoTask[]>([
  { id: 'c-1', label: '受控项 1' },
  { id: 'c-2', label: '受控项 2' },
  { id: 'c-3', label: '受控项 3' }
])

const basicOrderText = computed(() => basicList.value.map((item) => item.id).join(' → '))
const handleOrderText = computed(() => handleList.value.map((item) => item.id).join(' → '))
const longpressOrderText = computed(() => longpressList.value.map((item) => item.id).join(' → '))
const controlOrderText = computed(() => controlList.value.map((item) => item.id).join(' → '))

function onBasicChange(payload: SortableChangePayload) {
  basicLastChange.value = `${payload.key}: ${payload.oldIndex} → ${payload.newIndex}`
}

function onBasicItemClick() {
  basicClickCount.value += 1
}

function resetBasic() {
  basicList.value = createInitialBasic()
  basicLastChange.value = '已重置'
}

function onHandleChange(payload: SortableChangePayload) {
  void payload
}

function onHandleItemClick() {
  handleClickCount.value += 1
}

function onLongpressChange(payload: SortableChangePayload) {
  void payload
}

function onControlCancel(payload: SortableCancelPayload) {
  lastCancelReason.value = `${payload.reason} (${payload.key})`
}

function triggerExternalUpdate() {
  const nextId = `c-${externalCounter++}`
  controlList.value = [{ id: nextId, label: `外部新项 ${nextId}` }, ...controlList.value.slice(0, 3)]
}

function triggerCancel() {
  controlSortableRef.value?.cancel()
}
</script>

<style lang="scss" scoped>
.page-sortable {
  padding-bottom: $padding-extra-loose;

  &__status {
    margin-bottom: $spacing-super-tight;
    font-size: $typography-body-size-main;
    font-weight: $font-weight-medium;
    color: $text-main;
  }

  &__meta {
    margin-bottom: $spacing-tight;
    font-size: $n-12;
    color: $text-secondary;
  }

  &__actions {
    margin-top: $spacing-main;
    display: flex;
    flex-direction: row;
    gap: $spacing-tight;
  }

  &__row {
    display: flex;
    flex-direction: row;
    align-items: center;
    width: 100%;
    gap: $spacing-main;
  }

  &__badge {
    width: $n-24;
    height: $n-24;
    border-radius: $radius-full;
    background-color: $primary-1;
    color: $primary-6;
    font-size: $n-12;
    font-weight: $font-weight-medium;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  &__info {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
  }

  &__title {
    font-size: $typography-body-size-main;
    font-weight: $font-weight-medium;
    color: $text-main;
  }

  &__desc {
    font-size: $n-12;
    color: $text-secondary;
  }

  &__custom-handle {
    width: $n-32;
    height: $n-32;
    border-radius: $radius-main;
    background-color: $filled-bottom;
    display: flex;
    align-items: center;
    justify-content: center;

    &.is-active {
      background-color: $primary-1;
    }
  }

  &__handle-text {
    font-size: $typography-title-size-main;
    color: $text-secondary;
  }

  &__toolbar {
    display: flex;
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
    gap: $spacing-tight;
    margin-bottom: $spacing-main;
  }

  &__switch-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: $spacing-tight;
    margin-right: $spacing-tight;
  }

  &__switch-label {
    font-size: $typography-body-size-main;
    color: $text-main;
  }
}
</style>
