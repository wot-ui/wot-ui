---
demoUrl: /x/demo/index.html#/pages/checkbox/index
---

# Checkbox 复选框

复选框可在组内多选，也可单独使用。`wd-checkbox-group` 管理共享配置、选中值、最小与最大选择数量以及批量切换。

## 组件类型

### 基本用法

组内使用 `name` 标识子项，组的 `v-model` 必须与 `name` 的严格身份一致。

```vue
<wd-checkbox-group v-model="value">
  <wd-checkbox :name="1">选项一</wd-checkbox>
  <wd-checkbox :name="2">选项二</wd-checkbox>
</wd-checkbox-group>
```

### 单独使用

```vue
<wd-checkbox v-model="checked">同意服务条款</wd-checkbox>
```

`true-value` 和 `false-value` 可自定义单独使用时的选中与未选中值。

## 组件状态

### 禁用状态

组或子项均可设置 `disabled`。子项显式 `false` 会覆盖组的禁用配置。

```vue
<wd-checkbox-group v-model="value" disabled>
  <wd-checkbox :name="1">选项一</wd-checkbox>
</wd-checkbox-group>
```

### 半选状态

`indeterminate` 适用于普通图标形态，按钮形态不进入半选图标分支。

```vue
<wd-checkbox v-model="checked" indeterminate>半选</wd-checkbox>
```

### 只读状态

```vue
<wd-checkbox-group v-model="value" readonly>
  <wd-checkbox :name="1">选项一</wd-checkbox>
</wd-checkbox-group>
```

## 组件变体

### 勾选在右侧

```vue
<wd-checkbox-group v-model="value" placement="right">
  <wd-checkbox :name="1">选项一</wd-checkbox>
  <wd-checkbox :name="2">选项二</wd-checkbox>
</wd-checkbox-group>
```

### 按钮样式

```vue
<wd-checkbox-group v-model="value" type="button">
  <wd-checkbox :name="1">选项一</wd-checkbox>
  <wd-checkbox :name="2">选项二</wd-checkbox>
</wd-checkbox-group>
```

### 同行展示

```vue
<wd-checkbox-group v-model="value" direction="horizontal">
  <wd-checkbox :name="1">选项一</wd-checkbox>
  <wd-checkbox :name="2">选项二</wd-checkbox>
</wd-checkbox-group>
```

### 最小与最大可选数量

普通点击路径下，`min` 会自动阻止取消到最小值以下，`max` 会阻止继续新增。移除选中项不受 `max` 限制。

```vue
<wd-checkbox-group v-model="value" :min="1" :max="3">
  <wd-checkbox :name="1">选项一</wd-checkbox>
  <wd-checkbox :name="2">选项二</wd-checkbox>
  <wd-checkbox :name="3">选项三</wd-checkbox>
</wd-checkbox-group>
```

## 组件样式

### 修改选中颜色

```vue
<wd-checkbox-group v-model="value" checked-color="#FA4350">
  <wd-checkbox :name="1">选项一</wd-checkbox>
  <wd-checkbox :name="2">选项二</wd-checkbox>
</wd-checkbox-group>
```

### 修改未选中颜色

```vue
<wd-checkbox-group v-model="value" unchecked-color="#FA4350">
  <wd-checkbox :name="1">选项一</wd-checkbox>
  <wd-checkbox :name="2">选项二</wd-checkbox>
</wd-checkbox-group>
```

### 自定义图标

`icon` 插槽接收当前选中状态，可按状态切换图标。

```vue
<wd-checkbox-group v-model="value">
  <wd-checkbox :name="1">
    自定义图标
    <template #icon="{ isChecked }">
      <wd-icon :name="isChecked ? 'star-fill' : 'star'" />
    </template>
  </wd-checkbox>
</wd-checkbox-group>
```

## 特殊样式

### 结合 Cell 使用

```vue
<wd-checkbox-group v-model="value">
  <wd-cell-group border>
    <wd-cell title="消息通知" clickable>
      <wd-checkbox :name="1" />
    </wd-cell>
  </wd-cell-group>
</wd-checkbox-group>
```

### 全选切换

通过组实例调用 `toggleAll`。布尔值表示选中或取消，对象形式支持 `checked` 与 `skipDisabled`。

```ts
groupRef.value?.toggleAll(true)
groupRef.value?.toggleAll({ checked: true, skipDisabled: true })
```

## Checkbox Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| v-model | 单独使用时的绑定值 | `string \| number \| boolean` | `false` |
| name | 组内唯一身份；`0` 和 `false` 也是合法值，但组内多个子项不应共用默认空字符串或同一值 | `string \| number \| boolean` | `''` |
| type | 形状，可选 `circle`、`square`、`button`、`dot` | `CheckboxType` | 继承组 |
| checked-color | 选中颜色 | `string` | 继承组 |
| unchecked-color | 未选中颜色 | `string` | 继承组 |
| disabled | 是否禁用，`null` 表示继承；显式 `false` 会覆盖组禁用及组级 min/max 的自动禁用 | `boolean \| null` | `null` |
| indeterminate | 是否半选 | `boolean` | `false` |
| readonly | 是否只读，`null` 表示继承 | `boolean \| null` | `null` |
| true-value | 单独使用时的选中值 | `CheckboxValue` | `true` |
| false-value | 单独使用时的未选中值 | `CheckboxValue` | `false` |
| placement | 文本相对图标的位置，可选 `left`、`right` | `CheckboxPlacement` | 继承组 |
| direction | 排列方向，可选 `horizontal`、`vertical` | `CheckboxDirection` | 继承组 |
| size | 兼容属性；当前版本不改变勾选框尺寸 | `'large'` | - |
| max-width | 兼容属性；当前版本不截断文本宽度 | `string` | - |
| custom-label-class | 文本样式类 | `string` | - |
| custom-class | 根节点样式类 | `string` | `''` |
| custom-style | 根节点样式 | `string` | `''` |

## CheckboxGroup Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| v-model | 选中值数组 | `CheckboxValue[]` | `[]` |
| type | 子项形状 | `CheckboxType` | `circle` |
| checked-color | 选中颜色 | `string` | - |
| unchecked-color | 未选中颜色 | `string` | - |
| disabled | 是否禁用整组 | `boolean` | `false` |
| readonly | 是否使整组只读；子项显式 `false` 会覆盖 | `boolean` | `false` |
| min | 最少选中数量，`0` 表示不限制；负数会在初始化时抛错 | `number` | `0` |
| max | 最多选中数量，`0` 表示不限制；负数会在初始化时抛错 | `number` | `0` |
| placement | 文本位置 | `CheckboxPlacement` | `left` |
| direction | 排列方向 | `CheckboxDirection` | `vertical` |
| size | 兼容属性；当前版本不改变组内勾选框尺寸 | `'large'` | - |
| custom-class | 根节点样式类 | `string` | `''` |
| custom-style | 根节点样式 | `string` | `''` |

## Checkbox Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 单独使用时绑定值变化 | `CheckboxValue` |
| change | 单独使用时值变化 | `{ value }` |

## CheckboxGroup Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 组选中值变化 | `CheckboxValue[]` |
| change | 组选中值变化 | `{ value: CheckboxValue[] }` |

## Checkbox Methods

| 方法名称 | 说明 | 参数 |
| --- | --- | --- |
| toggle | 切换当前勾选状态，禁用或只读时不操作 | - |

## CheckboxGroup Methods

| 方法名称 | 说明 | 参数 |
| --- | --- | --- |
| toggleAll | 切换全部子项 | `boolean \| { checked?: boolean; skipDisabled?: boolean }` |

`toggleAll` 是程序化操作，不检查组的 `min`、`max`、`readonly` 或组级 `disabled`。`skipDisabled` 只跳过子项显式为 `true` 的禁用项。

`toggleAll` 只为当前已注册子项生成数组，调用者 `modelValue` 中没有对应已挂载子项的值会被丢弃。输出按平台可查询到的子项顺序生成；WeChat 使用注册顺序，App/Web 查询失败时回退注册顺序并输出警告。

## Checkbox Slots

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| default | 文本内容 | `{ labelStyle }` |
| icon | 自定义图标 | `{ isChecked }` |

## CheckboxGroup Slots

| 名称 | 说明 |
| --- | --- |
| default | 复选框列表 |

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式 |
| custom-label-class | 文本样式 |
