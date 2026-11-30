---
demoUrl: /x/demo/index.html#/pages/sort-button/index
---

# SortButton 排序按钮

SortButton 用于展示升序、降序和重置三种排序状态。

## 组件类型

### 基本用法

通过 `v-model` 绑定排序值，`1` 表示升序，`0` 表示重置，`-1` 表示降序。

```html
<wd-sort-button v-model="value" title="价格" @change="handleChange" />
```

```ts
const value = ref<SortButtonValue>(0)

function handleChange({ value }: SortButtonChangeDetail) {
  console.log(value)
}
```

## 组件变体

### 允许重置

设置 `allow-reset` 后，按钮可以从升序或降序回到 `0`。

```html
<wd-sort-button v-model="value" title="价格" allow-reset />
```

### 优先切换为降序

设置 `desc-first` 后，从重置状态首次切换时优先进入降序。

```html
<wd-sort-button v-model="value" title="价格" desc-first />
```

## 组件样式

### 显示下划线

```html
<wd-sort-button v-model="value" title="价格" line />
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 当前排序值，`1` 为升序、`0` 为重置、`-1` 为降序 | `SortButtonValue` | `0` |
| title | 排序按钮文案 | `string` | `''` |
| allow-reset | 是否允许从排序状态回到重置状态 | `boolean` | `false` |
| desc-first | 是否优先切换为降序 | `boolean` | `false` |
| line | 是否显示下划线 | `boolean` | `false` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 排序方向变化时触发 | `SortButtonValue` |
| change | 排序方向变化时触发 | `{ value: SortButtonValue }` |

组件不对外提供插槽和实例方法。
