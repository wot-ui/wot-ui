---
demoUrl: /x/demo/index.html#/pages/rate/index
---

# Rate 评分

用于快速评价或展示评分结果。支持点击、滑动、半选和清空评分。

## 组件类型

### 基本用法

```html
<wd-rate v-model="score" @change="handleChange" />
```

```ts
const score = ref(5)

function handleChange({ value }: { value: number }) {
  console.log(value)
}
```

`num` 用于设置最大分值，默认为 `5`。

## 组件状态

### 只读

只读状态阻止点击和滑动，不改变透明度。

```html
<wd-rate v-model="score" readonly />
```

### 禁用

```html
<wd-rate v-model="score" disabled />
```

## 组件样式

### 选中颜色

`active-color` 支持单色、线性渐变或两个颜色值组成的数组。传入两个渐变时，按总分 60% 的位置分段，不逐颗星星计算颜色。

```html
<wd-rate
  v-model="score"
  active-color="linear-gradient(180deg, #ffee00 0%, #fab015 100%)"
/>
<wd-rate v-model="score" :active-color="segmentColors" />
```

### 图标

```html
<wd-rate
  v-model="score"
  icon="Fire"
  active-icon="Fire"
  active-color="var(--wot-red-6)"
/>
<wd-rate
  v-model="score"
  icon="thumb-down-fill"
  active-icon="thumb-up-fill"
  active-color="var(--wot-green-6)"
/>
```

图标使用 X Icon 现有内置名称或图片路径。

### 大小与间距

```html
<wd-rate v-model="score" size="36" space="12px" />
```

## 特殊样式

### 半选

```html
<wd-rate v-model="score" allow-half />
```

### 清空评分

再次点击最小有效分值时会清空。与 `allow-half` 一起使用时，点击半星位置可以清空；拖动不会触发清空。

```html
<wd-rate v-model="score" clearable />
<wd-rate v-model="score" clearable allow-half />
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 当前分数 | `string \| number \| null` | `null` |
| num | 最大分值 | `number` | `5` |
| readonly | 是否只读 | `boolean` | `false` |
| size | 图标大小，数字字符串按 `px` 处理 | `string` | 主题 `rate-size`（当前 `24px`） |
| space | 图标间距，数字按 `px` 处理 | `string \| number` | 主题 `rate-item-space`（当前 `6px`） |
| color | 未选中图标颜色，渐变按首个有效颜色降级 | `string` | 主题 `rate-color` |
| active-color | 选中图标颜色，支持单色、渐变或双段颜色 | `string \| string[]` | 主题 `rate-active-color` |
| icon | 未选中图标名称或图片路径 | `string` | `'star-fill'` |
| active-icon | 选中图标名称或图片路径 | `string` | `'star-fill'` |
| disabled | 是否禁用；位于 FormItem/Form 内会同时继承上级禁用状态 | `boolean` | `false` |
| allow-half | 是否允许半选 | `boolean` | `false` |
| clearable | 是否允许清空评分 | `boolean` | `false` |
| block | 是否块级显示 | `boolean` | `false` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 点击或拖动接受分值后首先触发；同值点击也会触发，`clearable` 下再次点击最小分值会改为 `0` | `value: number` |
| change | 在 `update:modelValue` 之后，以同一分值触发 | `{ value: number }` |

## Slots

组件未提供插槽。

## 平台说明

App 原生渲染暂不支持文字渐变的完整效果。评分图标遇到渐变颜色时使用首个有效颜色纯色显示，Web 和小程序可显示渐变。需要跨端完全一致的视觉时，请传入单色 `active-color`。

X Icon 当前未提供自定义类名前缀与 CSS 图标类能力，因此本版没有经典版的 `icon-prefix` 和 `css-icon` 属性。
