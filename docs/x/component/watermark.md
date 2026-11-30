---
demoUrl: /x/demo/index.html#/pages/watermark/index
---

# Watermark 水印

在页面或局部容器中平铺文字、图片水印，可用于版权保护、品牌展示或内容标识。

## 组件类型

### 局部文字水印

通过 `content` 设置文字，并配置 `:full-screen="false"` 把水印限制在最近的定位容器内。

```html
<view class="watermark-wrap">
  <wd-watermark :full-screen="false" content="wot-ui" />
  <wd-cell-group border>
    <wd-cell title="消息通知" center>
      <wd-switch :model-value="true" />
    </wd-cell>
  </wd-cell-group>
</view>
```

局部水印容器需要 `position: relative`，并按实际页面需要使用 `overflow: hidden` 裁切到容器边界。

### 局部图片水印

通过 `image` 设置图片地址，通过 `image-width` 和 `image-height` 控制单个图片尺寸。

```html
<view class="watermark-wrap">
  <wd-watermark
    :full-screen="false"
    image="https://wot-ui.cn/logo.svg"
    :image-width="38"
    :image-height="38"
  />
</view>
```

### 局部多行文字水印

增大 `width` 和 `height` 后，较长的 `content` 会在单个水印区域内自动换行。

```html
<view class="watermark-wrap">
  <wd-watermark
    :full-screen="false"
    :width="150"
    :height="150"
    content="多行文字水印测试自动换行效果展示，这是一段很长的文本"
  />
</view>
```

## 特殊样式

### 全局水印

`full-screen` 默认为 `true`。通过 `layout` 可在网格布局 `grid` 与错位布局 `staggered` 之间切换。

```html
<wd-watermark content="wot-ui" :width="130" :height="140" layout="grid" />
<wd-watermark content="wot-ui" :width="130" :height="140" layout="staggered" />
```

全局水印脱离普通内容流，并覆盖当前页面视口。页面内存在多个全局水印时，后声明的实例会覆盖在前一个实例之上。

### 自定义层级和透明度

通过 `opacity` 设置透明度，通过 `z-index` 控制水印覆盖层级。

```html
<wd-watermark content="wot-ui" :opacity="0.4" :z-index="1200" />
```

### 平台说明

- App 对 SVG 图片地址和 SVG Data URL 使用原生图片平铺，其他图片通过 Canvas 绘制。
- 微信小程序使用 Canvas 快照参与普通布局，避免原生 Canvas 在滚动容器中的位置滞留。
- App Canvas 字体保证字号、字族和字重，`italic`、`oblique` 等字体样式可能被平台忽略。
- 图片加载或绘制失败时水印区域保持透明，不会复用上一帧内容作为回退。

## Watermark Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| content | 水印文字内容 | `string` | `''` |
| image | 水印图片地址，支持网络图片和 Base64 | `string` | `''` |
| image-height | 单个图片高度，单位为 `px` | `number` | `100` |
| image-width | 单个图片宽度，单位为 `px` | `number` | `100` |
| gutter-x | X 轴间距，单位为 `px` | `number` | `0` |
| gutter-y | Y 轴间距，单位为 `px` | `number` | `0` |
| width | 单个水印区域宽度，单位为 `px` | `number` | `100` |
| height | 单个水印区域高度，单位为 `px` | `number` | `100` |
| full-screen | 是否覆盖当前页面视口 | `boolean` | `true` |
| color | 水印文字颜色 | `string` | `#C9CBD4` |
| size | 水印文字大小，单位为 `px` | `number` | `14` |
| font-style | 水印字体样式，可选 `normal`、`italic`、`oblique` | `WatermarkFontStyle` | `normal` |
| font-weight | 水印字体粗细 | `string \| number` | `normal` |
| font-family | 水印字体系列 | `string` | `PingFang SC` |
| rotate | 水印旋转角度 | `number` | `-25` |
| z-index | 水印层级 | `number` | `1100` |
| opacity | 水印透明度，取值范围为 `0` 到 `1`；不传时读取主题令牌 | `number` | 主题令牌，当前为 `0.6` |
| layout | 水印布局，可选 `grid`、`staggered` | `WatermarkLayout` | `grid` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Watermark Events

`wd-watermark` 不触发公开事件。

## Watermark Slots

`wd-watermark` 不提供公开插槽。

## Watermark Expose

`wd-watermark` 没有公开实例方法。

## 类型定义

```ts
import type {
  WatermarkFontStyle,
  WatermarkLayout,
  WatermarkProps
} from '@/uni_modules/wot-ui-x/components/wd-watermark/types'
```
