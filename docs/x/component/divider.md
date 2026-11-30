---
demoUrl: /x/demo/index.html#/pages/divider/index
---

# Divider 分割线

用于将内容分隔为多个区域。

## 组件类型

### 基本使用

默认渲染一条水平分割线。

```html
<wd-divider />
```

### 展示文本

在默认插槽中传入内容，可将文本显示在分割线中间。插槽提供 `textStyle`，应将样式应用到实际文本节点。

```html
<wd-divider v-slot="{ textStyle }">
  <text :style="textStyle">展示文本</text>
</wd-divider>
```

## 组件变体

### 内容位置

通过 `content-position` 指定内容位置。

```html
<wd-divider v-slot="{ textStyle }">
  <text :style="textStyle">中间</text>
</wd-divider>
<wd-divider v-slot="{ textStyle }" content-position="left">
  <text :style="textStyle">左侧</text>
</wd-divider>
<wd-divider v-slot="{ textStyle }" content-position="right">
  <text :style="textStyle">右侧</text>
</wd-divider>
```

### 虚线

设置 `dashed` 后使用虚线。

```html
<wd-divider v-slot="{ textStyle }" dashed>
  <text :style="textStyle">虚线分割</text>
</wd-divider>
```

## 组件样式

### 自定义渲染内容

默认插槽可以放置图标或自定义节点。

```html
<wd-divider>
  <wd-icon name="down" size="20" />
</wd-divider>
```

### 自定义文字颜色

设置 `color` 修改插槽内容的文字颜色。该值须为具体颜色值；分割线本身沿用边框颜色，不随该属性变化。

```html
<wd-divider v-slot="{ textStyle }" color="#4d80f0">
  <text :style="textStyle">自定义颜色</text>
</wd-divider>
```

## 特殊样式

### 垂直分割线

设置 `vertical` 后渲染垂直方向分割线。垂直模式下默认插槽不会渲染。

```html
<view class="inline-content">
  <text>文本</text>
  <wd-divider vertical />
  <text>文本</text>
  <wd-divider vertical dashed />
  <text>文本</text>
  <wd-divider vertical :hairline="false" />
  <text>文本</text>
  <wd-divider vertical color="#1989fa" />
  <text>文本</text>
</view>
```

```css
.inline-content {
  display: flex;
  flex-direction: row;
  align-items: center;
}
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| color | 插槽内容文字颜色，须为具体颜色值；分割线颜色不随该属性变化 | `string` | 辅助文字色 |
| content-position | 内容位置，可选值为 `left`、`center`、`right` | `DividerPosition` | `center` |
| dashed | 是否使用虚线 | `boolean` | `false` |
| vertical | 是否显示为垂直分割线 | `boolean` | `false` |
| hairline | 是否使用 0.5px 细线 | `boolean` | `true` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

Divider 未声明公开事件。

## Slots

| 名称 | 说明 | 作用域 |
| --- | --- | --- |
| default | 分割线内容，仅在 `vertical` 为 `false` 时渲染 | `{ textStyle: string }` |

## Methods

Divider 未暴露公开实例方法。

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |
