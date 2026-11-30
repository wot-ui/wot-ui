---
demoUrl: /x/demo/index.html#/pages/textarea/index
---

# Textarea 文本域

用于输入多行文本，支持清空、字数统计、高度自适应、前置图标和表单联动。

## 组件类型

### 基本用法

```vue
<wd-textarea v-model="value" placeholder="请填写评价" />
```

## 组件状态

### 只读

只读状态通过原生禁用能力与同层遮罩实现，内容不能被编辑。

```vue
<wd-textarea v-model="value" readonly />
```

### 禁用

```vue
<wd-textarea v-model="value" disabled />
```

### 错误状态

```vue
<wd-textarea v-model="value" error />
```

## 组件变体

### 清空按钮与字数限制

同时设置 `show-word-limit` 与合法的非负 `maxlength` 时，初始化值会按 UTF-16 长度预算截断，显示计数按 Unicode 码点统计。计数读取父级绑定的格式化值，禁用或只读时计数不显示。

```vue
<wd-textarea v-model="value" clearable show-word-limit :maxlength="120" />
```

### 聚焦时显示清空按钮

```vue
<wd-textarea v-model="value" clear-trigger="focus" clearable />
```

### 清空后不自动聚焦

```vue
<wd-textarea v-model="value" :focus-when-clear="false" clearable />
```

### 高度自适应

开启 `auto-height` 后，原生文本域高度随内容变化，固定高度样式不再生效。

```vue
<wd-textarea v-model="value" auto-height />
```

## 组件样式

### 紧凑布局

```vue
<wd-textarea v-model="value" compact />
```

### 前置图标

```vue
<wd-textarea v-model="value" prefix-icon="edit" />
```

## 特殊样式

### 结合表单使用

```vue
<wd-form :model="formData" border>
  <wd-form-item title="备注" prop="remark">
    <wd-textarea v-model="formData.remark" compact auto-height />
  </wd-form-item>
</wd-form>
```

## 平台说明

`fixed`、`show-confirm-bar`、`disable-default-padding` 仅有微信小程序原生声明。`inputmode` 当前只在 Web 声明。`cursor-spacing` 与 `hold-keyboard` 未在 Web、HarmonyOS Vapor 声明，`adjust-position` 未在 Web 声明，页面应把这些属性视为渐进增强能力。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| v-model | 文本域绑定值；输入或清空后回写 `string` | `string \| number` | `''` |
| placeholder | 占位文本 | `string` | 当前 locale 的 `textarea.placeholder`（zh-CN 为 `请输入...`） |
| placeholder-style | 占位文本样式 | `string` | - |
| placeholder-class | 占位文本样式类 | `string` | `''` |
| disabled | 是否禁用 | `boolean` | `false` |
| readonly | 是否只读 | `boolean` | `false` |
| maxlength | 最大输入长度，负数表示不限制；初始化截断还需要开启 `show-word-limit` | `number` | `-1` |
| auto-focus | 首次渲染时是否自动聚焦 | `boolean` | `false` |
| focus | 是否获取焦点 | `boolean` | `false` |
| auto-height | 是否随内容自动增高 | `boolean` | `false` |
| fixed | 是否用于 `position: fixed` 区域，仅微信小程序声明支持 | `boolean` | `false` |
| cursor-spacing | 光标与键盘距离 | `number` | `0` |
| cursor | 聚焦时的光标位置 | `number` | `-1` |
| confirm-type | 键盘完成按钮文字，可选 `send`、`search`、`next`、`go`、`done` | `TextareaConfirmType` | - |
| confirm-hold | 点击完成按钮后是否保持键盘 | `boolean` | `false` |
| show-confirm-bar | 是否显示键盘上方完成栏，仅微信小程序声明支持 | `boolean` | `true` |
| selection-start | 自动聚焦时的光标起始位置 | `number` | `-1` |
| selection-end | 自动聚焦时的光标结束位置 | `number` | `-1` |
| adjust-position | 键盘弹起时是否上推页面 | `boolean` | `true` |
| disable-default-padding | 是否移除 iOS 默认内边距，仅微信小程序声明支持 | `boolean` | `false` |
| hold-keyboard | 聚焦时点击页面是否保持键盘 | `boolean` | `false` |
| inputmode | 输入模式提示，当前仅 Web 声明支持 | `TextareaInputMode` | `text` |
| clearable | 是否显示清空按钮 | `boolean` | `false` |
| prefix-icon | 前置图标名称 | `string` | - |
| show-word-limit | 是否显示字数统计，需要同时设置 `maxlength`；禁用或只读时隐藏 | `boolean` | `false` |
| error | 是否显示错误状态 | `boolean` | `false` |
| clear-trigger | 清空按钮显示时机，可选 `focus`、`always` | `TextareaClearTrigger` | `always` |
| focus-when-clear | 清空后是否重新聚焦 | `boolean` | `true` |
| compact | 是否使用紧凑模式；未设置时位于 `wd-form-item` 内自动开启 | `boolean` | - |
| custom-textarea-container-class | 文本域容器样式类 | `string` | `''` |
| custom-textarea-class | 原生文本域样式类 | `string` | `''` |
| custom-class | 根节点样式类 | `string` | `''` |
| custom-style | 根节点样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 输入或清空后绑定值变化；每次初始挂载无条件回写一次 | `string` |
| input | 输入时触发 | 原生输入 `detail` |
| focus | 获得焦点 | 原生焦点 `detail` |
| blur | 失去焦点 | `{ value, cursor }` |
| clear | 点击清空按钮 | - |
| confirm | 点击完成按钮 | 原生完成事件 `detail` |
| linechange | 行数变化 | 原生事件 `detail` |
| keyboardheightchange | 键盘高度变化 | 原生事件 `detail` |

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式 |
| custom-textarea-container-class | 文本域容器样式 |
| custom-textarea-class | 原生文本域样式 |
| placeholder-class | 占位文本样式 |
