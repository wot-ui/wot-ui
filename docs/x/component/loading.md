---
demoUrl: /x/demo/index.html#/pages/loading/index
---

# Loading 加载指示器

Loading 提供环形、旋转、点状和波纹四种加载形态，可配置颜色、尺寸、方向和文字内容。

## 组件类型

### 类型

`type` 支持 `circular`、`spinner`、`dots` 和 `wave`。

```html
<wd-loading />
<wd-loading type="spinner" />
<wd-loading type="dots" />
<wd-loading type="wave" />
```

## 组件样式

### 颜色

`color` 必须使用具体颜色值。未设置时使用当前主题的 Loading 主色。

```html
<wd-loading color="#ee0a24" />
<wd-loading type="spinner" color="#ee0a24" />
```

### 大小

数字按 `px` 处理，带单位字符串原样使用。

```html
<wd-loading :size="20" />
<wd-loading size="50px" />
```

## 内容形态

### 显示文字

`text` 显示内置文字，默认插槽优先于 `text`。

```html
<wd-loading text="加载中..." />
<wd-loading type="spinner">
  <text>加载中...</text>
</wd-loading>
```

### 水平方向

```html
<wd-loading direction="horizontal" text="加载中..." />
```

## Attributes

| 参数                 | 说明                                                   | 类型               | 默认值          |
| -------------------- | ------------------------------------------------------ | ------------------ | --------------- |
| type                 | 指示器类型，可选 `circular`、`spinner`、`dots`、`wave` | `LoadingType`      | `circular`      |
| color                | 指示器和文字颜色，应为具体颜色值                       | `string`           | 主题加载色      |
| size                 | 指示器尺寸，数字按 `px` 处理                           | `string \| number` | 主题尺寸 `28px` |
| direction            | 指示器与文字方向，可选 `horizontal`、`vertical`        | `LoadingDirection` | `vertical`      |
| text                 | 加载文案，默认插槽优先                                 | `string`           | -               |
| custom-spinner-class | 指示器外部样式类                                       | `string`           | `''`            |
| custom-class         | 根节点外部样式类                                       | `string`           | `''`            |
| custom-style         | 根节点自定义样式                                       | `string`           | `''`            |

## Slots

| 名称    | 说明                                |
| ------- | ----------------------------------- |
| default | 自定义加载文案或内容；优先于 `text` |

## Events

`wd-loading` 不声明组件事件。

## Methods

`wd-loading` 不暴露实例方法。
