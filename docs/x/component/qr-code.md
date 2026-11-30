---
demoUrl: /x/demo/index.html#/pages/qr-code/index
---

# QRCode 二维码

用于生成二维码，支持尺寸、颜色、纠错级别、中心 Logo 与 PNG 导出。

## 使用注意

- 组件使用 Canvas 绘制，`logo` 的加载能力受当前平台图片能力影响。
- 远程图片需要目标平台允许访问并能被 Canvas 图片加载器解析。
- Logo 加载失败时组件触发 `error`，二维码本体仍会保留。

## 基础用法

### 基础二维码

通过 `text` 设置二维码内容。

```html
<wd-qr-code text="https://wot-ui.cn" />
```

### 自定义尺寸

通过 `size` 设置二维码逻辑尺寸，单位为 `px`。尺寸必须为有限正数。

```html
<wd-qr-code text="https://wot-ui.cn" :size="280" />
```

### 自定义颜色

通过 `color-dark` 和 `color-light` 分别设置深色模块与浅色背景。

```html
<wd-qr-code text="https://wot-ui.cn" color-dark="#3c9cff" color-light="#f2f7ff" />
```

## 样式能力

### 带 Logo

通过 `logo` 在二维码中心绘制图片。

```html
<wd-qr-code text="https://wot-ui.cn" logo="https://wot-ui.cn/assets/black_mao_square.png" />
```

### Logo 尺寸

通过 `logo-width` 和 `logo-height` 调整 Logo 尺寸。Logo 周围会保留固定白色衬底，避免遮挡二维码模块后影响识别。

```html
<wd-qr-code
  text="https://wot-ui.cn"
  logo="https://wot-ui.cn/assets/black_mao_square.png"
  :logo-width="52"
  :logo-height="52"
/>
```

## 特殊样式

### 纠错级别

通过 `correct-level` 设置纠错级别，可选 `L`、`M`、`Q`、`H`。传入未知值时按 `H` 处理。

```html
<wd-qr-code text="https://wot-ui.cn" correct-level="M" />
```

### 外边距

通过 `margin` 设置二维码与画布边缘的距离，单位为 `px`。该值必须大于等于 `0`，且小于 `size / 2`。

```html
<wd-qr-code text="https://wot-ui.cn" :size="220" :margin="12" />
```

## 方法

### 导出图片

通过组件实例调用 `exportImage()`。Web 返回可直接显示的 PNG Data URL，App 和微信小程序返回本地 PNG 路径。

```html
<wd-qr-code ref="qrCodeRef" text="https://wot-ui.cn" />
<wd-button @click="handleExport">导出二维码</wd-button>
```

```ts
import { ref } from 'vue'
import type { QrCodeInstance } from '@/uni_modules/wot-ui-x/components/wd-qr-code/types'

const qrCodeRef = ref<QrCodeInstance | null>(null)

async function handleExport() {
  const path = await qrCodeRef.value?.exportImage()
  console.log(path)
}
```

导出会等待调用时的最新绘制完成。非法尺寸或边距、平台缺少导出能力、写盘失败或组件卸载都会让 Promise reject。已成功返回的路径不会因组件卸载被删除，调用方应在临时文件失效前使用，并按需清理。

## QrCode Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| text | 二维码内容；空字符串只绘制浅色底 | `string` | `''` |
| size | 二维码逻辑尺寸，单位为 `px` | `number` | `200` |
| correct-level | 纠错级别，可选 `L`、`M`、`Q`、`H` | `QrCodeCorrectLevel` | `H` |
| color-dark | 深色模块颜色 | `string` | `#000000` |
| color-light | 浅色背景颜色 | `string` | `#FFFFFF` |
| margin | 二维码外边距，单位为 `px`，需小于 `size / 2` | `number` | `0` |
| logo | 中心 Logo 图片地址 | `string` | `''` |
| logo-width | Logo 宽度，单位为 `px` | `number` | `70` |
| logo-height | Logo 高度，单位为 `px` | `number` | `70` |
| canvas-id | Canvas ID；不传时自动生成实例级唯一 ID | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## QrCode Events

| 事件名称 | 说明 | 回调参数 |
| --- | --- | --- |
| click | 点击二维码时触发 | `event: Event` |
| error | Canvas 初始化、编码、绘制或 Logo 加载失败时触发 | `error: unknown` |

## QrCode Slots

`wd-qr-code` 不提供公开插槽。

## QrCode Methods

| 方法名称 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| exportImage | 等待最新绘制完成后导出当前二维码 PNG | - | `Promise<string>` |

## 类型定义

```ts
import type {
  QrCodeCorrectLevel,
  QrCodeInstance,
  QrCodeProps
} from '@/uni_modules/wot-ui-x/components/wd-qr-code/types'
```
