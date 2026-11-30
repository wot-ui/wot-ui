---
demoUrl: /x/demo/index.html#/pages/input-number/index
---

# InputNumber 计数器

计数器由减少按钮、输入框和增加按钮组成，用于在限定范围内调整数字。

## 组件类型

### 基本用法

```vue
<wd-input-number v-model="value" @change="handleChange" />
```

## 组件状态

### 禁用

```vue
<wd-input-number v-model="value" disabled />
```

### 禁用输入框

交互动画与按钮仍可用，输入框不能直接编辑。

```vue
<wd-input-number v-model="value" disable-input />
```

### 禁用减号按钮

```vue
<wd-input-number v-model="value" disable-minus />
```

### 禁用加号按钮

```vue
<wd-input-number v-model="value" disable-plus />
```

## 组件变体

### 主题样式

内置 `default`、`primary`、`outline-split`、`outline` 四种主题。

```vue
<wd-input-number v-model="value" theme="primary" />
<wd-input-number v-model="value" theme="outline" />
```

### 圆角样式

```vue
<wd-input-number v-model="value" round theme="primary" />
```

## 组件样式

### 设置步长

```vue
<wd-input-number v-model="value" :step="2" />
```

### 设置最小值与最大值

```vue
<wd-input-number v-model="value" :min="3" :max="10" />
```

### 设置小数精度

```vue
<wd-input-number v-model="value" :precision="1" :step="0.1" />
```

### 严格步进

严格步进按“0 的倍数网格”修正，而不是以 `min` 为起点。

```vue
<wd-input-number v-model="value" :step="2" step-strictly />
```

### 严格步进与边界限制

```vue
<wd-input-number v-model="value" :min="3" :max="15" :step="2" step-strictly />
```

### 修改输入框宽度

```vue
<wd-input-number v-model="value" input-width="70px" />
```

## 特殊用法

### 无输入框

```vue
<wd-input-number v-model="value" without-input />
```

### 允许空值

```vue
<wd-input-number v-model="value" allow-null placeholder="不限" />
```

### 非允许空值但可临时删除

输入过程中可以暂时出现空值，失焦后按规则修正。

```vue
<wd-input-number v-model="value" :allow-null="false" :min="1" />
```

### 键盘弹起不上推页面

```vue
<wd-input-number v-model="value" :adjust-position="false" />
```

### 非立即更新模式

```vue
<wd-input-number v-model="value" :immediate-change="false" />
```

### 初始化时自动修正

```vue
<wd-input-number
  v-model="value"
  :min="3"
  :max="15"
  :step="2"
  :update-on-init="true"
  step-strictly
/>
```

### 异步变更

`before-change` 返回 `false` 或拒绝 Promise 时取消本次变更，支持异步校验。

```ts
const beforeChange = (value: number | string) => {
  return new Promise<boolean>((resolve) => {
    setTimeout(() => resolve(Number(value) <= 100), 300)
  })
}
```

### 长按加减

开启后长按按钮会连续步进，起步等待 600ms，之后每 250ms 重复一次。

```vue
<wd-input-number v-model="value" long-press />
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| v-model | 绑定值 | `number \| string` | 必填 |
| min | 最小值 | `number` | `1` |
| max | 最大值 | `number` | `Number.MAX_SAFE_INTEGER` |
| step | 步进值 | `number` | `1` |
| step-strictly | 是否严格使用步进值倍数 | `boolean` | `false` |
| precision | 小数精度 | `number \| string` | `0` |
| disabled | 是否禁用全部操作 | `boolean` | `false` |
| disable-input | 是否禁用输入框 | `boolean` | `false` |
| disable-minus | 是否禁用减少按钮 | `boolean` | `false` |
| disable-plus | 是否禁用增加按钮 | `boolean` | `false` |
| without-input | 是否隐藏输入框 | `boolean` | `false` |
| input-width | 输入框宽度，数字按 `px` 处理 | `number \| string` | - |
| allow-null | 是否允许空值 | `boolean` | `false` |
| placeholder | 输入框占位文本 | `string` | `''` |
| adjust-position | 键盘弹起时是否上推页面 | `boolean` | `true` |
| before-change | 提交前拦截回调；返回 `false`、同步抛错或 Promise 拒绝时取消本次变更 | `(value) => boolean \| Promise<boolean>` | - |
| long-press | 是否开启长按连续步进 | `boolean` | `false` |
| immediate-change | 输入时是否立即更新，否则在失焦和按钮操作时更新 | `boolean` | `true` |
| update-on-init | 初始化时是否回写修正结果 | `boolean` | `true` |
| input-type | 原生输入类型，可选 `number`、`digit` | `InputNumberInputType` | `digit` |
| theme | 主题，可选 `default`、`outline`、`outline-split`、`primary` | `InputNumberTheme` | `default` |
| round | 是否使用圆角按钮 | `boolean` | `false` |
| custom-class | 根节点样式类 | `string` | `''` |
| custom-style | 根节点样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 绑定值更新 | `number \| string` |
| change | 变更提交后触发 | `{ value }` |
| focus | 可编辑输入框获得焦点时触发 | 原生焦点 `detail` |
| blur | 可编辑输入框失去焦点时触发 | `{ value }`，其中 `value` 为原生原始输入 |
