---
demoUrl: /x/demo/index.html#/pages/curtain/index
---

# Curtain 幕帘

一般用于公告图片、活动入口等居中弹窗展示。

## 组件类型

### 基本用法

通过 `v-model` 控制显示与隐藏，通过 `src` 设置幕帘图片，通过 `to` 设置图片点击后的跳转地址，通过 `width` 设置图片宽度。图片高度会根据原图比例自动计算。

```html
<wd-button @click="visible = true">展示幕帘</wd-button>
<wd-curtain v-model="visible" :src="imageSrc" to="/pages/button/index" :width="280" />
```

```ts
import { ref } from 'vue'

const visible = ref(false)
const imageSrc = '/static/demo/curtain/black-mao-1.png'
```

图片点击时，组件先执行 `to` 跳转，再触发 `click`，最后根据 `close-on-click` 决定是否关闭幕帘。

## 组件样式

### 修改关闭按钮位置

`close-position` 可设置关闭按钮位于图片内部或图片边界之外。

```html
<wd-curtain v-model="visible" :src="imageSrc" :width="280" close-position="top-left" />
<wd-curtain v-model="visible" :src="imageSrc" :width="280" close-position="top" />
<wd-curtain v-model="visible" :src="imageSrc" :width="280" close-position="top-right" />
<wd-curtain v-model="visible" :src="imageSrc" :width="280" close-position="bottom-left" />
<wd-curtain v-model="visible" :src="imageSrc" :width="280" close-position="bottom" />
<wd-curtain v-model="visible" :src="imageSrc" :width="280" close-position="bottom-right" />
```

`top`、`bottom`、`top-left` 等外侧位置会为关闭按钮预留布局高度，不会覆盖图片内容。

## 组件状态

### 点击遮罩可关闭

设置 `close-on-click-modal` 后，点击遮罩会关闭幕帘。

```html
<wd-curtain
  v-model="visible"
  :src="imageSrc"
  :width="280"
  close-position="bottom-right"
  close-on-click-modal
/>
```

### 控制图片点击关闭

`close-on-click` 默认为 `true`。设置为 `false` 后，点击图片只触发跳转和 `click` 事件，不关闭幕帘。

```html
<wd-curtain v-model="visible" :src="imageSrc" :width="280" :close-on-click="false" />
```

## 特殊样式

### 自定义关闭按钮

使用 `close` 插槽替换默认关闭按钮。插槽不提供作用域参数，自定义内容需要由使用方定位。

```html
<wd-curtain v-model="visible" :src="imageSrc" :width="280">
  <template #close>
    <view class="custom-close" @click="visible = false">关闭</view>
  </template>
</wd-curtain>
```

### 根节点传送

设置 `root-portal` 后，弹层会脱离普通内容树，适合处理页面祖先节点的 `overflow`、`transform` 或层叠上下文造成的定位问题。页面需要提供可用宿主，测量或挂载失败时会触发 `error`。

```html
<wd-curtain v-model="visible" :src="imageSrc" :width="280" root-portal />
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| v-model / model-value | 绑定值，控制幕帘显示与关闭 | `boolean` | `false` |
| value | 旧版绑定值；请优先使用 `model-value` | `boolean` | `false` |
| src | 幕帘图片地址，支持网络地址和本地静态资源 | `string` | - |
| width | 幕帘图片宽度，单位为 `px`；不传、`0` 或非法值时保持图片自然尺寸 | `number` | - |
| to | 点击图片后的跳转地址 | `string` | - |
| close-position | 关闭按钮位置，可选 `inset`、`top`、`bottom`、`top-left`、`top-right`、`bottom-left`、`bottom-right` | `ClosePosition` | `inset` |
| close-on-click-modal | 点击遮罩是否关闭 | `boolean` | `false` |
| hide-when-close | 关闭时是否隐藏弹层内容 | `boolean` | `true` |
| z-index | 弹层层级 | `number` | `10` |
| custom-close-class | 默认关闭按钮的自定义类名 | `string` | `''` |
| custom-close-style | 默认关闭按钮的自定义样式 | `string` | `''` |
| root-portal | 是否从普通内容树中脱离 | `boolean` | `false` |
| show-menu-by-longpress | 长按图片是否显示识别小程序码菜单，仅微信小程序绑定 | `boolean` | `false` |
| close-on-click | 点击图片后是否关闭幕帘 | `boolean` | `true` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

`value` 与 `model-value` 同时传入时，初始值取二者的逻辑或；挂载后两个属性的变化会分别覆盖内部状态，以最后一次变更为准。

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 内部显示状态变化时触发，用于 `v-model` | `value: boolean` |
| click | 点击幕帘图片时触发 | - |
| close | 显示状态变为关闭时触发 | - |
| closed | 关闭动画结束后触发 | - |
| click-modal | 点击遮罩时触发 | - |
| beforeenter | 进入动画开始前触发 | - |
| enter | 进入动画执行时触发 | - |
| afterenter | 进入动画结束后触发 | - |
| beforeleave | 离开动画开始前触发 | - |
| leave | 离开动画执行时触发 | - |
| afterleave | 离开动画结束后触发 | - |
| load | 图片加载完成时触发，并用于更新图片比例 | - |
| error | 图片加载失败时触发，不携带参数。`root-portal` 缺少宿主时由内部 Popup 报告错误 | - |

## Slots

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| close | 自定义关闭按钮，替换默认关闭按钮 | - |

## Expose

`wd-curtain` 没有公开实例方法。

## 类型定义

```ts
import type {
  ClosePosition,
  CurtainProps
} from '@/uni_modules/wot-ui-x/components/wd-curtain/types'
```
