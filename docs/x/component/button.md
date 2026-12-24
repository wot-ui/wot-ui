---
demoUrl: /x/demo/index.html#/pages/button/index
---

# Button 按钮

按钮用于触发操作，例如提交内容、打开页面或调用平台能力。

## 组件类型

### 类型

通过 `type` 设置按钮类型。

```html
<wd-button text="主要按钮" />
<wd-button type="success" text="成功按钮" />
<wd-button type="info" text="信息按钮" />
<wd-button type="warning" text="警告按钮" />
<wd-button type="danger" text="危险按钮" />
```

## 组件状态

### 禁用

设置 `disabled` 属性。禁用状态不会触发点击、表单动作或开放能力。

```html
<wd-button disabled text="禁用" />
```

### 加载

设置 `loading` 属性。加载状态不会触发点击、表单动作或开放能力。

```html
<wd-button loading text="加载中" />
```

### 自定义加载指示器

通过 `loadingProps` 配置加载指示器。未传入该属性时使用原生加载指示器；传入后可使用 `wd-loading` 的配置项。

```html
<wd-button loading :loading-props="{ type: 'dots', size: 20 }" text="圆点加载" />
```

## 组件变体

### 镂空

设置 `variant="plain"`。

```html
<wd-button variant="plain" text="镂空" />
```

### 虚线

设置 `variant="dashed"`。

```html
<wd-button variant="dashed" text="虚线" />
```

### 柔和

设置 `variant="soft"`。

```html
<wd-button variant="soft" text="柔和" />
```

### 柔和描边

设置 `variant="subtle"`。

```html
<wd-button variant="subtle" text="柔和描边" />
```

### 文字

设置 `variant="text"`。

```html
<wd-button variant="text" text="文字" />
```

## 组件样式

### 尺寸

设置 `size`，可选值为 `mini`、`small`、`medium`、`large`。

```html
<wd-button size="mini" text="迷你按钮" />
<wd-button size="small" text="小型按钮" />
<wd-button size="medium" text="普通按钮" />
<wd-button size="large" text="大型按钮" />
```

### 细边框与圆角

`hairline` 在 `plain`、`dashed`、`subtle` 等带边框变体中把边框改为 0.5px，`round` 用于设置全圆角。

```html
<wd-button variant="plain" hairline text="细边框" />
<wd-button variant="plain" round text="圆角按钮" />
```

## 特殊样式

### 自定义样式

通过 `custom-style` 在按钮根节点追加样式。组件也提供 `custom-class` 外部样式类。

```html
<wd-button custom-style="box-shadow:0px 2px 5px rgba(0,0,0,0.18);" text="阴影按钮" />
```

## 内容形态

### 文本按钮

通过 `text` 设置按钮文案。

```html
<wd-button text="默认按钮" />
```

### 纯图标按钮

只设置 `icon` 时显示纯图标按钮。

```html
<wd-button icon="delete" />
```

### 图文按钮

同时设置 `icon` 与内容时显示图文按钮。

```html
<wd-button icon="download" text="下载" />
<wd-button icon="settings">设置</wd-button>
```

### 图标位置 ^($LOWEST_VERSION$)

设置 `icon-placement` 控制图标与加载指示器的位置，可选值为 `'start'`、`'end'`，默认为 `'start'`。

```html
<wd-button icon="arrow-left" text="上一步" />
<wd-button icon="arrow-right" icon-placement="end" text="下一步" />
<wd-button icon-placement="end" loading text="加载中" />
```

### 默认插槽

默认插槽优先于 `text` 显示按钮内容。

```html
<wd-button icon="settings">设置</wd-button>
```

### 动态插槽内容

在 iOS App Vapor 中，避免在运行时添加或移除默认插槽本身。需要动态切换内容时，保留默认插槽，并在插槽内对子节点使用条件渲染，同时为 `text` 提供回退文案。

```html
<wd-button text="动态插槽" @click="toggleSlotText">
  <text v-if="showSlotText">第一段文案</text>
  <text v-else>第二段文案</text>
</wd-button>
```

```ts
import { ref } from 'vue'

const showSlotText = ref(true)

function toggleSlotText() {
  showSlotText.value = !showSlotText.value
}
```

## 布局能力

### 块状按钮

设置 `block` 属性让按钮撑满父容器。

```html
<wd-button block round text="保存" />
```

## Attributes

| 参数                   | 说明                                                                   | 类型                    | 默认值                          |
| ---------------------- | ---------------------------------------------------------------------- | ----------------------- | ------------------------------- |
| type                   | 按钮类型，可选值为 `primary`、`success`、`info`、`warning`、`danger`   | `ButtonType`            | 继承 Provider，根级为 `primary` |
| variant                | 按钮变体，可选值为 `base`、`plain`、`dashed`、`soft`、`subtle`、`text` | `ButtonVariant`         | 继承 Provider，根级为 `base`    |
| size                   | 按钮尺寸，可选值为 `mini`、`small`、`medium`、`large`                  | `ButtonSize`            | 继承 Provider，根级为 `medium`  |
| round                  | 是否使用全圆角                                                         | `boolean`               | 继承 Provider，根级为 `false`   |
| disabled               | 是否禁用                                                               | `boolean`               | `false`                         |
| loading                | 是否显示加载状态并阻止点击                                             | `boolean`               | `false`                         |
| loading-color          | 加载指示器颜色                                                         | `string`                | 按钮文字色                      |
| loading-props          | 自定义加载指示器配置                                                   | `Partial<LoadingProps>` | -                               |
| block                  | 是否撑满父容器                                                         | `boolean`               | `false`                         |
| hairline               | 带边框变体是否使用 0.5px 边框                                          | `boolean`               | `false`                         |
| text                   | 按钮文本，默认插槽优先                                                 | `string`                | `''`                            |
| icon                   | 图标名称或图片路径                                                     | `string`                | `''`                            |
| icon-placement ^($LOWEST_VERSION$) | 设置按钮图标组件的位置，可选值为 `start`、`end`                        | `ButtonIconPlacement`   | `'start'`                       |
| open-type              | 原生开放能力，详见下方 `ButtonOpenType`                                | `ButtonOpenType`        | -                               |
| form-type              | 原生表单提交或重置动作                                                 | `ButtonFormType`        | -                               |
| lang                   | 微信用户信息语言，可选值为 `zh_CN`、`zh_TW`、`en`                      | `ButtonLang`            | -                               |
| session-from           | 微信客服会话来源                                                       | `string`                | -                               |
| send-message-title     | 微信客服消息卡片标题                                                   | `string`                | -                               |
| send-message-path      | 微信客服消息卡片路径                                                   | `string`                | -                               |
| send-message-img       | 微信客服消息卡片图片                                                   | `string`                | -                               |
| app-parameter          | 微信打开 App 时传递的参数                                              | `string`                | -                               |
| show-message-card      | 是否显示微信客服消息卡片                                               | `boolean`               | `false`                         |
| hover-stop-propagation | 是否阻止按钮祖先节点出现点击态，不阻止事件冒泡                         | `boolean`               | `false`                         |
| hover-start-time       | 按下后出现点击态的延迟，单位为毫秒                                     | `number`                | `20`                            |
| hover-stay-time        | 松开后保留点击态的时间，单位为毫秒                                     | `number`                | `70`                            |
| button-id              | 原生按钮节点标识                                                       | `string`                | `''`                            |
| custom-class           | 根节点外部样式类                                                       | `string`                | `''`                            |
| custom-style           | 根节点自定义样式                                                       | `string`                | `''`                            |

### ButtonOpenType 开放能力

微信小程序绑定下列全部开放能力。App Vapor 仅绑定 `agreePrivacyAuthorization`。Web 不绑定 `open-type`。

| 属性                      | 说明             | 平台                  |
| ------------------------- | ---------------- | --------------------- |
| feedback                  | 打开意见反馈页   | 微信小程序            |
| share                     | 触发用户转发     | 微信小程序            |
| getUserInfo               | 获取用户信息     | 微信小程序            |
| contact                   | 打开客服会话     | 微信小程序            |
| getPhoneNumber            | 获取手机号       | 微信小程序            |
| getRealtimePhoneNumber    | 实时获取手机号   | 微信小程序            |
| launchApp                 | 打开 App         | 微信小程序            |
| openSetting               | 打开授权设置页   | 微信小程序            |
| chooseAvatar              | 获取用户头像     | 微信小程序            |
| agreePrivacyAuthorization | 用户同意隐私协议 | 微信小程序、App Vapor |

`form-type` 交由目标端的原生 `button` 执行，不会自动调用 WdForm 校验。

## Events

| 事件名称                  | 说明                                   | 参数    | 平台                  |
| ------------------------- | -------------------------------------- | ------- | --------------------- |
| click                     | 点击按钮时触发；禁用和加载状态不会触发 | `event` | 全部                  |
| getuserinfo               | 获取用户信息回调                       | `event` | 微信小程序            |
| contact                   | 客服消息回调                           | `event` | 微信小程序            |
| getphonenumber            | 获取手机号回调                         | `event` | 微信小程序            |
| getrealtimephonenumber    | 实时获取手机号回调                     | `event` | 微信小程序            |
| error                     | 开放能力错误回调                       | `event` | 微信小程序            |
| launchapp                 | 打开 App 成功回调                      | `event` | 微信小程序            |
| opensetting               | 打开授权设置页回调                     | `event` | 微信小程序            |
| chooseavatar              | 获取用户头像回调                       | `event` | 微信小程序            |
| agreeprivacyauthorization | 用户同意隐私协议回调                   | `event` | 微信小程序、App Vapor |

## Slots

| 名称    | 说明                    |
| ------- | ----------------------- |
| default | 按钮内容，优先于 `text` |
