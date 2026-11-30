---
demoUrl: /x/demo/index.html#/pages/icon/index
---

# Icon 图标

Icon 用于展示内置图标或图片。传入内置图标名称时渲染字形，传入包含 `/` 的图片路径时渲染图片。

## 组件类型

### 基础用法

通过 `name` 指定图标名称。名称仅支持已提供的内置图标，点击示例图标可以查看当前选择的名称。

```html
<wd-icon name="del" />
```

## 组件样式

### 图标颜色

通过 `color` 设置图标颜色。使用图片时颜色不会改变图片内容。

```html
<wd-icon name="check-circle" color="#07c160" />
```

### 图标大小

通过 `size` 设置图标尺寸。数字按 `px` 处理，字符串支持 `px` 等单位。

```html
<wd-icon name="star" :size="16" />
<wd-icon name="star" :size="24" />
<wd-icon name="star" size="48px" />
```

## 特殊样式

### 图片图标

`name` 中包含 `/` 时，组件将该值作为图片地址并使用 `image` 渲染。

```html
<wd-icon name="/static/logo.svg" :size="48" />
```

### 点击事件

图标根节点会转发点击事件，可以为图标增加选择、跳转等交互。

```html
<wd-icon name="search-line" @click="handleClick" />
```

```ts
function handleClick(event: Event) {
  console.log(event)
}
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| name | 内置图标名称或图片路径 | `string` | `''` |
| color | 图标颜色，须为具体颜色值 | `string` | 主题 `icon-main` |
| size | 图标字号或图片尺寸，数字按 `px` 处理 | `string \| number` | 主题 `icon-font-size` |
| custom-style | 根节点自定义样式 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| click | 点击图标时触发 | `Event` |
