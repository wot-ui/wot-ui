---
demoUrl: /x/demo/index.html#/pages/skeleton/index
---

# Skeleton 骨架屏

骨架屏用于内容加载时占位。可以从预设主题开始，也可以用行列配置搭建占位布局。

## 组件类型

### 基本用法

通过 `theme` 设置不同骨架主题，常用于文本、头像、图片、段落等场景。

::: code-group
```html
<wd-skeleton theme="avatar" />
<wd-skeleton theme="image" />
<wd-skeleton theme="text" />
<wd-skeleton theme="paragraph" />
```
:::

## 组件样式

### 宫格骨架屏

非空的 `row-col` 优先于 `theme`。通过 `row-col` 组合多行多列占位结构，可以构造宫格骨架屏。

::: code-group
```html
<wd-skeleton :row-col="grid" />
```
```ts
import type { SkeletonRowCol } from '@/uni_modules/wot-ui-x/components/wd-skeleton/types'

const grid: SkeletonRowCol[] = [
  [
    { width: '48px', height: '48px' },
    { width: '48px', height: '48px' },
    { width: '48px', height: '48px' },
    { width: '48px', height: '48px' },
    { width: '48px', height: '48px' }
  ],
  [
    { width: '48px', height: '16px' },
    { width: '48px', height: '16px' },
    { width: '48px', height: '16px' },
    { width: '48px', height: '16px' },
    { width: '48px', height: '16px' }
  ]
]
```
:::

### 单元格骨架屏

可以组合头像、矩形块与文本行，模拟常见单元格列表布局。

```html
<view style="display: flex">
  <wd-skeleton :row-col="[{ size: '48px', type: 'circle' }]" />
  <wd-skeleton :custom-style="{ width: '0px', flex: 1, marginLeft: '12px' }" :row-col="[{ width: '50%' }, { width: '100%' }]" />
</view>
<view style="display: flex; margin-top: 20px">
  <wd-skeleton :row-col="[{ size: '48px', type: 'rect' }]" />
  <wd-skeleton :custom-style="{ width: '0px', flex: 1, marginLeft: '12px' }" :row-col="[{ width: '50%' }, { width: '100%' }]" />
</view>
```

### 图片组合骨架屏

可以结合 `row-col` 自定义图片卡片与图文混排占位结构。

```html
<wd-skeleton :row-col="[{ height: '171px' }, 1, { width: '107px' }, [{ width: '93px' }, { width: '32px', marginLeft: '41px' }]]" />
<wd-skeleton :custom-style="{ marginTop: '20px' }" :row-col="[{ height: '171px' }, 1, { width: '107px' }, [{ width: '93px' }, { width: '32px', marginLeft: '41px' }]]" />
```

## 特殊样式

### 渐变加载动画

设置 `animation="gradient"` 开启渐变加载动画。

```html
<wd-skeleton animation="gradient" theme="paragraph" />
```

### 闪烁加载动画

设置 `animation="flashed"` 开启闪烁加载动画。

```html
<view style="display: flex">
  <wd-skeleton :row-col="[{ size: '48px', type: 'circle' }]" />
  <wd-skeleton :custom-style="{ width: '0px', flex: 1, marginLeft: '12px' }" animation="flashed" theme="paragraph" />
</view>
```

### 插槽内容

通过默认插槽写入实际内容，`loading` 为 `true` 时显示骨架屏，切换为 `false` 后显示插槽内容。

::: code-group
```html
<wd-skeleton :row-col="grid" :loading="loading">
  <wd-grid icon-size="32px">
    <wd-grid-item icon="camera" text="文字" />
    <wd-grid-item icon="camera" text="文字" />
    <wd-grid-item icon="camera" text="文字" />
    <wd-grid-item icon="camera" text="文字" />
    <wd-grid-item icon="camera" text="文字" />
  </wd-grid>
</wd-skeleton>
```
```ts
const loading = ref(true)
```
:::

---

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| theme | 骨架屏主题，可选值为 `text`、`avatar`、`paragraph`、`image` | `SkeletonTheme` | `'text'` |
| row-col | 自定义每行占位配置，用于设置行列数量、宽高、间距、圆角和占位类型等，支持数字、对象、对象数组 | `SkeletonRowCol[]` | `[]` |
| loading | 是否显示骨架屏 | `boolean` | `true` |
| animation | 动画类型，可选值为 `gradient`、`flashed`，空字符串关闭动画 | `SkeletonAnimation` | `''` |
| custom-class | 根节点自定义类名，数组可包含字符串、类名映射或嵌套数组 | `SkeletonClassValue` | `''` |
| custom-style | 自定义内联样式 | `CSSProperties` | `{}` |

## Slots

| name | 说明 |
| --- | --- |
| default | `loading` 结束后展示的实际内容 |

## 类型说明

### SkeletonTheme

可选值为 `text`、`avatar`、`paragraph`、`image`。

### SkeletonAnimation

可选值为 `gradient`、`flashed` 和空字符串。

### SkeletonRowCol 配置示例

`row-col` 的每个元素对应一行。传数字时生成一列默认文本占位。传对象时生成一列，传对象数组时生成多列。

| 字段 | 说明 | 类型 |
| --- | --- | --- |
| type | 占位形状，可选值为 `rect`、`circle`、`text`，默认 `text` | `string` |
| size | 同时设置宽度和高度，随后可用 `width`、`height` 分别覆盖 | `string \| number` |
| width、height | 占位宽高 | `string \| number` |
| margin、marginLeft、marginRight | 外边距 | `string \| number` |
| borderRadius | 圆角半径 | `string \| number` |
| background | 背景简写 | `string` |
| backgroundColor | 背景颜色，覆盖 `background` 中的颜色 | `string` |

尺寸字段传数字时按 px 处理。

```ts
// 三行，每行一列默认文本占位
const textRows = [1, 1, 1]

// 三行，第三行自定义宽度
const sizedRows = [1, 1, { width: '100px' }]

// 第三行包含两列，分别设置宽度和右外边距
const mixedRows = [1, 1, [{ width: '50%' }, { width: '40%', marginRight: '10px' }]]
```
