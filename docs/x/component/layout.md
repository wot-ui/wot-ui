---
demoUrl: /x/demo/index.html#/pages/layout/index
---

# Layout 布局

Layout 使用 `wd-row` 与 `wd-col` 提供 24 列栅格布局，并支持分栏、偏移、间隔、主轴对齐和交叉轴对齐。

## 布局能力

### 基础用法

`wd-col` 通过 `span` 指定当前列占用的栅格数，总列数为 24。

```html
<wd-row>
  <wd-col :span="24">span: 24</wd-col>
</wd-row>
<wd-row>
  <wd-col :span="12">span: 12</wd-col>
  <wd-col :span="12">span: 12</wd-col>
</wd-row>
<wd-row>
  <wd-col :span="8">span: 8</wd-col>
  <wd-col :span="8">span: 8</wd-col>
  <wd-col :span="8">span: 8</wd-col>
</wd-row>
```

栅格只负责列宽。列内背景、内边距、文字样式等内容可使用普通类名或 `custom-style` 自行定义。

### 分栏偏移

通过 `offset` 设置左侧间隔的栅格列数，计算方式与 `span` 相同。

```html
<wd-row>
  <wd-col :span="4">span: 4</wd-col>
  <wd-col :span="8" :offset="4">span: 8 offset: 4</wd-col>
</wd-row>
```

### 分栏间隔

通过 `gutter` 设置列之间的间距，单位为 `px`，不能小于 `0`。间距由相邻列的左右内边距实现，行节点使用对应负外边距抵消两侧留白。

```html
<wd-row :gutter="20">
  <wd-col :span="8">span: 8</wd-col>
  <wd-col :span="8">span: 8</wd-col>
  <wd-col :span="8">span: 8</wd-col>
</wd-row>
```

### 主轴对齐

通过 `justify` 设置行的主轴对齐方式。

```html
<wd-row justify="center">
  <wd-col :span="6">center</wd-col>
  <wd-col :span="6">center</wd-col>
</wd-row>
<wd-row justify="space-between">
  <wd-col :span="6">between</wd-col>
  <wd-col :span="6">between</wd-col>
</wd-row>
```

### 交叉轴对齐

通过 `align` 设置行的交叉轴对齐方式。

```html
<wd-row align="middle">
  <wd-col :span="8"><view class="tall">middle</view></wd-col>
  <wd-col :span="8">middle</wd-col>
</wd-row>
<wd-row align="bottom">
  <wd-col :span="8"><view class="tall">bottom</view></wd-col>
  <wd-col :span="8">bottom</wd-col>
</wd-row>
```

## Row Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| gutter | 列元素之间的间距，单位为 `px`，不能小于 `0` | `number` | `0` |
| justify | 主轴对齐方式，可选值为 `start`、`center`、`end`、`space-between`、`space-around`、`space-evenly` | `RowJustify` | `start` |
| align | 交叉轴对齐方式，可选值为 `top`、`middle`、`bottom` | `RowAlign` | `top` |
| custom-style | 根节点自定义样式 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |

## Col Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| span | 列元素宽度，以 24 列栅格计算 | `number` | `24` |
| offset | 列元素左侧偏移的栅格列数 | `number` | `0` |
| custom-style | 根节点自定义样式 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |

## Row Slots

| 名称 | 说明 |
| --- | --- |
| default | 行内容 |

## Col Slots

| 名称 | 说明 |
| --- | --- |
| default | 列内容 |

## 使用说明

`wd-col` 通过最近的父级 `wd-row` 获取 `gutter`。脱离 `wd-row` 时按 `gutter` 为 `0` 渲染。`span`、`offset` 应使用非负数，变化为负数时会输出错误信息。
