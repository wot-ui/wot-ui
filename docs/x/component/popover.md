---
demoUrl: /x/demo/index.html#/pages/popover/index
---

# Popover 气泡

Popover 在目标内容附近展示文本、菜单或自定义内容，支持 12 个弹出位置、受控显隐和动态位置更新。

## 组件类型

### 普通模式

默认插槽是触发目标，`content` 或 `content` 插槽是弹出内容。

```html
<wd-popover v-model="show" placement="bottom" content="这是一段内容。">
  <wd-button text="点击展示" />
</wd-popover>
```

```ts
const show = ref(false)
```

### 菜单模式

`mode="menu"` 时将内容数组渲染为菜单。点击菜单项会先请求关闭气泡，再派发 `menuclick`。

```html
<wd-popover v-model="show" mode="menu" :content="menuItems" @menuclick="handleMenuClick">
  <wd-button text="列表" />
</wd-popover>
```

```ts
import type { PopoverMenuItem } from '@/uni_modules/wot-ui-x'

const menuItems: PopoverMenuItem[] = [
  { content: '全部标记已读', iconClass: 'check' },
  { content: '清空最近会话', iconClass: 'delete' }
]
```

## 组件状态

### 受控显隐

`v-model` 控制显隐。组件内部点击目标时会请求更新绑定值，外部也可以直接同步修改。

```html
<wd-popover v-model="show" content="由外部状态控制显示">
  <wd-button text="受控目标" />
</wd-popover>
```

### 禁用

```html
<wd-popover disabled content="禁用组件内点击切换">
  <wd-button text="禁用" />
</wd-popover>
```

`disabled` 只阻止点击触发区域和关闭按钮切换显隐。受控的 `v-model` 仍可改变状态，实例方法 `open()` 和 `close()` 也不会检查该属性。

## 组件变体

### 弹出位置

`placement` 支持以目标为中心的 `top`、`bottom`、`left`、`right`，以及各方向的 `-start`、`-end` 对齐位置。

```html
<wd-popover v-model="show" placement="top-start" content="向上并左对齐">
  <wd-button text="点击展示" />
</wd-popover>
```

## 组件样式

### 内容插槽

`content` 插槽可直接组织文本、图标和按钮，其优先级高于 `content` 属性。

```html
<wd-popover v-model="show">
  <template #content>
    <view class="custom-content">
      <text>自定义内容</text>
      <wd-button size="small" text="操作" />
    </view>
  </template>
  <wd-button text="点击展示" />
</wd-popover>
```

### 显示关闭按钮

```html
<wd-popover v-model="show" content="可手动关闭" show-close>
  <wd-button text="显示关闭按钮" />
</wd-popover>
```

## 特殊样式

### 动态内容与位置更新

插槽内容尺寸改变后，调用实例 `updatePosition()` 重新测量。页面根布局应保持 `overflow: visible`，否则浮层可能被裁剪。

```html
<wd-popover ref="popoverRef" v-model="show">
  <template #content>
    <view :style="{ width: `${width}px` }">内容</view>
  </template>
  <wd-button text="动态内容" />
</wd-popover>
```

```ts
const popoverRef = ref<PopoverInstance | null>(null)

function resize() {
  width.value = 250
  nextTick(() => {
    popoverRef.value?.updatePosition()
  })
}
```

### 点击外部关闭

页面可创建浮层队列，在根点击处理中调用 `closeOutside`。弹出层自身会阻止这次关闭继续影响当前可见项。

```ts
import { useFloatingQueue } from '@/uni_modules/wot-ui-x/components/wd-popover/queue'

const { closeOutside } = useFloatingQueue()
```

## Attributes

| 参数          | 说明                                      | 类型                          | 默认值   |
| ------------- | ----------------------------------------- | ----------------------------- | -------- |
| v-model       | 是否显示气泡                              | `boolean`                     | `false`  |
| content       | 普通文本或菜单项数组                      | `string \| PopoverMenuItem[]` | -        |
| mode          | 内容模式，可选 `normal`、`menu`           | `PopoverMode`                 | `normal` |
| placement     | 弹出位置                                  | `PlacementType`               | `bottom` |
| offset        | 定位偏移，支持数字、二元数组或 `{ x, y }` | `PopoverOffset`               | `0`      |
| disabled      | 是否禁用组件内点击切换；不影响受控值和实例方法 | `boolean`                     | `false`  |
| show-close    | 是否显示关闭按钮                          | `boolean`                     | `false`  |
| visible-arrow | 是否显示箭头                              | `boolean`                     | `true`   |
| custom-arrow  | 箭头外部样式类                            | `string`                      | `''`     |
| custom-pop    | 弹出层外部样式类                          | `string`                      | `''`     |
| custom-class  | 触发器外部样式类                          | `string`                      | `''`     |
| custom-style  | 触发器自定义样式                          | `string`                      | `''`     |

### PlacementType

可选值为 `top`、`top-start`、`top-end`、`bottom`、`bottom-start`、`bottom-end`、`left`、`left-start`、`left-end`、`right`、`right-start`、`right-end`。

### PopoverMenuItem

| 字段      | 说明         | 类型     |
| --------- | ------------ | -------- |
| content   | 菜单项文本   | `string` |
| iconClass | 菜单项图标名 | `string` |

## Events

| 事件名称          | 说明                 | 参数                                       |
| ----------------- | -------------------- | ------------------------------------------ |
| update:modelValue | 请求改变显隐状态     | `value: boolean`                           |
| menuclick         | 点击菜单模式中的选项 | `{ item: PopoverMenuItem, index: number }` |
| change            | 显隐状态变化         | `{ show: boolean }`                        |
| open              | 气泡打开时触发       | -                                          |
| close             | 气泡关闭时触发       | -                                          |

## Methods

| 方法名         | 说明                       | 参数 | 返回值 |
| -------------- | -------------------------- | ---- | ------ |
| open           | 打开气泡                   | -    | `void` |
| close          | 关闭气泡                   | -    | `void` |
| updatePosition | 重新测量内容尺寸并更新定位 | -    | `Promise<void>` |

## Slots

| 名称    | 说明               |
| ------- | ------------------ |
| default | 触发气泡的目标内容 |
| content | 自定义弹出内容     |
