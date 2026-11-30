---
demoUrl: /x/demo/index.html#/pages/switch/index
---

# Switch 开关

用于在两种状态之间切换。`v-model` 支持布尔、数字和字符串，组件通过严格相等判断激活状态，因此 `0`、`'0'` 和 `false` 是不同值。

## 组件类型

### 基本用法

```html
<wd-switch v-model="enabled" />
```

```ts
const enabled = ref(true)
```

### 自定义值

通过 `active-value` 和 `inactive-value` 设置业务值。

```html
<wd-switch
  v-model="workState"
  active-value="上班"
  inactive-value="下班"
  @change="handleChange"
/>
```

```ts
const workState = ref('上班')

function handleChange({ value }: { value: string | number | boolean }) {
  console.log(value)
}
```

## 组件状态

### 加载

设置 `loading` 后显示加载状态并阻止新交互。`loading-props` 可调整加载图标。

```html
<wd-switch v-model="enabled" loading />
<wd-switch
  v-model="enabled"
  loading
  :loading-props="{ type: 'dots', size: 18 }"
/>
```

### 禁用

```html
<wd-switch v-model="enabled" disabled />
```

## 组件样式

### 颜色

```html
<wd-switch
  v-model="enabled"
  active-color="#12b886"
  inactive-color="#f14646"
/>
```

### 文本与图标

```html
<wd-switch v-model="enabled" active-text="开" inactive-text="关" />
<wd-switch v-model="enabled" active-icon="check" inactive-icon="close" />
<wd-switch
  v-model="enabled"
  active-action-icon="check"
  inactive-action-icon="close"
/>
```

`active-icon` 会替代激活文本，`inactive-icon` 会替代非激活文本。图标名称或图片路径沿用 Icon 组件的公开写法。

### 形状与尺寸

```html
<wd-switch v-model="enabled" shape="round" />
<wd-switch v-model="enabled" shape="square" />
<wd-switch v-model="enabled" :size="36" />
```

`size` 传入数字或 `px` 字符串。其它单位无法换算时使用主题默认尺寸。

## 特殊样式

### 表单内使用

```html
<wd-form-item title="接收通知" center>
  <wd-switch v-model="enabled" size="20" />
</wd-form-item>
```

### 修改前确认

`before-change` 接收目标值。返回 `true` 或 resolve `true` 才切换，返回 `false`、reject 或同步抛错都会保持原值。

```html
<wd-switch v-model="enabled" :before-change="beforeChange" />
```

```ts
const beforeChange = (value: boolean | string | number) =>
  uni.showModal({ title: '确认修改开关状态？' }).then(({ confirm }) => confirm)
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 绑定值，与激活值严格相等时进入激活状态 | `boolean \| string \| number` | `false` |
| disabled | 是否禁用；位于 FormItem/Form 内会同时继承上级禁用状态 | `boolean` | `false` |
| inactive-action-icon | 非激活状态操作按钮图标 | `string` | - |
| active-action-icon | 激活状态操作按钮图标 | `string` | - |
| active-icon | 激活状态图标，设置后忽略 `active-text` | `string` | - |
| inactive-icon | 非激活状态图标，设置后忽略 `inactive-text` | `string` | - |
| active-text | 激活状态文本 | `string` | `''` |
| inactive-text | 非激活状态文本 | `string` | `''` |
| active-value | 激活值 | `boolean \| string \| number` | `true` |
| inactive-value | 非激活值 | `boolean \| string \| number` | `false` |
| active-color | 激活状态背景色 | `string` | - |
| inactive-color | 非激活状态背景色 | `string` | - |
| size | 开关尺寸，数字按 `px` 处理 | `string \| number` | - |
| shape | 形状，可选值为 `round`、`square` | `SwitchShape` | `'round'` |
| loading | 是否显示加载状态 | `boolean` | `false` |
| loading-props | 加载配置 | `Partial<LoadingProps>` | - |
| before-change | 修改前钩子 | `SwitchBeforeChange` | - |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | `v-model` 更新时触发 | `value: boolean \| string \| number` |
| change | 值修改后触发 | `{ value }` |

## Slots

组件未提供插槽。

## 平台说明

X Icon 当前只公开内置图标名和图片路径，因此本版没有经典版的 `class-prefix` 与 CSS 图标属性。需要自定义图标时，请使用 X Icon 已支持的名称或图片路径。
