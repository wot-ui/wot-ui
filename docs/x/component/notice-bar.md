---
demoUrl: /x/demo/index.html#/pages/notice-bar/index
---

# NoticeBar 通知栏

NoticeBar 用于在页面中展示横向滚动、竖向轮播或多行通知内容。

## 组件类型

### 基础用法

通过 `text` 设置文案，通过 `prefix` 设置左侧图标。

```html
<wd-notice-bar text="这是一条消息提示信息" prefix="exclamation-circle-fill" />
```

## 组件变体

### 类型修改

`type` 可选值为 `warning`、`info`、`danger`、`''`。

```html
<wd-notice-bar type="warning" text="警告通知" />
<wd-notice-bar type="info" text="信息通知" />
<wd-notice-bar type="danger" text="危险通知" />
```

### 可关闭

```html
<wd-notice-bar text="可关闭通知" closable />
```

## 内容形态

### 禁止滚动

```html
<wd-notice-bar text="欲买桂花同载酒，终不似少年游…" :scrollable="false" prefix="stop" />
```

### 使用插槽

`prefix` 属性优先于 `prefix` 插槽。`suffix` 插槽会替代默认关闭按钮。

```html
<wd-notice-bar :scrollable="false">
  <template #prefix>
    <wd-icon name="stop" />
  </template>
  <text>通知内容</text>
  <template #suffix>
    <text>查看</text>
  </template>
</wd-notice-bar>
```

### 多行展示

仅在横向模式且 `:scrollable="false"` 时，`wrapable` 会启用换行展示。

```html
<wd-notice-bar text="较长的通知内容" wrapable :scrollable="false" />
```

## 组件样式

### 自定义颜色

```html
<wd-notice-bar
  text="自定义颜色"
  prefix="robot"
  color="#12B886"
  background-color="#F0F9EB"
/>
```

## 特殊用法

### 多文本轮播

横向模式下，`text` 传入字符串数组会依次滚动，并在切换时触发 `next`。

```html
<wd-notice-bar :text="items" prefix="thunderbolt" @next="handleNext" />
```

```ts
const items = ['第一条消息', '第二条消息', '第三条消息']

function handleNext(index: number) {
  console.log(index)
}
```

### 垂直滚动

设置 `direction="vertical"` 后，字符串数组会逐条滚动。只有一条文本时保持静态展示。

```html
<wd-notice-bar direction="vertical" :text="items" :delay="3" />
```

### 点击事件与动画重置

```ts
function handleClick({ index, text }: { index: number; text?: string }) {
  console.log(index, text)
}
```

```html
<wd-notice-bar ref="noticeBarRef" direction="vertical" :text="items" @click="handleClick" />
```

```ts
noticeBarRef.value?.reset()
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| text | 通知文案；数组在横向轮播、竖向逐条滚动 | `string \| string[]` | `''` |
| type | 通知类型，可选值为 `warning`、`info`、`danger`、`''` | `NoticeBarType` | `warning` |
| scrollable | 横向模式是否开启滚动；竖向模式仅根据条目数量决定是否轮播 | `boolean` | `true` |
| delay | 每段滚动前的等待时间，单位为秒；非法值或负数按 `0` 处理 | `number` | `1` |
| speed | 滚动速度，单位为 `px/s`；同时用于横向位移与竖向逐条推进，小于等于 `0` 或非有限值时静止展示 | `number` | `50` |
| closable | 是否显示关闭按钮 | `boolean` | `false` |
| wrapable | 是否换行展示，仅在横向且 `scrollable=false` 时生效 | `boolean` | `false` |
| prefix | 左侧图标名称，优先于 `prefix` 插槽 | `string` | `''` |
| color | 文字和图标颜色 | `string` | `''` |
| background-color | 背景颜色 | `string` | `''` |
| direction | 滚动方向，可选值为 `horizontal`、`vertical` | `NoticeBarScrollDirection` | `horizontal` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| close | 点击关闭按钮时触发 | - |
| next | 切换到下一条文本时触发 | `index: number` |
| click | 点击文本内容时触发 | `NoticeBarClickPayload` |

## Methods

| 方法名称 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| reset | 停止并重新播放动画，不重新显示已关闭的节点 | - | `void` |

## Slots

| name | 说明 | 参数 |
| --- | --- | --- |
| prefix | 自定义左侧内容，传入 `prefix` 属性时不会渲染 | - |
| default | 自定义横向通知内容；数组轮播共用该插槽且不提供当前项作用域参数，竖向模式忽略该插槽 | - |
| suffix | 自定义右侧内容，会替代默认关闭按钮 | - |

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |
