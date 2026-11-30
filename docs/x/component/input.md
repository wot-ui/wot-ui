---
demoUrl: /x/demo/index.html#/pages/input/index
---

# Input 输入框

通过 `v-model` 绑定输入值，支持原生输入类型、禁用与只读、清空、密码显隐、字数统计、图标和插槽。用户输入和清空后，组件回写的 `modelValue` 为字符串。

## 组件类型

### 基本用法

```vue
<wd-input v-model="value" placeholder="请输入内容" @confirm="handleConfirm" />
```

### 数字类型

`type` 可取 `text`、`number`、`digit`、`idcard`、`safe-password`、`nickname`、`tel`。不同平台对原生输入类型的键盘实现存在差异。

```vue
<wd-input v-model="value" type="number" placeholder="请输入数字" />
```

## 组件状态

### 禁用

```vue
<wd-input v-model="value" disabled />
```

### 只读

只读状态使用原生禁用能力并叠加遮罩，输入内容不能编辑。

```vue
<wd-input v-model="value" readonly />
```

### 错误状态

```vue
<wd-input v-model="value" error placeholder="请输入正确内容" />
```

## 组件变体

### 清空按钮

`clear-trigger="always"` 时，有值即可显示清空按钮。

```vue
<wd-input v-model="value" clearable @clear="handleClear" />
```

### 聚焦时显示清空按钮

```vue
<wd-input v-model="value" clear-trigger="focus" clearable />
```

### 清空后不自动聚焦

```vue
<wd-input v-model="value" :focus-when-clear="false" clearable />
```

### 密码输入框

```vue
<wd-input v-model="value" show-password />
```

## 内容形态

### 前后图标

```vue
<wd-input
  v-model="value"
  prefix-icon="sound"
  suffix-icon="send"
  @clickprefixicon="handlePrefix"
  @clicksuffixicon="handleSuffix"
/>
```

### 后缀插槽

`suffix` 插槽的优先级高于 `suffix-icon`。

```vue
<wd-input v-model="value">
  <template #suffix>
    <view>自定义操作</view>
  </template>
</wd-input>
```

## 组件样式

### 字数限制

同时设置 `maxlength` 和 `show-word-limit` 后显示计数。初始化值的截断按 UTF-16 长度计算，显示计数按 Unicode 码点计算。

```vue
<wd-input v-model="value" :maxlength="20" show-word-limit />
```

### 右对齐

```vue
<wd-input v-model="value" align-right />
```

### 紧凑布局

在 `wd-form-item` 内使用时可设置 `compact` 移除背景和内边距。

```vue
<wd-input v-model="value" compact />
```

## 特殊用法

### 结合表单使用

```vue
<wd-form :model="formData" border>
  <wd-form-item title="手机号" prop="phone">
    <wd-input v-model="formData.phone" type="tel" compact />
  </wd-form-item>
</wd-form>
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| v-model | 输入框绑定值；输入后回写 `string` | `string \| number` | `''` |
| type | 输入类型，可选 `text`、`number`、`digit`、`idcard`、`safe-password`、`nickname`、`tel` | `InputType` | `text` |
| placeholder | 占位文本 | `string` | 当前 locale 的 `input.placeholder`（zh-CN 为 `请输入...`） |
| placeholder-style | 占位文本样式，原生通常支持颜色、字号和字重 | `string` | - |
| placeholder-class | 占位文本样式类 | `string` | `''` |
| maxlength | 最大输入长度，`-1` 表示不限制 | `number` | `-1` |
| disabled | 是否禁用 | `boolean` | `false` |
| readonly | 是否只读 | `boolean` | `false` |
| clearable | 是否允许显示清空按钮；禁用或只读时不显示 | `boolean` | `false` |
| clear-trigger | 清空按钮显示时机，可选 `focus`、`always` | `InputClearTrigger` | `always` |
| focus-when-clear | 清空后是否重新聚焦 | `boolean` | `true` |
| show-password | 是否显示密码显隐按钮 | `boolean` | `false` |
| prefix-icon | 前置图标名称 | `string` | - |
| suffix-icon | 后置图标名称 | `string` | - |
| show-word-limit | 是否显示字数统计，需要同时满足 `maxlength >= 0`；禁用或只读时不显示 | `boolean` | `false` |
| error | 是否显示错误状态 | `boolean` | `false` |
| align-right | 输入内容是否右对齐 | `boolean` | `false` |
| compact | 是否使用紧凑模式；未设置时位于 `wd-form-item` 内自动开启 | `boolean` | `undefined`（独立使用时为 `false`，位于 FormItem 内为 `true`） |
| focus | 是否获取焦点 | `boolean` | `false` |
| cursor-spacing | 光标与键盘的距离 | `number` | `0` |
| cursor | 聚焦时的光标位置 | `number` | `-1` |
| selection-start | 自动聚焦时的光标起始位置 | `number` | `-1` |
| selection-end | 自动聚焦时的光标结束位置 | `number` | `-1` |
| adjust-position | 键盘弹起时是否上推页面 | `boolean` | `true` |
| hold-keyboard | 聚焦时点击页面是否保持键盘 | `boolean` | `false` |
| confirm-type | 键盘完成按钮文字，可选 `done`、`go`、`next`、`search`、`send`；仅在 `type="text"` 时生效 | `InputConfirmType` | `done` |
| confirm-hold | 点击完成按钮后是否保持键盘 | `boolean` | `false` |
| always-embed | 是否强制输入框处于同层，仅微信小程序 iOS 生效 | `boolean` | `false` |
| ignore-composition-event | 是否忽略 Web 输入法合成事件 | `boolean` | `true` |
| custom-input-class | 原生输入框样式类 | `string` | `''` |
| custom-class | 根节点样式类 | `string` | `''` |
| custom-style | 根节点样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 输入或清空后绑定值变化；初始化发生截断时也会回写一次 | `string` |
| input | 用户输入时触发 | 原生输入 `detail` |
| focus | 获得焦点 | `{ value, height? }` |
| blur | 失去焦点 | `{ value }` |
| clear | 点击清空按钮 | - |
| confirm | 点击键盘完成按钮 | 原生完成事件 `detail` |
| keyboardheightchange | 键盘高度变化 | 原生事件 `detail` |
| clickprefixicon | 点击前置图标 | - |
| clicksuffixicon | 点击后置图标 | - |
| click | 点击根节点 | 事件对象 |

## Slots

| 名称 | 说明 |
| --- | --- |
| prefix | 自定义前置内容 |
| suffix | 自定义后置内容 |

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式 |
| custom-input-class | 原生输入框样式 |
| placeholder-class | 占位文本样式 |
