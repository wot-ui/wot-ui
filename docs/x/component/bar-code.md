---
demoUrl: /x/demo/index.html#/pages/bar-code/index
---

# BarCode 条形码

用于生成一维条形码，支持多种常见格式、文本与颜色配置，以及导出 PNG 图片。

## 组件类型

### 基本用法

通过 `value` 设置条形码内容，默认使用 `auto` 格式。内容最多包含 128 个 UTF-16 代码单元，超出限制时触发 `error`。

```html
<wd-bar-code value="1234567890" />
```

### 常见格式

通过 `format` 指定条码格式。格式名大小写敏感。

```html
<wd-bar-code value="690123456789" format="EAN13" />
<wd-bar-code value="CODE39" format="CODE39" />
<wd-bar-code value="1234567890123" format="ITF14" />
```

### 导出图片

通过组件实例调用 `exportImage()`。Web 返回可直接显示的 PNG Data URL，App 和微信小程序返回可供 `image` 使用的本地 PNG 路径。

```html
<wd-bar-code ref="barCodeRef" value="1234567890" />
<wd-button icon="download" @click="handleExportImage">导出图片</wd-button>
```

```ts
import { ref } from 'vue'
import type { BarCodeInstance } from '@/uni_modules/wot-ui-x/components/wd-bar-code/types'

const barCodeRef = ref<BarCodeInstance | null>(null)

async function handleExportImage() {
  const path = await barCodeRef.value?.exportImage()
  console.log(path)
}
```

## 组件变体

### 文字位置

通过 `text-position` 把文字放在条码上方或下方。

```html
<wd-bar-code value="1234567890" text-position="top" />
<wd-bar-code value="1234567890" text-position="bottom" />
```

### 文字间距

通过 `text-margin` 调整文字与条码之间的距离。

```html
<wd-bar-code value="1234567890" :text-margin="10" />
```

### 隐藏文字

通过 `display-value` 控制是否显示条码文本。

```html
<wd-bar-code value="1234567890" :display-value="false" />
```

## 组件样式

### 自定义颜色

通过 `line-color` 和 `background` 设置线条色与背景色。`background` 传空字符串时不填充背景。

```html
<wd-bar-code value="1234567890" line-color="#4D80F0" background="#E0EAFF" />
```

### 自定义尺寸

`width` 表示包含左右边距的整体宽度，`height` 表示包含上下边距、条和文本在内的整体高度。

```html
<wd-bar-code value="1234567890" :width="260" :height="80" />
<wd-bar-code value="1234567890" :width="320" :height="50" />
<wd-bar-code value="1234567890" :height="140" />
<wd-bar-code value="1234567890" :height="60" :display-value="false" />
```

### 字体样式

通过 `font-size` 设置文字最大字号，文本宽度超出可用空间时会自动缩小。通过 `font-options` 设置 `bold`、`italic` 或 `bold italic`。

```html
<wd-bar-code value="1234567890" :font-size="14" />
<wd-bar-code value="1234567890" :font-size="24" />
<wd-bar-code value="1234567890" font-options="bold italic" />
```

## 特殊样式

### 支持格式

组件支持 `auto`、`CODE128`、`CODE128A`、`CODE128B`、`CODE128C`、`EAN13`、`EAN8`、`UPC`、`UPCE`、`CODE39`、`ITF14`、`MSI`、`MSI10`、`MSI11`、`MSI1010`、`MSI1110`、`pharmacode` 和 `codabar`。

```html
<wd-bar-code value="CODE128" format="CODE128" />
<wd-bar-code value="A123456A" format="codabar" />
```

### 特殊格式尺寸

不同格式的模块数量不同，可以分别调整宽高以获得合适的辨识度。

```html
<wd-bar-code value="1234567" format="EAN8" :width="240" :height="140" />
<wd-bar-code value="12345678901" format="UPC" :width="280" :height="150" />
<wd-bar-code value="123456" format="UPCE" :width="220" :height="130" />
```

## BarCode Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| value | 条形码内容；空字符串不绘制，数字 `0` 仍会编码；最多 128 个 UTF-16 代码单元 | `string \| number` | 必填 |
| format | 条形码格式 | `BarCodeFormat` | `auto` |
| width | 条形码整体宽度，必须为有限正数 | `number` | `200` |
| height | 条形码整体高度，包含边距、条和文本 | `number` | `100` |
| text | 自定义显示文本；不传时使用编码器生成的文本 | `string` | `''` |
| font | 文本字体 | `string` | `monospace` |
| font-size | 文本最大字号，空间不足时自动缩小 | `number` | `20` |
| font-options | 文本字体样式，可选 `bold`、`italic`、`bold italic` | `string` | `''` |
| text-margin | 文本与条码的间距，必须为有限非负数 | `number` | `2` |
| background | 背景色；空字符串表示不填充背景 | `string` | `#ffffff` |
| line-color | 线条颜色 | `string` | `#000000` |
| margin | 四周边距，必须为有限非负数 | `number` | `10` |
| margin-top | 上边距；不传时使用 `margin`，显式 `0` 会保留 | `number` | - |
| margin-bottom | 下边距；不传时使用 `margin`，显式 `0` 会保留 | `number` | - |
| margin-left | 左边距；不传时使用 `margin`，显式 `0` 会保留 | `number` | - |
| margin-right | 右边距；不传时使用 `margin`，显式 `0` 会保留 | `number` | - |
| display-value | 是否显示文本 | `boolean` | `true` |
| text-align | 文本对齐方式，可选 `left`、`center`、`right` | `BarCodeTextAlign` | `center` |
| text-position | 文本位置，可选 `bottom`、`top` | `BarCodeTextPosition` | `bottom` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## BarCode Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| valid | 每次编码校验完成时触发，表示内容是否满足当前格式 | `valid: boolean` |
| error | 编码、绘制或平台能力异常时触发 | `error: unknown` |

## BarCode Slots

`wd-bar-code` 不提供公开插槽。

## BarCode Methods

| 方法名 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| exportImage | 等待最新绘制完成后导出当前条形码 PNG | - | `Promise<string>` |

`exportImage()` 在非法输入、当前平台缺少导出能力或写盘失败时会明确 reject。已成功返回的路径不会因组件卸载被删除，调用方按业务需要自行清理缓存或临时文件。

## 类型定义

```ts
import type {
  BarCodeFormat,
  BarCodeInstance,
  BarCodeProps,
  BarCodeTextAlign,
  BarCodeTextPosition
} from '@/uni_modules/wot-ui-x/components/wd-bar-code/types'
```
