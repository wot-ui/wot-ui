---
demoUrl: /x/demo/index.html#/pages/img-cropper/index
---

# ImgCropper 图片裁剪

从本地图片生成指定比例的裁剪结果，支持拖动、触屏缩放和旋转。

## 组件类型

### 基本用法

选择图片后，将路径传给 `img-src` 并打开 `v-model`。确认后从 `confirm` 取得临时地址和输出像素尺寸。页面使用纵向 `scroll-view` 时，可参考完整示例，在页面根布局下把裁剪层和滚动区放在同一层，并用页面滚动锁暂停背景滚动。

::: code-group

```html [vue]
<wd-button text="选择图片" @click="chooseImage" />
<wd-img v-if="result" round width="100px" height="100px" :src="result" />
<wd-img-cropper v-model="show" :img-src="source" @confirm="handleConfirm" />
```

```ts [ts]
import { ref } from 'vue'
import type { ImgCropperResult } from '@/uni_modules/wot-ui-x/components/wd-img-cropper/types'

const show = ref(false)
const source = ref('')
const result = ref('')

function chooseImage() {
  uni.chooseImage({
    count: 1,
    success: (res) => {
      const path = (res.tempFilePaths as string[])[0]
      if (!path) return
      source.value = path
      show.value = true
    }
  })
}

function handleConfirm({ tempFilePath }: ImgCropperResult) {
  result.value = tempFilePath
}
```

:::

## 组件配置

### 自定义裁剪比例

`aspect-ratio` 接受 `宽:高` 格式。

#### 3:2 适合拍照

```html
<wd-img-cropper v-model="show" :img-src="source" aspect-ratio="3:2" @confirm="handleConfirm" />
```

#### 16:9 影视比例

```html
<wd-img-cropper v-model="show" :img-src="source" aspect-ratio="16:9" @confirm="handleConfirm" />
```

#### 16:10 宽幅比例

```html
<wd-img-cropper v-model="show" :img-src="source" aspect-ratio="16:10" @confirm="handleConfirm" />
```

## 特殊用法

### 裁剪后上传

在 `confirm` 中保存裁剪结果，让用户先预览，再提交到业务上传服务。App 和微信小程序导出的是临时文件，可将路径传给 `uni.uploadFile`。Web 导出的是 data URL，可先转为 Blob，再按服务端接口使用 `FormData` 上传。

公开示例点击「上传到 MockAPI」才会向示例服务发送裁剪后的图片。业务项目请传入自己的上传地址。

```ts
function uploadFile(filePath: string, uploadUrl: string) {
  uni.uploadFile({
    url: uploadUrl,
    filePath,
    name: 'file'
  })
}
```

```ts
async function uploadDataUrl(dataUrl: string, uploadUrl: string) {
  const blob = await (await fetch(dataUrl)).blob()
  const body = new FormData()
  body.append('file', blob, blob.type === 'image/jpeg' ? 'crop.jpg' : 'crop.png')
  const response = await fetch(uploadUrl, { method: 'POST', body })
  return response.ok
}
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| v-model | 是否打开裁剪组件 | `boolean` | `false` |
| img-src | 待裁剪图片地址 | `string` | `''` |
| img-width | 图片初始宽度，支持数字或 `300`、`300px`、`30%` 等字符串 | <code>number &#124; string</code> | `''` |
| img-height | 图片初始高度，单位规则同 `img-width`。只指定一边时按原图比例推算另一边 | <code>number &#124; string</code> | `''` |
| disabled-rotate | 隐藏旋转按钮并禁用 `setRotate` | `boolean` | `false` |
| export-scale | 导出像素相对裁剪框逻辑尺寸的倍数；非法值回退为 `1`，有限正数最大取 `10` | `number` | `2` |
| max-scale | 最大缩放倍数，实际最小缩放须覆盖裁剪框；非法值不设置上限 | `number` | `3` |
| cancel-button-text | 取消按钮文案，空值使用当前 locale 文案 | `string` | 当前 locale（zh-CN 为“取消”） |
| confirm-button-text | 确认按钮文案，空值使用当前 locale 文案 | `string` | 当前 locale（zh-CN 为“完成”） |
| quality | JPEG 质量，有效范围为 `(0, 1]`；PNG 忽略此值，越界或非法值按 `1` 处理 | `number` | `1` |
| file-type | 导出格式，`jpeg` 与 `jpg` 等价 | `ImgCropperFileType` | `png` |
| aspect-ratio | 裁剪框宽高比，格式为 `宽:高`；任一侧非法时该侧回退为 `1`，例如 `3:0` 变为 `3:1` | `string` | `1:1` |
| custom-style | 根节点样式 | `string` | `''` |
| custom-class | 根节点样式类 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| confirm | 成功导出时触发，随后关闭裁剪层 | `ImgCropperResult`，包含 `tempFilePath`、`width`、`height` |
| cancel | 点击取消时触发 | — |
| imgloaderror | 原生图片加载失败或无法获取原图信息时触发 | 平台错误事件或 `{ src: string }` |
| imgloaded | 原生图片加载完成时触发 | 平台加载事件，类型为 `unknown` |
| error | 裁剪结果生成失败时触发 | `ImgCropperErrorPayload` |
| update:modelValue | 裁剪层请求关闭时更新绑定值 | `false` |

`ImgCropperErrorPayload` 包含 `stage`、`code`、`message` 和可选的 `src`。类型接受 `load` 和 `export` 两种阶段。图片加载事件通过 `imgloaderror` 报告，确认阶段的读取和编码异常通过 `error` 报告。

## Methods

在裁剪层打开后，通过 `ref<ImgCropperInstance>()` 调用实例方法。

| 方法名称 | 说明 | 类型 |
| --- | --- | --- |
| setRotate | 设置绝对角度，按最接近的 90° 取整。传入 `0` 时忽略调用，恢复初始角度可用 `resetImg` | `(angle: number) => void` |
| resetImg | 恢复初始缩放、角度和位置 | `() => void` |
| revertIsAnimation | 设置过渡动画。启用后约 300ms 自动关闭 | <code>(animation: boolean &#124; { value: boolean }) =&gt; void</code> |

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 裁剪层根节点 |

组件内置操作区和画布。远程图片导出还依赖各平台的图片读取能力，Web 远程源需允许跨域读取。
