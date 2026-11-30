---
demoUrl: /x/demo/index.html#/pages/gap/index
---

# Gap 间隔槽

用于页面布局中的间距占位，可替代 `margin` 或 `padding`，也可作为底部安全区占位。

## 组件类型

### 基本使用

默认渲染一个高度为 `14px`、背景透明的间隔槽。

```html
<wd-gap />
```

## 组件变体

### 自定义背景色

通过 `bg-color` 设置背景颜色。该值须为具体颜色值。

```html
<wd-gap bg-color="#4d80f0" />
```

### 自定义高度

通过 `height` 设置高度。数字按 `px` 处理，字符串保留原单位。

```html
<wd-gap bg-color="#4d80f0" height="120rpx" />
<wd-gap bg-color="#4d80f0" :height="24" />
```

## 组件样式

### 自定义类名

通过 `custom-class` 外部样式类扩展外观。

```html
<wd-gap custom-class="custom-gap" />
```

```css
.custom-gap {
  padding-bottom: 120rpx;
  background-color: #34d19d;
}
```

## 特殊样式

### 底部安全区

开启 `safe-area-bottom` 后会在原高度之外追加底部安全区内边距，适合底部固定区域占位。

```html
<wd-gap safe-area-bottom height="0" />
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| height | 间隔槽高度，数字按 `px` 处理，字符串保留原单位 | `string \| number` | `14` |
| bg-color | 背景颜色，须为具体颜色值 | `string` | 透明 |
| safe-area-bottom | 是否追加底部安全区内边距 | `boolean` | `false` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

Gap 未声明公开事件。

## Slots

Gap 不提供插槽。

## Methods

Gap 未暴露公开实例方法。
