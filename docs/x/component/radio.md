---
demoUrl: /x/demo/index.html#/pages/radio/index
---

# Radio 单选框

单选框用于从一组备选项中选择一项，`wd-radio-group` 管理当前值和共享配置。

## 组件类型

### 基本用法

组 `v-model` 与子项 `value` 按严格相等比较，`0`、`'0'` 与 `false` 互不相等。

```vue
<wd-radio-group v-model="value">
  <wd-radio :value="1">选项一</wd-radio>
  <wd-radio :value="2">选项二</wd-radio>
</wd-radio-group>
```

### 按钮形态

```vue
<wd-radio-group v-model="value" type="button">
  <wd-radio :value="1">选项一</wd-radio>
  <wd-radio :value="2">选项二</wd-radio>
</wd-radio-group>
```

按钮默认横排，与设置 `direction="horizontal"` 的效果相同。设置 `direction="vertical"` 后，每个按钮占满一行。单个 `wd-radio` 的 `direction` 优先于组设置。

```vue
<wd-radio-group v-model="value" type="button" direction="vertical">
  <wd-radio :value="1">选项一</wd-radio>
  <wd-radio :value="2">选项二</wd-radio>
</wd-radio-group>
```

## 组件状态

### 禁用

组和子项均可设置 `disabled`，子项显式 `false` 会覆盖组配置。

```vue
<wd-radio-group v-model="value" disabled />
```

### 只读状态

```vue
<wd-radio-group v-model="value" readonly />
```

### 允许取消选中

开启 `allow-uncheck` 后，再次点击已选项会输出 `null`。

```vue
<wd-radio-group v-model="value" allow-uncheck />
```

## 组件样式

### 图标位置

```vue
<wd-radio-group v-model="value" placement="right" />
```

### 修改选中的颜色

```vue
<wd-radio-group v-model="value" checked-color="#FA4350" />
```

### 修改未选中颜色

```vue
<wd-radio-group v-model="value" unchecked-color="#FA4350" />
```

## 特殊样式

### Props 优先级

子项的 `type`、颜色、禁用、只读、方向和位置配置优先于组。子项显式 `false` 可以覆盖组的禁用或只读状态。

```vue
<wd-radio-group v-model="value" type="button" disabled>
  <wd-radio :value="1" :disabled="false">仍可操作</wd-radio>
  <wd-radio :value="2">继承禁用</wd-radio>
</wd-radio-group>
```

### 结合 Cell 使用

```vue
<wd-radio-group v-model="value">
  <wd-cell-group border>
    <wd-cell title="选项一" clickable @click="value = 1">
      <template #suffix>
        <wd-radio :value="1" />
      </template>
    </wd-cell>
  </wd-cell-group>
</wd-radio-group>
```

### 自定义图标

```vue
<wd-radio :value="1">
  自定义图标
  <template #icon="{ isChecked }">
    <wd-icon :name="isChecked ? 'star-fill' : 'star'" />
  </template>
</wd-radio>
```

## 布局能力

### 同行展示

```vue
<wd-radio-group v-model="value" direction="horizontal">
  <wd-radio :value="1">选项一</wd-radio>
  <wd-radio :value="2">选项二</wd-radio>
</wd-radio-group>
```

## RadioGroup Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| v-model | 当前选中值，`allow-uncheck` 取消后为 `null` | `RadioValue \| null` | - |
| type | 形状，可选 `circle`、`square`、`dot`、`button` | `RadioType` | `circle` |
| checked-color | 选中颜色 | `string` | - |
| unchecked-color | 未选中颜色 | `string` | - |
| disabled | 是否禁用整组 | `boolean` | `false` |
| readonly | 是否只读 | `boolean` | `false` |
| placement | 图标位置，可选 `left`、`right` | `RadioPlacement` | `left` |
| direction | 排列方向，可选 `horizontal`、`vertical` | `RadioDirection` | 按钮型为 `horizontal`，其他类型为 `vertical` |
| allow-uncheck | 是否允许再次点击取消选中 | `boolean` | `false` |
| custom-class | 根节点样式类 | `string` | `''` |
| custom-style | 根节点样式 | `string` | `''` |

## RadioGroup Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 可选中项请求更新后首先触发；同值重选仍会派发，`allow-uncheck` 下取消当前项时值变为 `null` | `RadioValue \| null` |
| change | 对同一更新请求，在 `update:modelValue` 之后触发，包括同值重选 | `{ value: RadioValue \| null }` |

## Radio Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| value | 单选项值，必填 | `RadioValue` | - |
| type | 形状 | `RadioType` | 继承组 |
| checked-color | 选中颜色 | `string` | 继承组 |
| unchecked-color | 未选中颜色 | `string` | 继承组 |
| disabled | 是否禁用；继承 RadioGroup，位于 FormItem/Form 内时上级禁用始终生效 | `boolean` | 继承组 |
| readonly | 是否只读 | `boolean` | 继承组 |
| direction | 排列方向 | `RadioDirection` | 继承组的显式方向，未设置时按子项类型决定 |
| placement | 图标位置 | `RadioPlacement` | 继承组 |
| custom-label-class | 文本样式类 | `string` | - |
| custom-class | 根节点样式类 | `string` | `''` |
| custom-style | 根节点样式 | `string` | `''` |

## Slots

| 组件 | 名称 | 说明 | 参数 |
| --- | --- | --- | --- |
| wd-radio-group | default | 单选项列表 | - |
| wd-radio | default | 单选项文本 | `{ labelStyle }` |
| wd-radio | icon | 自定义图标 | `{ isChecked }` |

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式 |
| custom-label-class | 单选项文本样式 |
