---
demoUrl: /x/demo/index.html#/pages/tour/index
---

# Tour 漫游组件

用于分步骤引导用户了解页面功能。组件会查询目标元素位置，将目标区域高亮，并在附近展示说明面板。

## 组件类型

### 基本用法

通过 `steps` 定义步骤，通过 `v-model` 控制显示，通过 `v-model:current` 同步当前步骤。

```html
<view id="step1">第一步</view>
<view id="step2">第二步</view>

<wd-tour
  v-model="show"
  v-model:current="current"
  :steps="steps"
  :padding="10"
  @change="handleChange"
  @finish="handleFinish"
/>
```

```ts
import type { TourStep } from '@/uni_modules/wot-ui-x'

const show = ref(false)
const current = ref(0)
const steps: TourStep[] = [
  { element: '#step1', content: '欢迎使用引导组件，这是第一步的说明' },
  { element: '#step2', content: '这是第二步，展示另一个功能点' }
]
```

## 组件状态

### 点击蒙版继续

设置 `click-mask-next` 后，点击蒙版会切换到下一步。

```html
<wd-tour
  v-model="show"
  :steps="steps"
  click-mask-next
/>
```

### 关闭蒙版

`mask` 为 `false` 时，只保留高亮区域和说明面板。

```html
<wd-tour
  v-model="show"
  :steps="steps"
  :mask="false"
/>
```

### 目标缺失策略

`missing-strategy` 支持以下值。

| 值 | 行为 |
| --- | --- |
| `stop` | 停留在当前步骤 |
| `skip` | 尝试进入下一步；当前是最后一步时完成引导 |
| `hide` | 关闭整个引导 |

重试后仍查询不到目标，或查询结果没有有效尺寸时，同时派发 `error`，错误参数包含说明和选择器。

## 组件样式

### 自定义蒙版

通过 `mask-color`、`offset`、`border-radius` 和 `padding` 调整遮罩、高亮与面板位置。

```html
<wd-tour
  v-model="show"
  :steps="steps"
  mask-color="rgba(255, 0, 0, 0.6)"
  :offset="40"
  :border-radius="15"
  :padding="10"
  next-text="下一步"
  prev-text="上一步"
  skip-text="跳过"
  finish-text="完成"
/>
```

### 自定义高亮区域

`highlight` 插槽接收 `elementInfo`。`elementInfo` 是组件计算好的具体样式字符串，可以直接与业务样式拼接。

```html
<wd-tour v-model="show" :steps="steps">
  <template #highlight="{ elementInfo }">
    <view
      :style="elementInfo + 'border:2px dashed #F00014;box-sizing:border-box;'"
    />
  </template>
</wd-tour>
```

### 自定义内容和按钮

`content`、`prev`、`next`、`skip`、`finish` 插槽可以替换说明内容和操作按钮。

```html
<wd-tour
  v-model="show"
  :steps="steps"
  next-text="继续"
  prev-text="返回"
  finish-text="知道了"
>
  <template #content>
    <view class="custom-content">
      <wd-icon name="help-circle-filled" :size="22" />
      <text>自定义引导内容</text>
    </view>
  </template>
  <template #next>
    <text>继续</text>
  </template>
  <template #finish>
    <text>完成</text>
  </template>
</wd-tour>
```

## 特殊样式

### 控制当前步骤

打开引导前设置 `current`，可以从指定步骤开始。

```ts
const current = ref(2)
const show = ref(true)
```

### 查询范围

页面级目标可以直接使用选择器。目标位于自定义组件作用域时，可以通过 `scope` 限定查询范围。

```html
<wd-tour
  v-model="show"
  :steps="steps"
  :scope="scope"
/>
```

目标所在的页面或容器必须能够被 `uni.createSelectorQuery` 查询，并且已经完成布局。查询失败后组件最多重试两次，共尝试三次，仍没有有效矩形时才按 `missing-strategy` 处理。

## Tour Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 是否显示引导 | `boolean` | `false` |
| steps | 引导步骤列表 | `TourStep[]` | `[]` |
| current / v-model:current | 当前步骤索引 | `number` | `0` |
| mask | 是否显示蒙版 | `boolean` | `true` |
| mask-color | 蒙版颜色 | `string` | - |
| offset | 说明面板与高亮区域的间距，单位 `px` | `number` | `20` |
| duration | 滚动和显示动画时长，单位 `ms` | `number` | `300` |
| border-radius | 高亮区域圆角，单位 `px` | `number` | `4` |
| padding | 高亮区域内边距，单位 `px` | `number` | `8` |
| prev-text | 上一步按钮文案 | `string` | 跟随语言包，中文为“上一步” |
| next-text | 下一步按钮文案 | `string` | 跟随语言包，中文为“下一步” |
| skip-text | 跳过按钮文案 | `string` | 跟随语言包，中文为“跳过” |
| finish-text | 完成按钮文案 | `string` | 跟随语言包，中文为“完成” |
| bottom-safety-offset | 底部安全偏移，用于页面滚动计算 | `number` | `100` |
| top-safety-offset | 顶部安全偏移，用于页面滚动计算 | `number` | `0` |
| custom-nav | 是否启用自定义导航栏模式 | `boolean` | `false` |
| click-mask-next | 点击蒙版是否进入下一步 | `boolean` | `false` |
| highlight-style | 默认高亮区域样式 | `TourHighlightStyle` | `{}` |
| z-index | 引导层层级 | `number` | 主题默认 `999` |
| show-tour-buttons | 是否显示引导按钮 | `boolean` | `true` |
| scope | 限定选择器查询范围 | `unknown` | - |
| missing-strategy | 目标缺失处理策略，可选 `skip`、`stop`、`hide` | `MissingStrategy` | `'stop'` |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## TourStep Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| element | 需要高亮的元素选择器 | `string` | 必填 |
| content | 步骤说明内容 | `string` | 必填 |
| padding | 覆盖当前步骤的高亮内边距 | `number` | - |
| offset | 覆盖当前步骤的面板间距 | `number` | - |
| placement | 提示位置，可选 `auto`、`top`、`bottom`、`left`、`right` | `TourPlacement` | `'auto'` |

## Tour Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| change | 当前步骤变化时触发 | `{ current: number }` |
| prev | 点击上一步时触发 | `{ prevCurrent, current, total, isElementInTop }` |
| next | 点击下一步时触发 | `{ prevCurrent, current, total, isElementInTop }` |
| finish | 完成引导时触发 | `{ current, total }` |
| skip | 跳过引导时触发 | `{ current, total }` |
| error | 重试后目标仍缺失或尺寸无效时触发 | `{ message, element }` |
| update:modelValue | 显隐状态变化时触发 | `boolean` |
| update:current | 当前步骤变化时触发 | `number` |

## Tour Methods

| 方法名 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| handlePrev | 非首步时切换到上一步 | - | - |
| handleNext | 非末步时切换到下一步，末步时完成引导 | - | - |
| handleFinish | 完成引导并关闭 | - | - |
| handleSkip | 跳过引导并关闭 | - | - |

## Tour Slots

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| highlight | 自定义高亮区域 | `{ elementInfo }` |
| content | 自定义引导内容 | - |
| prev | 自定义上一步按钮；仅当前步骤大于 0 时渲染 | - |
| next | 自定义下一步按钮 | - |
| skip | 自定义跳过按钮 | - |
| finish | 自定义完成按钮 | - |

## 平台说明

Tour 使用公开的选择器查询和页面滚动 API。目标元素需要在当前页面或 `scope` 作用域内可达，并且在查询时具有有效尺寸。引导层与页面滚动配合时，应避免给路由设置 `disableScroll`。

[返回 X 版安装指南](/x/guide/quick-use)
