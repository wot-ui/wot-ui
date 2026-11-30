---
demoUrl: /x/demo/index.html#/pages/root-portal/index
---

# Root Portal 根节点传送

RootPortal 将内容从声明位置移到页面根布局，用于解决复杂布局中的层级、裁剪与 `fixed` 定位问题。

## 组件类型

### 基本用法

在页面 `setup` 中调用 `providePagePortal({ usePageRoot: true })`，把返回的 `targetId` 绑定到已有的页面根 `view`。这个写法可以各端共用。微信和支付宝小程序会直接使用原生页面根，仅面向小程序的页面可省略根节点的 ID 绑定，并调用 `providePagePortal()`。

```html
<view :id="targetId" style="flex:1">
  <wd-button type="primary" text="显示弹窗" @click="show = true" />
  <wd-root-portal v-if="show">
    <view class="modal">
      <text>这是一个页面级弹窗</text>
      <wd-button text="关闭" @click="show = false" />
    </view>
  </wd-root-portal>
</view>
```

```ts
import { ref } from 'vue'
import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { providePagePortal } from '@/uni_modules/wot-ui-x'

const show = ref(false)
const { targetId, setActive, dispose } = providePagePortal({ usePageRoot: true })

onHide(() => setActive(false))
onShow(() => setActive(true))
onUnload(dispose)
```

```scss
.modal {
  position: fixed;
  top: 0;
  left: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
}
```

### 页内模式

设置 `:root-portal="false"` 后，内容留在声明位置渲染，不再要求页面存在 Portal 宿主。

```html
<wd-root-portal :root-portal="false">
  <wd-button>页内按钮</wd-button>
</wd-root-portal>
```

## 特殊样式

### 与弹层组件配合使用

支持 `root-portal` 属性的弹层组件可以自行外移，例如 SelectPicker。同一页的弹层共用上述页面配置。

```html
<wd-cell title="选择商品分类" :value="selectedLabel" is-link @click="showPicker = true" />
<wd-select-picker
  v-model="selectedValues"
  v-model:visible="showPicker"
  :columns="columns"
  root-portal
  @confirm="handleConfirm"
/>
```

### 局部主题

RootPortal 会在物理页面根节点重新发布当前逻辑主题。声明位置的普通 CSS 祖先规则不会自动迁移，主题变量会通过 Provider 边界同步。

```html
<wd-config-provider :theme-vars="{ primary6: '#7c3aed' }">
  <wd-root-portal>
    <wd-button type="primary">使用声明位置的主题</wd-button>
  </wd-root-portal>
</wd-config-provider>
```

### 层级

同一页面根布局内的 RootPortal 可以按 `z-index` 决定相互层级。

```html
<wd-root-portal :z-index="100">
  <view>较高层级内容</view>
</wd-root-portal>
```

## 使用注意

- `rootPortal` 默认为 `true`。App 和 H5 需要把 `targetId` 绑定到有有效尺寸的根布局。页面有 `scroll-view` 时，将 ID 绑在它外面的页面根 `view`。
- 页面显隐时通过 `setActive()` 同步状态，卸载时调用 `dispose()`。
- App 和 H5 已使用 `providePagePortal()` 加 `wd-portal-host` 的页面仍可沿用原写法。
- 外移内容适合弹窗和弹出层。普通内容留在组件树中更容易保持布局与样式继承关系。

## 页面宿主 API

在页面 `setup` 中调用一次 `providePagePortal(options?)`。启用 `usePageRoot` 时，把返回的 `targetId` 绑定到页面根 `view`。具体接入方式见上方基本用法。

| 返回成员 | 说明 | 类型 |
| --- | --- | --- |
| targetId | 页面外移目标的 ID | `string` |
| status | 页面宿主当前状态 | `ComputedRef<PortalStatus>` |
| error | 宿主测量报错时的错误信息，无错误时为 `null` | `ComputedRef<PortalError \| null>` |
| locked | 页面滚动是否锁定，可用于控制 `scroll-view` 的 `direction` | `ComputedRef<boolean>` |
| setActive | 在页面显示和隐藏时同步状态，恢复显示时重新测量宿主 | `(active: boolean) => void` |
| refresh | 布局或尺寸变化后重新测量，或在宿主未就绪时重试 | `() => void` |
| dispose | 页面卸载时释放宿主和滚动锁 | `() => void` |

`PortalStatus` 可取 `missing`、`pending`、`ready`、`hidden`、`failed`、`disposed`。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-portal | 是否外移到当前页面根布局。`false` 时按页内模式渲染 | `boolean` | `true` |
| z-index | 同一宿主中各 RootPortal 直接相邻节点之间的层级 | `number` | `0` |
| custom-style | 根节点自定义样式 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| ready | 内容完成页内渲染或外移挂载时触发 | `mode: 'portal' \| 'inline'` |
| error | 缺少宿主、挂载失败或宿主测量失败时触发 | `PortalError` |

### PortalError

| 字段 | 说明 | 类型 |
| --- | --- | --- |
| code | 错误类别 | `'missing-provider' \| 'missing-host' \| 'duplicate-host' \| 'host-not-ready' \| 'mount-failed'` |
| message | 可读错误信息 | `string` |

## Slots

| 名称 | 说明 |
| --- | --- |
| default | 需要渲染或外移的内容 |
