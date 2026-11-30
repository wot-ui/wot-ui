---
demoUrl: /x/demo/index.html#/pages/action-sheet/index
---

# ActionSheet 动作面板

ActionSheet 从底部展示动作列表或宫格面板，支持标题、取消按钮、选项状态、默认插槽、关闭插槽和页面级外移。

## 组件类型

### 基本用法

`actions` 用于展示纵向操作列表。点击可用选项时派发 `select`，默认随后请求关闭。

```html
<wd-action-sheet v-model="show" :actions="actions" @select="handleSelect" />
```

```ts
import type { Action } from '@/uni_modules/wot-ui-x/components/wd-action-sheet/types'

const show = ref(false)
const actions: Action[] = [{ name: '选项一' }, { name: '选项二', description: '附加描述' }]
```

### 自定义单行面板

`panels` 为一维对象数组时渲染单行宫格，`select` 参数为 `{ item, index }`。

```html
<wd-action-sheet v-model="show" :panels="panels" cancel-text="取消" @select="handlePanelSelect" />
```

### 自定义多行面板

`panels` 首项为数组时按二维多行宫格渲染，`select` 参数为 `{ item, rowIndex, colIndex }`。

```ts
const panels = [
  [
    { icon: 'user', title: '好友' },
    { icon: 'share-internal', title: '分享' }
  ],
  [
    { icon: 'download', title: '下载' },
    { icon: 'copy', title: '复制' }
  ]
]
```

## 组件状态

### 选项状态

Action 支持 `color`、`disabled` 和 `loading`。加载项不再展示名称与描述，禁用项不会派发选择。

```ts
const actions: Action[] = [
  { name: '自定义颜色', color: '#0083ff' },
  { name: '禁用选项', disabled: true },
  { name: '', loading: true }
]
```

## 组件变体

### 取消按钮

```html
<wd-action-sheet v-model="show" :actions="actions" cancel-text="取消" @cancel="handleCancel" />
```

### 标题

标题存在时展示标题区和内置关闭图标。`custom-title-class` 可单独设置标题区外部样式类。

```html
<wd-action-sheet v-model="show" title="分享到" :actions="actions" cancel-text="取消" />
```

### 页面级外移

设置 `root-portal` 后，按 [RootPortal](./root-portal) 配置页面根节点。

```html
<wd-action-sheet v-model="show" :actions="actions" root-portal />
```

## 特殊样式

### 默认插槽

默认插槽会替换内置 actions 与 panels 区域。取消区域仍由 `cancel-text` 控制。

```html
<wd-action-sheet v-model="show" title="分享到" cancel-text="取消">
  <view class="custom-panel">
    <wd-button block type="primary" text="邀请好友" />
  </view>
</wd-action-sheet>
```

### 关闭插槽

`close` 插槽提供 `close` 方法，可替换标题右侧图标。

```html
<wd-action-sheet v-model="show" title="自定义关闭">
  <template #close="{ close }">
    <text @click="close">关闭</text>
  </template>
</wd-action-sheet>
```

## Attributes

| 参数                   | 说明                             | 类型       | 默认值  |
| ---------------------- | -------------------------------- | ---------- | ------- |
| v-model                | 是否显示动作面板                 | `boolean`  | `false` |
| actions                | 纵向动作选项                     | `Action[]` | `[]`    |
| panels                 | 一维或二维宫格面板               | `Panels`   | `[]`    |
| title                  | 标题；空值时不渲染标题区         | `string`   | -       |
| cancel-text            | 取消按钮文案；空值时不渲染取消区 | `string`   | -       |
| close-on-click-action  | 点击选项后是否请求关闭           | `boolean`  | `true`  |
| close-on-click-modal   | 点击遮罩是否请求关闭             | `boolean`  | `true`  |
| duration               | 弹层动画时长，单位为 `ms`        | `number`   | `200`   |
| z-index                | 弹层层级                         | `number`   | `10`    |
| lazy-render            | 是否首次展示时再创建内容         | `boolean`  | `true`  |
| safe-area-inset-bottom | 是否在底部补充一次系统安全区占位 | `boolean`  | `true`  |
| root-portal            | 是否外移到页面 Portal 宿主       | `boolean`  | `false` |
| custom-title-class     | 标题区外部样式类                 | `string`   | `''`    |
| custom-class           | 根节点外部样式类                 | `string`   | `''`    |
| custom-style           | 根节点自定义样式                 | `string`   | `''`    |

## Events

| 事件名称          | 说明                        | 参数                       |
| ----------------- | --------------------------- | -------------------------- |
| update:modelValue | 请求改变显隐状态            | `value: boolean`           |
| select            | 选择 action 或 panel 时触发 | `ActionSheetSelectPayload` |
| click-modal       | 点击遮罩时触发              | -                          |
| cancel            | 点击取消按钮时触发          | -                          |
| close             | 点击标题关闭或经遮罩请求关闭时触发 | -                          |
| enter             | 进入动画开始时触发          | -                          |
| after-enter       | 进入动画结束后触发          | -                          |
| leave             | 离开动画开始时触发          | -                          |
| after-leave       | 离开动画结束后触发          | -                          |

### ActionSheetSelectPayload

| 场景        | 字段                                                  | 说明               |
| ----------- | ----------------------------------------------------- | ------------------ |
| actions     | `{ item: Action, index: number }`                     | `index` 为动作下标 |
| 单行 panels | `{ item: Panel, index: number }`                      | `index` 为列下标   |
| 多行 panels | `{ item: Panel, rowIndex: number, colIndex: number }` | 返回实际行列下标   |

## Action 数据结构

| 字段        | 说明                               | 类型      |
| ----------- | ---------------------------------- | --------- |
| name        | 选项显示文本                       | `string`  |
| description | 附加描述信息                       | `string`  |
| color       | 文本颜色，应为具体颜色值           | `string`  |
| disabled    | 是否禁用选项                       | `boolean` |
| loading     | 是否显示加载状态；优先于名称和描述 | `boolean` |
| 其他字段    | 业务透传字段，不参与组件内部判断   | `any`     |

## Panel 数据结构

| 字段  | 说明                 | 类型     |
| ----- | -------------------- | -------- |
| icon  | 内置图标名或图片 URL | `string` |
| title | 图标下方标题         | `string` |

## Slots

| 名称    | 说明                            | 作用域参数              |
| ------- | ------------------------------- | ----------------------- |
| default | 替换内置 actions 与 panels 内容 | -                       |
| close   | 替换标题区关闭入口              | `{ close: () => void }` |

## Methods

`wd-action-sheet` 不暴露实例方法，通过 `v-model`、事件和插槽控制。
