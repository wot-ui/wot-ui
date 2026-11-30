---
demoUrl: /x/demo/index.html#/pages/dialog/index
---

# Dialog 弹框

Dialog 通过函数式通道展示 Alert、Confirm 和 Prompt 弹框，支持标题、输入校验、异步确认、按钮配置、插槽与开放能力。

## 组件类型

### Alert 弹框

`alert()` 显示单个确认按钮。未处理的关闭可被拒绝，调用侧应处理 Promise。

```ts
import { useDialog } from '@/uni_modules/wot-ui-x'

const dialog = useDialog()

void dialog
  .alert({
    title: '提示',
    msg: '这是一条消息提示'
  })
  .catch(() => {})
```

### Confirm 弹框

`confirm()` 显示确认和取消按钮。用户确认后 Promise 解析为 `{ action: 'confirm' }`，取消、关闭或程序关闭时 Promise 拒绝。

```ts
dialog
  .confirm({
    title: '确认操作',
    msg: '确认继续执行吗？'
  })
  .then(() => {
    uni.showToast({ title: '已确认', icon: 'none' })
  })
  .catch(() => {
    uni.showToast({ title: '已取消', icon: 'none' })
  })
```

### Prompt 弹框

`prompt()` 会显示输入框。`inputValue` 优先作为初值，`textareaProps` 存在时改用多行文本输入。

```ts
dialog
  .prompt({
    title: '请输入内容',
    msg: '输入内容会随确认结果返回',
    inputValue: '',
    inputProps: {
      placeholder: '请输入'
    }
  })
  .then((result) => {
    console.log(result.value)
  })
  .catch(() => {})
```

## 组件状态

### 确认前校验

`beforeConfirm` 可返回布尔值或 Promise。返回 `false` 时弹框保持打开，适合远程校验或二次确认。

```ts
dialog.confirm({
  title: '提交',
  msg: '异步检查通过后才会关闭',
  beforeConfirm: async () => {
    return await checkForm()
  }
})
```

### 输入校验

Prompt 支持正则和函数校验。`inputValidate` 返回布尔值或字符串。`true` 和非空字符串通过校验，`false` 和空字符串阻止提交。通过 `inputError` 设置校验失败时显示的提示。

```ts
dialog.prompt({
  title: '校验输入',
  msg: '请输入 3 至 8 位字符',
  inputPattern: /^.{3,8}$/,
  inputError: '请输入 3 至 8 位字符'
})
```

## 组件变体

### 风格与布局

`theme` 支持 `button` 和 `text`。`actionLayout` 支持 `horizontal` 和 `vertical`。

```ts
dialog.confirm({
  title: '文本按钮',
  msg: '适合内容较短、操作明确的确认场景',
  theme: 'text',
  actionLayout: 'vertical'
})
```

### 自定义操作按钮

`actions` 非空时优先使用自定义按钮，默认确认和取消按钮配置会被忽略。点击自定义按钮会立即以 `action: 'confirm'` 结算，跳过输入校验和 `beforeConfirm`，也不会等待 `click` 返回的 Promise。需要在校验通过后再确认时，使用默认确认按钮。

```ts
dialog.show({
  title: '选择后续操作',
  msg: '请选择处理方式',
  actions: [
    {
      text: '稍后处理',
      click: () => handleLater()
    },
    {
      text: '立即处理',
      type: 'primary',
      click: () => handleNow()
    }
  ]
})
```

## 组件样式

### 图标与头图

`icon` 支持 `success`、`info`、`warning`、`danger` 或任意图标名。`iconProps` 和 `headerImage` 可直接调整视觉；`iconColor` 会在 `alert()`、`confirm()`、`prompt()` 等快捷方法中合并到 `iconProps.color`，`show()` 中应直接传入 `iconProps.color`。

```ts
dialog.alert({
  title: '操作成功',
  msg: '内容已保存',
  icon: 'success'
})
```

### 关闭与遮罩

```ts
dialog.alert({
  title: '可关闭提示',
  msg: '可以点击关闭按钮',
  showClose: true,
  closeOnClickModal: true
})
```

## 特殊样式

### 插槽

每个 `wd-dialog` 通过 `selector` 绑定独立通道。默认插槽可替换内容区，`actions` 插槽可完全替换操作区。

```html
<wd-dialog selector="dialog-content-slot" root-portal>
  <view class="custom-content">
    <wd-rate v-model="rating" />
  </view>
</wd-dialog>

<wd-dialog selector="dialog-actions-slot" root-portal>
  <template #actions="{ close }">
    <wd-button block type="primary" text="稍后处理" @click="close" />
  </template>
</wd-dialog>
```

```ts
const contentDialog = useDialog('dialog-content-slot')
const actionsDialog = useDialog('dialog-actions-slot')
```

### 页面级外移

`root-portal` 默认是 `false`，常规弹框留在当前组件树中渲染。需要外移到页面根节点时，按 [RootPortal](./root-portal) 配置页面根节点，再在对应 `wd-dialog` 上设置 `root-portal`。`useDialog` 的函数式参数使用字符串选择器，对象形式选择器仅保留类型兼容。

### OpenType

按钮开放能力依赖目标平台。微信小程序可接入手机号、用户信息、客服、设置页等能力；App 当前接入 `agreePrivacyAuthorization`；Web 不支持。开放能力结果必须由真实授权回调决定，不应在业务侧伪造成功状态。

## Methods

### useDialog

| 方法名    | 说明                                       | 参数                               | 返回值                  |
| --------- | ------------------------------------------ | ---------------------------------- | ----------------------- |
| useDialog | 创建或获取同一作用域内指定选择器的弹框通道 | `selector?: string`                | `Dialog`                |
| show      | 按 `options.type` 打开弹框                 | `options: DialogOptions \| string` | `Promise<DialogResult>` |
| alert     | 打开 Alert 弹框                            | `options: DialogOptions \| string` | `Promise<DialogResult>` |
| confirm   | 打开 Confirm 弹框                          | `options: DialogOptions \| string` | `Promise<DialogResult>` |
| prompt    | 打开 Prompt 弹框                           | `options: DialogOptions \| string` | `Promise<DialogResult>` |
| close     | 关闭当前未完成请求                         | -                                  | `void`                  |

`DialogResult` 包含 `action` 和可选 `value`。`action` 可选值为 `confirm`、`cancel`、`modal`、`close`。

## Options

| 参数                 | 说明                                            | 类型                                             | 默认值       |
| -------------------- | ----------------------------------------------- | ------------------------------------------------ | ------------ |
| show                 | 是否显示弹框；实际显隐由函数式通道控制          | `boolean`                                        | `false`      |
| title                | 标题                                            | `string`                                         | `''`         |
| msg                  | 消息内容                                        | `string`                                         | `''`         |
| type                 | 弹框类型，可选 `alert`、`confirm`、`prompt`     | `DialogType`                                     | `alert`      |
| theme                | 按钮风格，可选 `button`、`text`                 | `DialogTheme`                                    | `button`     |
| zIndex               | 弹层层级                                        | `number`                                         | `99`         |
| lazyRender           | 是否首次打开后再创建内容                        | `boolean`                                        | `true`       |
| headerImage          | 顶部通栏图片地址                                | `string`                                         | -            |
| icon                 | 内置状态图标或任意图标名                        | `string`                                         | -            |
| iconColor            | 自定义图标颜色；仅快捷方法会合并到 `iconProps.color`，`show()` 请使用 `iconProps.color` | `string`                                         | -            |
| iconProps            | 透传 Icon 组件属性                              | `Partial<IconProps>`                             | -            |
| inputValue           | Prompt 输入初值                                 | `string \| number`                               | -            |
| inputProps           | Prompt 内嵌 Input 属性                          | `Partial<InputProps>`                            | `{ type: 'text', modelValue: '' }` |
| textareaProps        | Prompt 内嵌 Textarea 属性，存在即选择多行输入   | `Partial<TextareaProps>`                         | -            |
| inputPattern         | Prompt 正则校验                                 | `RegExp`                                         | -            |
| inputValidate        | Prompt 函数校验，返回真值时通过                 | `(value: string \| number) => boolean \| string` | -            |
| inputError           | 校验失败提示                                    | `string`                                         | `''`         |
| showErr              | 是否显示错误信息                                | `boolean`                                        | `false`      |
| actionLayout         | 操作按钮排列方式，可选 `horizontal`、`vertical` | `DialogActionLayout`                             | `horizontal` |
| showCancelButton     | 是否显示取消按钮；仅 `alert()`、`confirm()`、`prompt()` 等快捷方法消费 | `boolean`                                        | -            |
| confirmButtonText    | 确认按钮快捷文案；仅快捷方法消费                 | `string`                                         | -            |
| cancelButtonText     | 取消按钮快捷文案；仅快捷方法消费                 | `string`                                         | -            |
| confirmButtonProps   | 确认按钮配置                                    | `DialogBoxButtonOption`                          | `{}`         |
| cancelButtonProps    | 取消按钮配置                                    | `DialogBoxButtonOption`                          | -            |
| actions              | 自定义操作按钮；非空时优先于确认和取消按钮      | `DialogAction[]`                                 | -            |
| closeOnClickModal    | 点击遮罩是否关闭                                | `boolean`                                        | `false`      |
| showClose            | 是否显示关闭按钮                                | `boolean`                                        | `false`      |
| beforeConfirm        | 默认确认按钮的确认前钩子，返回 `false` 阻止关闭 | `DialogBeforeConfirm`                            | -            |

### DialogAction

| 字段     | 说明                           | 类型                                                 |
| -------- | ------------------------------ | ---------------------------------------------------- |
| text     | 按钮文本                       | `string`                                             |
| click    | 点击回调                       | `() => void \| Promise<void>`                        |
| 其他字段 | 透传 Button 属性与开放能力回调 | `Partial<ButtonProps>`、`DialogButtonOpenTypeEvents` |

## Attributes

`wd-dialog` 声明以下属性以兼容经典 API。实际弹窗状态由 `useDialog` 写入的通道驱动，`selector` 与 `root-portal` 直接参与组件通道和渲染定位。

| 参数                 | 说明                           | 类型                             | 默认值       |
| -------------------- | ------------------------------ | -------------------------------- | ------------ |
| selector             | 同一页面内区分弹框通道的标识   | `string`                         | `''`         |
| root-portal          | 是否外移到当前页面 Portal 宿主 | `boolean`                        | `false`      |
| title                | 标题声明                       | `string`                         | `''`         |
| msg                  | 消息声明                       | `string`                         | `''`         |
| type                 | 弹框类型声明                   | `DialogType`                     | `alert`      |
| theme                | 按钮风格声明                   | `DialogTheme`                    | `button`     |
| z-index              | 层级声明                       | `number`                         | `99`         |
| lazy-render          | 内容懒渲染声明                 | `boolean`                        | `true`       |
| header-image         | 顶部图片声明                   | `string`                         | -            |
| icon                 | 图标声明                       | `string`                         | -            |
| icon-color           | 图标颜色声明                   | `string`                         | -            |
| icon-props           | 图标属性声明                   | `Partial<IconProps>`             | -            |
| input-props          | 输入属性声明                   | `Partial<InputProps>`            | -            |
| textarea-props       | 文本域属性声明                 | `Partial<TextareaProps>`         | -            |
| input-pattern        | 输入正则声明                   | `RegExp`                         | -            |
| input-validate       | 输入函数校验声明               | `DialogOptions['inputValidate']` | -            |
| input-error          | 输入错误声明                   | `string`                         | -            |
| show-err             | 错误信息显隐声明               | `boolean`                        | `false`      |
| action-layout        | 操作布局声明                   | `DialogActionLayout`             | `horizontal` |
| confirm-button-props | 确认按钮声明                   | `DialogBoxButtonOption`          | -            |
| cancel-button-props  | 取消按钮声明                   | `DialogBoxButtonOption`          | -            |
| show-cancel-button   | 取消按钮显隐声明               | `boolean`                        | -            |
| confirm-button-text  | 确认按钮文案声明               | `string`                         | -            |
| cancel-button-text   | 取消按钮文案声明               | `string`                         | -            |
| actions              | 自定义按钮声明                 | `DialogAction[]`                 | -            |
| close-on-click-modal | 遮罩关闭声明                   | `boolean`                        | `false`      |
| show-close           | 关闭按钮声明                   | `boolean`                        | `false`      |
| before-confirm       | 确认前钩子声明                 | `DialogBeforeConfirm`            | -            |
| custom-class         | 根节点外部样式类               | `string`                         | `''`         |
| custom-style         | 根节点自定义样式               | `string`                         | `''`         |

## Events

`wd-dialog` 不声明组件事件。交互结果通过 `useDialog()` 返回的 Promise 结算。

`wd-dialog` 组件实例不暴露方法；`show`、`alert`、`confirm`、`prompt` 和 `close` 属于 `useDialog()` 返回的通道方法。

## Slots

| 名称    | 说明             | 作用域参数                                       |
| ------- | ---------------- | ------------------------------------------------ |
| header  | 替换整个头部     | -                                                |
| image   | 替换顶部图片     | -                                                |
| title   | 替换标题内容     | `{ icon, title, iconProps }`                     |
| default | 替换弹框主体内容 | `{ msg, type, inputValue, showErr, inputError }` |
| actions | 替换操作区       | `{ confirm, cancel, close }`                     |
