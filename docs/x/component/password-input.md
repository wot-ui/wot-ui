---
demoUrl: /x/demo/index.html#/pages/password-input/index
---

# PasswordInput 密码输入框

密码输入框负责展示逐个密码格、光标与提示信息，通常结合 `wd-keyboard` 完成输入。

## 组件类型

### 基础用法

把密码框的 `focused` 与键盘显隐状态绑定。点击密码框触发 `focus`，再打开键盘。

```vue
<wd-password-input
  v-model="value"
  :focused="keyboardVisible"
  @focus="keyboardVisible = true"
/>
<wd-keyboard v-model="value" v-model:visible="keyboardVisible" :maxlength="6" />
```

## 组件变体

### 自定义长度

`length` 同时决定格子数量，键盘的 `maxlength` 应设置为相同值。

```vue
<wd-password-input v-model="value" :length="4" :focused="visible" @focus="visible = true" />
<wd-keyboard v-model="value" v-model:visible="visible" :maxlength="4" />
```

## 组件样式

### 格子间距

`gutter` 为数字或带单位字符串。数字按 `px` 处理。该属性按真值判断，字符串 `'0'` 也会启用独立格子并取消连体边框。

```vue
<wd-password-input v-model="value" :gutter="10" />
```

## 内容形态

### 明文展示

```vue
<wd-password-input v-model="value" :mask="false" />
```

### 提示信息

`error-info` 存在时优先于 `info` 展示。

```vue
<wd-password-input v-model="value" info="请输入支付密码" :error-info="errorInfo" />
```

## 特殊用法

### 随机键盘

```vue
<wd-password-input v-model="value" @focus="visible = true" />
<wd-keyboard v-model="value" v-model:visible="visible" random-key-order />
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 当前密码值，组件只展示，不修改该值 | `string` | `''` |
| mask | 是否隐藏密码内容 | `boolean` | `true` |
| info | 普通提示信息 | `string` | `''` |
| error-info | 错误提示信息，优先于 `info` | `string` | `''` |
| gutter | 密码格之间的间距，数字按 `px` 处理；除数字 `0` 外的真值不绘制连体边框，字符串 `"0"` 也会移除边框 | `number \| string` | `0` |
| length | 密码格数量 | `number` | `6` |
| focused | 是否显示光标，已满位时不显示 | `boolean` | `true` |
| custom-class | 根节点样式类 | `string` | `''` |
| custom-style | 根节点样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| focus | 密码输入区域触发 `touchstart` 时透传原始事件 | `Event` |

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式 |
