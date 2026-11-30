---
demoUrl: /x/demo/index.html#/pages/form/index
---

# Form 表单

表单由 `wd-form`、`wd-form-item` 和输入控件组成。`wd-form` 管理数据模型、错误提示、禁用状态和字段注册，`wd-form-item` 负责标题、描述、必填标记与错误信息展示。

## 校验引擎说明

`FormSchema` 接收整个表单模型，`validate()` 返回问题数组或问题数组的 Promise。每个问题使用 `path` 数组定位字段，并由表单层拼接为点路径。

```ts
import type { FormSchema } from '@/uni_modules/wot-ui-x/components/wd-form/types'

const schema: FormSchema = {
  validate(model) {
    return model.phone ? [] : [{ path: ['phone'], message: '请输入手机号' }]
  },
  isRequired(path) {
    return path === 'phone'
  }
}
```

### Zod 安装

Zod 不包含在组件库运行时中。使用 `zodAdapter` 前，需要在应用项目中安装 `zod`。

```bash
pnpm add zod
```

### 结合 zodAdapter 使用

```ts
import { z } from 'zod'
import { zodAdapter } from '@/uni_modules/wot-ui-x/components/wd-form'

const schema = zodAdapter(
  z.object({
    contact: z.string().min(1, '请输入联系人'),
    phone: z.string().min(11, '请输入手机号')
  })
)
```

## 自定义校验引擎

自定义引擎可以同步返回问题数组，也可以返回 Promise。`validate()` 本身只有在 schema 抛错或 Promise 拒绝时才会拒绝。

## 组件类型

### 基础用法

在 `model` 上声明数据对象，在 `wd-form-item` 上使用 `prop` 指定字段路径。

```vue
<wd-form ref="formRef" :model="model" :schema="schema">
  <wd-form-item title="联系人" prop="contact">
    <wd-input v-model="model.contact" />
  </wd-form-item>
</wd-form>
```

## 组件配置

### 校验错误提示方式

`error-type` 可取 `message`、`toast` 或 `none`。`toast` 只展示按表单项顺序得到的第一条错误。

```vue
<wd-form :model="model" :schema="schema" error-type="toast" />
```

### 禁用表单控件

设置 `disabled` 后，支持禁用态的内部控件继承禁用状态，`wd-form-item` 也会拦截点击入口。

```vue
<wd-form :model="model" disabled />
```

### 隐藏字段校验

使用 `v-if` 卸载的表单项不会参与可见错误匹配和最终 `valid` 判断。字段重新挂载后会重新参与校验。

```vue
<wd-form-item v-if="showExtra" title="补充字段" prop="extra">
  <wd-input v-model="model.extra" />
</wd-form-item>
```

### 动态表单

字段 `prop` 支持点路径和数组下标，例如 `contacts.0.value`。动态增减表单项后，当前已挂载字段重新参与校验。

```vue
<wd-form-item
  v-for="(item, index) in model.contacts"
  :key="item.key"
  :prop="`contacts.${index}.value`"
>
  <wd-input v-model="item.value" />
</wd-form-item>
```

#### 校验触发时机

`validate-trigger` 可取 `change`、`blur`、`submit` 或它们的数组。`submit` 只响应显式 `validate()`。`wd-form-item` 的同名属性优先于表单配置，空数组表示不自动触发。

```vue
<wd-form :model="model" :schema="schema" validate-trigger="change" />
<wd-form-item prop="phone" validate-trigger="blur">
  <wd-input v-model="model.phone" />
</wd-form-item>
```

## 指定字段校验

`validate(prop)` 用于校验单个字段，`validate([propA, propB])` 用于校验多个字段。父子路径会参与匹配，但精确路径优先。

```ts
await formRef.value?.validate('phone')
await formRef.value?.validate(['contact', 'phone'])
```

### 复杂表单

各种输入控件可以直接作为 `wd-form-item` 的默认插槽内容。复杂表单可组合输入框、文本域、计数器和选择控件。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model | 表单数据对象 | `Record<string, any>` | 必填 |
| schema | 表单校验定义 | `FormSchema` | - |
| validate-trigger | 校验触发时机，可选 `change`、`blur`、`submit` 或其数组 | `FormValidateTrigger \| FormValidateTrigger[]` | `submit` |
| reset-on-change | 模型变化时是否清除提示 | `boolean` | `true` |
| error-type | 错误提示方式，可选 `toast`、`message`、`none` | `'toast' \| 'message' \| 'none'` | `message` |
| disabled | 是否禁用支持禁用态的表单控件 | `boolean` | `false` |
| border | 是否从第二个表单项开始展示分隔边框 | `boolean` | `false` |
| center | 表单项内容是否垂直居中 | `boolean` | `false` |
| size | 单元格大小，可选 `large` | `CellSize` | - |
| title-width | 左侧标题宽度；FormItem 未设置且 Form 也未传时回退 `98px` | `string \| number` | - |
| layout | 表单布局，可选 `horizontal`、`vertical`；FormItem 未设置时回退 `horizontal` | `CellLayout` | - |
| value-align | 右侧内容对齐，可选 `left`、`right`、`center`；FormItem 未设置时回退 `left` | `CellValueAlign` | - |
| asterisk-position | 必填星号位置，可选 `start`、`end`；FormItem 未设置时回退 `start` | `CellAsteriskPosition` | - |
| hide-asterisk | 是否隐藏必填星号 | `boolean` | `false` |
| ellipsis | 是否超出隐藏并显示省略号 | `boolean` | `false` |
| custom-class | 根节点样式类 | `string` | `''` |
| custom-style | 根节点样式 | `string` | `''` |

## Methods

| 方法名称 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| validate | 校验全部、单个或多个已注册字段 | `prop?: string \| string[]` | `Promise<{ valid, errors }>` |
| reset | 清除校验提示，不重置模型 | - | - |

### FormItem Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| prop | 表单模型字段名，支持点路径和数组下标 | `string` | - |
| title | 左侧标题 | `string` | - |
| value | 右侧展示值 | `string \| number` | - |
| placeholder | 值为空时显示的占位文字 | `string` | - |
| prefix-icon | 前置图标名称 | `string` | - |
| icon-size | 图标尺寸 | `string \| number` | - |
| label | 标题下方的描述信息 | `string` | - |
| clickable | 是否开启点击反馈 | `boolean` | `false` |
| is-link | 是否展示右箭头并开启点击反馈 | `boolean` | `false` |
| disabled | 是否禁用，未设置时继承 Form | `boolean` | 继承 Form |
| size | 单元格大小 | `CellSize` | 继承 Form |
| border | 是否展示边框；显式值优先，否则除首项外继承 Form | `boolean` | 继承 Form |
| title-width | 标题宽度；自身显式 `0` 会保留，自身未设置且 Form 未传或为假值时回退 `98px` | `string \| number` | 继承 Form |
| center | 是否垂直居中 | `boolean` | 继承 Form |
| required | 显式 `true` 直接显示必填标记；`false` 不会阻止 `schema.isRequired` | `boolean` | 根据 schema |
| validate-trigger | 校验触发时机 | `FormValidateTrigger \| FormValidateTrigger[]` | 继承 Form |
| layout | 表单项布局；继承 Form 后仍为假值时回退 `horizontal` | `CellLayout` | 继承 Form |
| value-align | 右侧内容对齐；继承 Form 后仍为假值时回退 `left` | `CellValueAlign` | 继承 Form |
| ellipsis | 是否省略 | `boolean` | 继承 Form |
| asterisk-position | 必填星号位置；继承 Form 后仍为假值时回退 `start` | `CellAsteriskPosition` | 继承 Form |
| hide-asterisk | 是否隐藏必填星号 | `boolean` | 继承 Form |
| custom-prefix-class | 前置图标样式类 | `string` | `''` |
| custom-label-class | label 插槽样式类 | `string` | `''` |
| custom-value-class | value 插槽样式类 | `string` | `''` |
| custom-title-class | title 插槽样式类 | `string` | `''` |
| custom-class | 根节点样式类 | `string` | `''` |
| custom-style | 根节点样式 | `string` | `''` |

### FormSchema 数据结构

| 键名 | 说明 | 类型 |
| --- | --- | --- |
| validate | 校验模型并返回问题数组 | `(model) => FormSchemaIssue[] \| Promise<FormSchemaIssue[]>` |
| isRequired | 按字段路径推导必填标记 | `(path: string) => boolean \| undefined` |

## FormItem Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| click | `clickable` 或 `is-link` 开启且表单项未禁用时触发 | - |

## Slots

| 组件 | 名称 | 说明 |
| --- | --- | --- |
| wd-form | default | 表单字段与操作内容 |
| wd-form-item | default | 表单项内容；未提供时展示 `value` 或 `placeholder` |
| wd-form-item | title | 自定义左侧标题 |
| wd-form-item | label | 标题下方的描述内容 |

## 平台说明

Web 使用只读 VNode 顺序，App 使用公开元素树，微信小程序使用注册顺序。顺序只用于错误展示和边框等当前表单项的呈现。公开 API 不依赖平台内部字段。

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | Form 根节点或 FormItem 根节点样式 |
| custom-prefix-class | FormItem 前置图标样式 |
| custom-label-class | FormItem label 插槽样式 |
| custom-value-class | FormItem value 插槽样式 |
| custom-title-class | FormItem title 插槽样式 |
