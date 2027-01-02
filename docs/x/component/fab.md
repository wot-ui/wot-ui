---
demoUrl: /x/demo/index.html#/pages/fab/index
---

# Fab 悬浮按钮

Fab 用于在页面边缘提供一组悬浮操作，支持停靠位置、展开方向、受控状态、拖动吸边和自定义触发器。

## 组件类型

### 基本用法

默认触发器点击后展开或收起 `default` 插槽中的操作按钮。通过 `type` 设置触发器主题。

当前实现中，非 `block` 的 `wd-button` 默认带有 `align-self: flex-start`，在水平展开（`left` / `right`）或垂直展开（`top` / `bottom`）时会覆盖 `.wd-fab__actions` 的 `align-items: center`，导致子按钮相对触发器中心线偏移；同时 `wd-fab` 动作区仅提供外侧 `fab-actions-padding`（默认 `16px`），不会强制改写任意 `default` 插槽内容的尺寸、圆度或相邻间距。若需与官方示例一致的正圆居中且间距均匀的图标动作按钮，请在每个子 `wd-button` 上显式设置宽高、零内边距、`align-self:center` 和 `margin`（与官方 Demo 保持一致）：

```html
<wd-fab type="primary">
  <wd-button
    icon="heart-fill"
    type="primary"
    round
    custom-style="width:32px;height:32px;padding:0;align-self:center;margin:6px;"
    @click="handleLike"
  />
  <wd-button
    icon="star"
    type="success"
    round
    custom-style="width:32px;height:32px;padding:0;align-self:center;margin:6px;"
    @click="handleCollect"
  />
</wd-fab>
```

也可按展开方向调整单轴间距（如水平展开使用 `margin:0 6px;`、垂直展开使用 `margin:6px 0;`）；尺寸、圆度与间距均按调用方显式样式生效，未改变 `wd-fab`、`wd-button` 现有 API、独立纯图标 `round` 按钮尺寸、`block` 或自定义非按钮插槽布局。以上为按源码与官方示例提供的显式样式用法，不代表跨端自动修复或真机已复验。

## 组件变体

### 位置与方向

`position` 控制悬浮按钮停靠位置，`direction` 控制动作列表的展开方向。

```html
<wd-fab position="right-bottom" direction="top" type="primary">
  <wd-button icon="plus" round />
</wd-fab>
```

### 图标

通过 `inactive-icon` 和 `active-icon` 分别设置收起、展开状态的默认触发器图标。

```html
<wd-fab inactive-icon="plus" active-icon="close" />
```

## 组件状态

### 受控显隐

使用 `v-model:active` 控制菜单展开状态，也可以通过组件实例上的 `open()`、`close()` 方法控制。

```html
<wd-button @click="fabRef?.open()">打开菜单</wd-button>
<wd-button @click="fabRef?.close()">关闭菜单</wd-button>
<wd-fab ref="fabRef" v-model:active="active">
  <wd-button icon="settings" round />
</wd-fab>
```

```ts
import type { FabInstance } from '@/uni_modules/wot-ui-x'

const fabRef = ref<FabInstance | null>(null)
const active = ref(false)
```

### 禁用

`disabled` 只禁用默认触发器点击，不限制公开的 `open()`、`close()` 方法，也不阻止拖动。

```html
<wd-fab disabled>
  <wd-button icon="settings" round />
</wd-fab>
```

### 拖动吸边

设置 `draggable` 后，可以拖动触发器。拖动完成后组件按照触发器中心自动吸附到窗口左右边缘，并根据吸附位置调整展开方向。

```html
<wd-fab draggable>
  <wd-button icon="share-alt" round />
</wd-fab>
```

### 同页互斥

页面可以调用 `provideFabGroup()` 获得菜单组句柄。同一组内一个 Fab 展开时会关闭其他已注册的 Fab。

```ts
import { provideFabGroup } from '@/uni_modules/wot-ui-x/components/wd-fab/group'

const group = provideFabGroup()

function closeAllFab() {
  group.closeAll()
}
```

## 特殊样式

### 自定义触发器

`trigger` 插槽用于完全自定义触发器。插槽提供 `disabled` 状态，触发器点击行为由使用方绑定。

```html
<wd-fab position="left-bottom" :expandable="false">
  <template #trigger="{ disabled }">
    <wd-button icon="share-alt" type="danger" :disabled="disabled" @click="handleShare">
      分享给朋友
    </wd-button>
  </template>
</wd-fab>
```

`expandable` 为 `false` 时，点击默认触发器只触发 `click`，不会自动展开菜单。

### 边框间距

`gap` 控制触发器距离窗口四边的间距。未提供或传入非有限数值的边使用 `16px`，负数按 `0` 处理，显式传入 `0` 有效。

```html
<wd-fab :gap="{ top: 24, bottom: 32, left: 0, right: 0 }" />
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| v-model:active | 是否展开动作菜单 | `boolean` | `false` |
| type | 触发器类型，可选值为 `primary`、`success`、`info`、`warning`、`danger` | `FabType` | `primary` |
| position | 停靠位置，可选值为 `left-top`、`right-top`、`left-bottom`、`right-bottom`、`left-center`、`right-center`、`top-center`、`bottom-center` | `FabPosition` | `right-bottom` |
| direction | 展开方向，可选值为 `top`、`right`、`bottom`、`left` | `FabDirection` | `top` |
| disabled | 是否禁用默认触发器；不会限制公开方法与拖动 | `boolean` | `false` |
| inactive-icon | 收起状态图标 | `string` | `plus` |
| active-icon | 展开状态图标 | `string` | `close` |
| z-index | 自定义同层层级 | `number` | 主题 `fab-z-index`（默认 `99`） |
| draggable | 是否允许拖动，结束后自动吸附左右边缘 | `boolean` | `false` |
| gap | 距离窗口四边的间距，缺省边使用 `16`，负数按 `0` 处理 | `FabGap` | `{}` |
| expandable | 是否允许默认触发器展开菜单；`false` 时只派发 `click` | `boolean` | `true` |
| custom-style | 根节点自定义样式 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |

### FabGap

| 参数 | 说明 | 类型 |
| --- | --- | --- |
| top | 距离顶部间距 | `number` |
| right | 距离右侧间距 | `number` |
| bottom | 距离底部间距 | `number` |
| left | 距离左侧间距 | `number` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:active | 展开状态变化时触发 | `boolean` |
| click | `expandable` 为 `false` 时点击默认触发器触发 | - |

## Methods

| 方法名 | 说明 | 参数 |
| --- | --- | --- |
| open | 展开菜单并派发 `update:active(true)` | - |
| close | 收起菜单并派发 `update:active(false)` | - |

## Slots

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| default | 动作按钮区域 | - |
| trigger | 自定义触发器 | `{ disabled: boolean }` |
