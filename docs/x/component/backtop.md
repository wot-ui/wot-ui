---
demoUrl: /x/demo/index.html#/pages/backtop/index
---

# Backtop 回到顶部

用于返回页面顶部的操作按钮。组件监听外部传入的页面滚动距离，点击后调用 `uni.pageScrollTo`。

## 组件类型

### 基本用法

在页面 `onPageScroll` 中读取滚动距离，并通过 `scroll-top` 传给组件。滚动距离严格大于 `top` 时按钮显示。

```html
<wd-backtop :scroll-top="scrollTop" />
```

```ts
import { onPageScroll } from '@dcloudio/uni-app'
import { ref } from 'vue'

const scrollTop = ref(0)

onPageScroll((event) => {
  scrollTop.value = event.scrollTop
})
```

## 组件变体

### 形状与文字

`shape` 支持 `circle` 和 `square`。设置 `text` 后，按钮会在图标下方显示文字。

```html
<wd-backtop
  :scroll-top="scrollTop"
  shape="square"
  text="TOP"
/>
```

### 自定义图标

默认插槽会替换组件内置的图标与文字。

```html
<wd-backtop :scroll-top="scrollTop">
  <text>TOP</text>
</wd-backtop>
```

## 组件样式

### 自定义显示距离

`top` 的单位为 `px`，默认 `300`。

```html
<wd-backtop :scroll-top="scrollTop" :top="600" />
```

### 自定义样式

通过 `custom-style` 调整按钮外观，通过 `icon-style` 调整内置图标。`icon-style` 中的 `color` 和 `font-size` 会解析后传给 X 版 Icon。

```html
<wd-backtop
  :scroll-top="scrollTop"
  custom-style="background:#1C64FD;color:#FFFFFF;"
  icon-style="color:#FFFFFF;"
/>
```

### 自定义返回时长

`duration` 的单位为 `ms`，显式传入 `0` 表示无动画返回顶部。

```html
<wd-backtop
  :scroll-top="scrollTop"
  :duration="1000"
/>
```

## 组件状态

### 显示与隐藏

满足 `scrollTop > top` 时按钮进入。条件不再满足时，组件播放约 300ms 的淡出动画后隐藏。快速跨过阈值时，只采纳最新状态。

## Backtop Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| scroll-top | 页面滚动距离，单位 `px` | `number` | 必填 |
| text | 按钮文字；留空时不显示文字 | `string` | - |
| top | 滚动距离严格大于该值时显示按钮，单位 `px` | `number` | `300` |
| duration | 返回顶部的滚动时长，单位 `ms` | `number` | `100` |
| z-index | 组件层级 | `number` | `10` |
| icon-style | 内置图标自定义样式 | `string` | `''` |
| shape | 按钮形状，可选 `circle`、`square` | `BacktopShape` | `'circle'` |
| bottom | 距离屏幕底部的距离，单位 `px` | `number` | `100` |
| right | 距离屏幕右侧的距离，单位 `px` | `number` | `20` |
| custom-style | 自定义根节点样式 | `string` | `''` |
| custom-class | 自定义根节点类名 | `string` | `''` |

## Backtop Slots

| name | 说明 |
| --- | --- |
| default | 自定义按钮内容 |

## 平台说明

组件固定调用 `uni.pageScrollTo`，适用于页面自身滚动。页面内容由内部 `scroll-view` 滚动时，应通过该滚动容器的 API 返回顶部。`scroll-top` 必须由页面滚动事件持续更新，组件不会自行监听页面滚动。

[返回 X 版安装指南](/x/guide/quick-use)
