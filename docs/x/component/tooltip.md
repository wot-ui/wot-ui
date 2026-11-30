---
demoUrl: /x/demo/index.html#/pages/tooltip/index
---

# Tooltip 文字提示

Tooltip 在目标内容附近展示简短文字或自定义内容，支持 12 个弹出位置、受控显隐、关闭按钮和动态位置更新。

## 组件类型

### 基本用法

默认插槽是触发目标，`content` 是提示文本。

```html
<wd-tooltip placement="top" content="提示文字">
  <wd-button text="点击查看" />
</wd-tooltip>
```

### 弹出位置

`placement` 支持 `top`、`top-start`、`top-end`、`bottom`、`bottom-start`、`bottom-end`、`left`、`left-start`、`left-end`、`right`、`right-start`、`right-end`。

```html
<wd-tooltip placement="right-start" content="右侧提示">
  <wd-button text="right-start" />
</wd-tooltip>
```

### 显示关闭按钮

```html
<wd-tooltip content="点击关闭按钮收起提示" show-close>
  <wd-button text="显示关闭按钮" />
</wd-tooltip>
```

## 组件状态

### 控制显隐

```html
<wd-tooltip v-model="show" content="由外部状态控制显示">
  <wd-button text="受控目标" />
</wd-tooltip>
```

### 禁用

```html
<wd-tooltip disabled content="禁用组件内点击切换">
  <wd-button text="禁用" />
</wd-tooltip>
```

`disabled` 只阻止点击触发区域和关闭按钮切换显隐。受控的 `v-model` 仍可改变状态，实例方法 `open()` 和 `close()` 也不会检查该属性。

## 内容形态

### 多行文本

`content` 插槽可以承载多行文本或其他轻量内容。

```html
<wd-tooltip placement="right">
  <wd-button text="多行文本" />
  <template #content>
    <view class="tooltip-lines">
      <text>第一行提示</text>
      <text>第二行提示</text>
    </view>
  </template>
</wd-tooltip>
```

## 特殊样式

### 动态内容与位置更新

插槽尺寸改变后调用 `updatePosition()` 重新测量。在原生布局环境中可等待内容更新一帧后再调用。

```ts
const tooltipRef = ref<TooltipInstance | null>(null)

function changeWidth() {
  width.value = 150
  setTimeout(() => {
    tooltipRef.value?.updatePosition()
  }, 50)
}
```

### 打开与关闭事件

`open`、`close` 表示状态动作，`change` 携带当前显隐快照。

```html
<wd-tooltip content="显示状态变化" @open="handleOpen" @close="handleClose" @change="handleChange">
  <wd-button text="绑定事件" />
</wd-tooltip>
```

## Tooltip Attributes

| 参数          | 说明                                      | 类型                              | 默认值   |
| ------------- | ----------------------------------------- | --------------------------------- | -------- |
| v-model       | 是否显示文字提示                          | `boolean`                         | `false`  |
| content       | 提示文本或内容数据                        | `string \| Record<string, any>[]` | -        |
| placement     | 弹出位置                                  | `PlacementType`                   | `bottom` |
| offset        | 定位偏移，支持数字、二元数组或 `{ x, y }` | `PopoverOffset`                   | `0`      |
| disabled      | 是否禁用组件内点击切换；不影响受控值和实例方法 | `boolean`                         | `false`  |
| show-close    | 是否显示关闭按钮                          | `boolean`                         | `false`  |
| visible-arrow | 是否显示箭头                              | `boolean`                         | `true`   |
| custom-arrow  | 箭头外部样式类                            | `string`                          | `''`     |
| custom-pop    | 弹出层外部样式类                          | `string`                          | `''`     |
| custom-class  | 触发器外部样式类                          | `string`                          | `''`     |
| custom-style  | 触发器自定义样式                          | `string`                          | `''`     |

## Tooltip Events

| 事件名称          | 说明                                    | 参数                |
| ----------------- | --------------------------------------- | ------------------- |
| update:modelValue | 请求改变显隐状态                        | `value: boolean`    |
| menuclick         | 兼容声明预留；当前 Tooltip 不派发该事件 | `{ item, index }`   |
| change            | 显隐状态变化                            | `{ show: boolean }` |
| open              | 文字提示打开时触发                      | -                   |
| close             | 文字提示关闭时触发                      | -                   |

## Tooltip Methods

| 方法名         | 说明                       | 参数 | 返回值 |
| -------------- | -------------------------- | ---- | ------ |
| open           | 打开文字提示               | -    | `void` |
| close          | 关闭文字提示               | -    | `void` |
| updatePosition | 重新测量内容尺寸并更新定位 | -    | `Promise<void>` |

## Tooltip Slots

| 名称    | 说明                   |
| ------- | ---------------------- |
| default | 触发文字提示的目标内容 |
| content | 自定义提示内容         |
