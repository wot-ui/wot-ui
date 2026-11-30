---
demoUrl: /x/demo/index.html#/pages/signature/index
---

# Signature 签名

基于 Canvas 的签名组件，支持历史记录、笔速模拟的笔锋效果、自定义画笔、自定义操作区和图片导出。

## 组件类型

### 基础用法

监听 `confirm` 获取签名结果。`tempFilePath` 在 Web 为 data URL，在 App 为缓存文件路径，在微信小程序为临时文件路径。

```html
<wd-signature :export-scale="2" background-color="#ffffff" @confirm="handleConfirm" />
```

```ts
function handleConfirm(result: SignatureResult) {
  if (result.success) {
    uni.previewImage({ urls: [result.tempFilePath] })
  }
}
```

### 历史记录

设置 `enable-history` 后，默认操作区显示撤销和恢复。`step` 控制每次撤销或恢复的笔迹数量。

```html
<wd-signature enable-history :step="3" background-color="#f5f5f5" />
```

## 组件变体

### 笔锋模式

`pressure` 根据书写速度模拟线条粗细，不读取硬件压感。`min-width`、`max-width` 和 `min-speed` 控制笔锋范围。

```html
<wd-signature pressure :height="300" />
<wd-signature pressure :height="300" :min-width="1" :max-width="6" :min-speed="1.5" />
```

### 笔锋模式结合历史记录

`pressure` 与 `enable-history` 可同时使用。

```html
<wd-signature pressure enable-history :height="300" background-color="#f5f5f5" />
```

## 组件样式

### 自定义底部按钮

设置 `footer` 作用域插槽后，默认操作区会被完全替换。插槽提供清除、确认、撤销、恢复、步骤状态和历史列表。

```html
<wd-signature enable-history>
  <template #footer="{ clear, confirm, canUndo, canRedo, restore, revoke }">
    <wd-button size="small" :disabled="!canUndo" @click="revoke">撤回</wd-button>
    <wd-button size="small" :disabled="!canRedo" @click="restore">恢复</wd-button>
    <wd-button size="small" @click="clear">清除</wd-button>
    <wd-button size="small" @click="confirm">确定</wd-button>
  </template>
</wd-signature>
```

### 自定义画笔

```html
<wd-signature pen-color="#0083ff" :line-width="4" />
```

`line-width` 在普通模式作为固定线宽，在笔锋模式下作为回退线宽。

### 导出设置

`file-type` 支持 `png` 和 `jpg`。`quality` 仅对 JPG 有效，`export-scale` 影响导出像素尺寸，并同步反映在 `confirm` 结果的宽高中。

```html
<wd-signature
  file-type="jpg"
  :quality="0.8"
  :export-scale="2"
  @confirm="handleConfirm"
/>
```

`export-scale` 非正数会回退为 `1`，大于 `10` 会按 `10` 处理。

## 特殊样式

### 弹窗中使用

弹层布局完成后调用 `init()`，可重新测量画布并重绘。

```html
<wd-popup v-model="visible" @after-enter="signatureRef?.init()">
  <wd-signature
    ref="signatureRef"
    :height="300"
    enable-history
    pressure
    background-color="#f5f5f5"
  />
</wd-popup>
```

```ts
const visible = ref(false)
const signatureRef = ref<SignatureInstance>()
```

### 横屏签名

在 Android App、iPhone App、HarmonyOS App 和手机微信小程序中，可以把签名板放在独立页面，并在 `pages.json` 给该页面的 `style` 设置 `pageOrientation: "landscape"`。横屏后根据窗口尺寸和安全区布局画布。iPhone 发行包的 `Info.plist` 需允许横屏方向，iPad 页面随设备方向适配。

#### Web 横屏布局

可将签名板放进由 CSS 旋转的父容器。父元素旋转后，通过 `touch-rotation` 传入旋转角、旋转中心与画布原点，组件会把屏幕触点换算为画布坐标。

```html
<wd-signature
  :width="canvasWidth"
  :height="canvasHeight"
  :touch-rotation="{
    angle: -90,
    pivotX: viewportWidth / 2,
    pivotY: viewportHeight / 2,
    originX: canvasCenterX,
    originY: canvasCenterY
  }"
/>
```

布局或旋转尺寸变化后调用 `init(true)`，强制重新测量并重绘。

### 滚动与尺寸

`disable-scroll` 默认阻止画布触摸继续滚动页面。App 原生事件对 `preventDefault` 的支持有限，该属性按平台能力尽力阻止滚动。

`width` 默认 `100%`，`height` 默认 `150px`。数字按 `px` 处理，带单位的字符串原样使用。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| pen-color | 签名笔颜色 | `string` | `#000` |
| line-width | 普通画笔宽度或笔锋回退宽度 | `number` | `3` |
| confirm-text | 默认确认按钮文案 | `string` | 内置中文文案 |
| clear-text | 默认清空按钮文案 | `string` | 内置中文文案 |
| revoke-text | 默认撤销按钮文案 | `string` | 内置中文文案 |
| restore-text | 默认恢复按钮文案 | `string` | 内置中文文案 |
| file-type | 导出图片类型 | `png \| jpg` | `png` |
| quality | JPG 导出质量 | `number` | `1` |
| export-scale | 导出缩放比例 | `number` | `1` |
| disabled | 是否阻止新的笔迹 | `boolean` | `false` |
| height | 画布高度 | `string \| number` | `150px` |
| width | 画布宽度 | `string \| number` | `100%` |
| background-color | 画板背景色 | `string` | 透明 |
| disable-scroll | 是否尽力阻止画布触摸引起滚动 | `boolean` | `true` |
| enable-history | 是否在默认操作区显示撤销与恢复 | `boolean` | `false` |
| step | 每次撤销或恢复的笔迹数 | `number` | `1` |
| undo-text | 兼容属性，当前默认操作区不消费 | `string` | - |
| redo-text | 兼容属性，当前默认操作区不消费 | `string` | - |
| pressure | 是否启用速度模拟笔锋 | `boolean` | `false` |
| max-width | 笔锋最大线宽 | `number` | `6` |
| min-width | 笔锋最小线宽 | `number` | `2` |
| min-speed | 笔锋最小速度阈值 | `number` | `1.5` |
| touch-rotation | 父元素 CSS 旋转时的触点反变换参数 | `SignatureTouchRotation` | - |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

`disabled` 只阻止新增笔迹，不会禁用清除、撤销、恢复和确认。

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| start | 开始一笔时触发 | 触摸事件 |
| signing | 书写过程中触发 | 触摸事件 |
| end | 结束一笔时触发 | 触摸事件 |
| confirm | 导出完成时触发，成功或失败都会触发 | `SignatureResult` |
| clear | 清空签名时触发 | - |

## Methods

| 方法名称 | 说明 | 参数 |
| --- | --- | --- |
| init | 初始化或重新测量画布 | `forceUpdate?: boolean` |
| confirm | 导出图片并触发 `confirm` | - |
| clear | 清空笔迹和历史 | - |
| restore | 恢复最近撤销的笔迹 | - |
| revoke | 撤销最近的笔迹 | - |

## Slots

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| footer | 替换默认底部操作区 | `{ clear, confirm, currentStep, revoke, restore, canUndo, canRedo, historyList }` |

## Types

### SignatureResult

| 键名 | 说明 | 类型 |
| --- | --- | --- |
| tempFilePath | 导出图片地址，失败时为空字符串 | `string` |
| success | 是否成功导出 | `boolean` |
| width | 导出结果宽度 | `number` |
| height | 导出结果高度 | `number` |

### SignatureTouchRotation

| 键名 | 说明 | 类型 |
| --- | --- | --- |
| angle | 顺时针旋转角度，单位为 deg | `number` |
| pivotX | 屏幕坐标中的旋转中心 X，可选，缺省时使用画布矩形中心 | `number \| undefined` |
| pivotY | 屏幕坐标中的旋转中心 Y，可选，缺省时使用画布矩形中心 | `number \| undefined` |
| originX | 画布本地坐标中的旋转中心 X，可选，缺省时使用画布水平中心 | `number \| undefined` |
| originY | 画布本地坐标中的旋转中心 Y，可选，缺省时使用画布垂直中心 | `number \| undefined` |
