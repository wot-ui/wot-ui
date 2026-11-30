---
demoUrl: /x/demo/index.html#/pages/notify/index
---

# Notify 消息通知

Notify 用于在页面顶部或底部展示通知。页面放置 `wd-notify` 后，可以在页面或组件 `setup` 中通过 `useNotify()` 命令式展示，也可以使用 `v-model:visible` 控制组件。

## 组件状态

### 基础用法

```vue
<template>
  <view>
    <wd-button text="显示通知" @click="showNotify('通知内容')" />
    <wd-button text="关闭通知" @click="closeNotify()" />
    <wd-notify />
  </view>
</template>

<script setup lang="ts">
import { useNotify } from '@/uni_modules/wot-ui-x/components/wd-notify'

const { showNotify, closeNotify } = useNotify()
</script>
```

### 自定义配置

```ts
showNotify({
  message: '自定义颜色',
  color: '#AD0000',
  background: '#FFE1E1'
})

showNotify({ message: '从底部显示', position: 'bottom' })
showNotify({ message: '1 秒后关闭', duration: 1000 })
showNotify({ message: '可手动关闭', closable: true, duration: 0 })
```

### 默认配置

`setNotifyDefaultOptions` 会合并修改后续通知的默认值，`resetNotifyDefaultOptions` 会恢复源码默认值。

```ts
import {
  setNotifyDefaultOptions,
  resetNotifyDefaultOptions
} from '@/uni_modules/wot-ui-x/components/wd-notify'

setNotifyDefaultOptions({ type: 'success', duration: 3000 })
resetNotifyDefaultOptions()
```

### 通道隔离

`useNotify(selector)` 与挂载的 `wd-notify` 使用相同的 `selector`。每个通道单独维护状态和计时器。

```vue
<template>
  <view>
    <wd-button text="显示主通道通知" @click="showPrimary()" />
    <wd-button text="显示独立通道通知" @click="showSecondary()" />
    <wd-button text="关闭独立通道通知" @click="secondary.closeNotify()" />
    <wd-notify />
    <wd-notify selector="secondary" />
  </view>
</template>

<script setup lang="ts">
import { useNotify } from '@/uni_modules/wot-ui-x/components/wd-notify'

const primary = useNotify()
const secondary = useNotify('secondary')

function showPrimary() {
  primary.showNotify({ message: '主通道', duration: 0, closable: true })
}

function showSecondary() {
  secondary.showNotify({ message: '独立通道', type: 'primary', position: 'bottom', duration: 0 })
}
</script>
```

## 组件类型

### 通知类型

`type` 可选值为 `primary`、`success`、`warning`、`danger`。

```ts
showNotify({ message: '主要通知', type: 'primary' })
showNotify({ message: '成功通知', type: 'success' })
showNotify({ message: '危险通知', type: 'danger' })
showNotify({ message: '警告通知', type: 'warning' })
```

## 组件样式

### 悬浮通知

设置 `variant="floating"` 后，通知使用独立外边距、圆角和阴影。

```ts
showNotify({
  message: '悬浮通知',
  type: 'primary',
  variant: 'floating',
  closable: true
})
```

### 根节点外移

设置 `rootPortal` 可以将通知移出当前布局层级。按 [RootPortal](./root-portal) 配置页面根节点。外移失败时会触发 `error` 事件。

```html
<wd-notify selector="portal" @error="handlePortalError" />
```

```ts
const portalNotify = useNotify('portal')

portalNotify.showNotify({
  message: '根节点外移通知',
  rootPortal: true,
  duration: 3000
})
```

`safeHeight` 只参与顶部位置的内容区偏移，底部位置使用当前页面窗口的底部偏移。

## 内容形态

### 使用默认插槽

不通过命令式 API 打开时，可以使用受控组件和默认插槽。

```html
<wd-notify v-model:visible="visible" type="success">
  <wd-icon name="check-outline" />
  <text>成功通知</text>
</wd-notify>
```

`message` 支持字符串和数字 `0`，文案按单行省略展示。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| type | 通知类型，可选值为 `primary`、`success`、`warning`、`danger` | `NotifyType` | `danger` |
| color | 字体颜色 | `string` | `''` |
| z-index | 通知层级 | `number` | `99` |
| visible | 受控显示状态；存在同名命令式通道时以通道状态为准 | `boolean` | `false` |
| message | 展示文案，支持字符串和数字 `0` | `string \| number` | `''` |
| selector | 挂载通道标识，与 `useNotify(selector)` 对应 | `string` | `''` |
| duration | 命令式通知的展示时长，单位为毫秒，小于等于 `0` 时常驻；受控组件模式不自动计时，显隐仍由 `visible` 决定 | `number` | `3000` |
| position | 弹出位置，可选值为 `top`、`bottom` | `NotifyPosition` | `top` |
| safe-height | 顶部安全高度，与页面内容区偏移相加 | `number` | - |
| background | 背景颜色 | `string` | `''` |
| root-portal | 是否外移到页面 Portal 宿主 | `boolean` | `false` |
| closable | 是否显示关闭按钮 | `boolean` | `false` |
| variant | 展示形态，可选值为 `filled`、`floating` | `NotifyVariant` | `filled` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:visible | 受控显示状态变化时触发 | `boolean` |
| click | 点击通知内容时触发 | `NotifyClickEvent` |
| opened | 进入动画开始时触发 | - |
| closed | 离开动画开始时触发 | - |
| error | Portal 外移失败时触发 | `NotifyPortalError` |

## Slots

| name | 说明 | 参数 |
| --- | --- | --- |
| prefix | 自定义前缀图标区域 | - |
| default | 自定义通知内容 | - |
| close | 自定义关闭按钮，仅在 `closable` 为 `true` 时渲染；插槽内容不会自动调用关闭逻辑，需由使用方更新 `visible` 或调用 `closeNotify()` | - |

## Methods

| 方法名称 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| showNotify | 展示指定 selector 的通知 | `option: NotifyOptions \| string` | `void` |
| closeNotify | 关闭指定 selector 的通知 | - | `void` |

`useNotify(selector)` 只返回 `showNotify` 与 `closeNotify`。`wd-notify` 组件实例不暴露方法。

### 默认配置函数

`setNotifyDefaultOptions` 与 `resetNotifyDefaultOptions` 从组件入口导入，用于维护后续命令式通知共享的默认配置。

| 函数名称 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| setNotifyDefaultOptions | 合并修改后续通知的默认配置 | `options: NotifyOptions` | `void` |
| resetNotifyDefaultOptions | 恢复源码默认配置 | - | `void` |

## Options

`NotifyOptions` 为 `Partial<NotifyState>`，支持以下字段。

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| type | 通知类型，可选值为 `primary`、`success`、`warning`、`danger` | `NotifyType` | `danger` |
| color | 字体颜色 | `string` | `''` |
| zIndex | 通知层级 | `number` | `99` |
| visible | 通知状态字段；`showNotify()` 会强制将本次状态设为 `true`，受控组件模式通过 Props 中的 `visible` 控制显隐 | `boolean` | `false` |
| message | 展示文案 | `string \| number` | `''` |
| duration | 展示时长，单位为毫秒 | `number` | `3000` |
| position | 弹出位置，可选值为 `top`、`bottom` | `NotifyPosition` | `top` |
| safeHeight | 顶部安全高度 | `number` | - |
| background | 背景颜色 | `string` | `''` |
| rootPortal | 是否外移到页面 Portal 宿主 | `boolean` | `false` |
| closable | 是否显示关闭按钮 | `boolean` | `false` |
| variant | 展示形态，可选值为 `filled`、`floating` | `NotifyVariant` | `filled` |
| onClick | 点击通知时的回调 | `(event: NotifyClickEvent) => void` | - |
| onOpened | 进入动画开始时的回调 | `() => void` | - |
| onClosed | 离开动画开始时的回调 | `() => void` | - |

当 Options 中提供了 `onClick`、`onOpened` 或 `onClosed` 时，对应回调会替代组件同名事件，不会同时触发回调与事件。
