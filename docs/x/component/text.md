---
demoUrl: /x/demo/index.html#/pages/text/index
---

# Text 文本

Text 用于展示文本信息，支持主题色、日期、手机号、姓名和金额格式化，以及行数限制和前后插槽。

## 组件类型

### 基本用法

通过 `text` 传入文本内容。数字 `0` 会正常显示。

```html
<wd-text :text="text" />
```

```ts
const text = ref('芦叶满汀洲，寒沙带浅流。')
```

### 设置主题

通过 `type` 设置文字颜色，可选值为 `default`、`primary`、`success`、`warning`、`error`。

```html
<wd-text type="primary" text="主色" />
<wd-text type="error" text="错误" />
<wd-text type="success" text="成功" />
<wd-text type="warning" text="警告" />
<wd-text text="默认" />
```

### 格式化模式

通过 `mode` 格式化文本，可选值为 `text`、`date`、`phone`、`name`、`price`。

```html
<wd-text text="18888888888" mode="phone" />
<wd-text text="王三" mode="name" />
<wd-text text="1719976636911" mode="date" />
```

### 金额

`mode="price"` 会保留两位小数并添加千分位。

```html
<wd-text text="16354.156" mode="price" type="success" decoration="line-through" prefix="￥" />
```

## 组件样式

### 自定义字体颜色

通过 `color` 覆盖主题色，须传入具体颜色值。

```html
<wd-text :text="text" color="#36b8c2" />
```

### 粗体与字号

设置 `bold` 开启粗体，通过 `size` 设置字号。

```html
<wd-text :text="text" bold />
<wd-text :text="text" size="16px" />
```

### 水平对齐

通过 `align` 设置文本的水平对齐方式，前后缀与正文一起对齐。未设置时保留原有对齐方式。`custom-style` 中的 `text-align` 优先。

组件宽度大于文本宽度时才能看出对齐效果。在横向 Flex 布局中，可以像下面这样指定宽度。

```html
<wd-text text="左对齐" align="left" custom-style="width: 100%;" />
<wd-text text="居中对齐" align="center" custom-style="width: 100%;" />
<wd-text text="右对齐" align="right" custom-style="width: 100%;" />
```

### 限制行数

`lines` 仅支持整数 `1` 到 `5`，超出后显示省略号。

```html
<wd-text :text="text" :lines="2" />
```

### 行高与文字装饰

使用 `line-height` 设置行高，使用 `decoration` 设置装饰线。

```html
<wd-text :text="text" :lines="2" line-height="24px" />
<wd-text :text="text" type="warning" decoration="underline" />
```

## 特殊样式

### 脱敏

`format` 仅在 `mode="phone"` 或 `mode="name"` 时执行脱敏。`date` 和 `price` 会先完成日期或金额格式化并忽略 `format`，`text` 模式下开启 `format` 会抛出错误。

```html
<wd-text text="张长三" mode="name" :format="true" />
<wd-text text="18888888888" mode="phone" :format="true" />
```

### 前后内容

可以通过 `prefix`、`suffix` 属性添加前后文本，也可以使用同名插槽。

```html
<wd-text text="12345678901" mode="phone" format prefix="Prefix" suffix="Suffix" />

<wd-text text="12345678901" mode="phone" format>
  <template #prefix>
    <text>Prefix</text>
  </template>
  <template #suffix>
    <text>Suffix</text>
  </template>
</wd-text>
```

### 点击拨号

仅当 `mode="phone"` 且 `call` 为 `true` 时，点击会调用宿主提供的 `uni.makePhoneCall`。

```html
<wd-text text="18888888888" mode="phone" call />
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| type | 主题类型，可选值为 `default`、`primary`、`success`、`warning`、`error` | `TextType` | `default` |
| text | 文本内容 | `string \| number` | `''` |
| size | 字体大小，须为具体 CSS 值 | `string` | `''` |
| align | 水平对齐方式，可选值为 `left`、`center`、`right` | `TextAlign` | - |
| mode | 文本处理模式，可选值为 `text`、`date`、`phone`、`name`、`price` | `TextMode` | `text` |
| decoration | 文字装饰，可选值为 `none`、`underline`、`line-through`、`overline` | `TextDecoration` | `none` |
| call | `mode` 为 `phone` 时点击是否拨号 | `boolean` | `false` |
| bold | 是否使用粗体 | `boolean` | `false` |
| format | 是否脱敏；`phone`、`name` 生效，`date`、`price` 忽略，`text` 下开启会抛错 | `boolean` | `false` |
| color | 文本颜色，须为具体颜色值 | `string` | `''` |
| prefix | 前缀内容 | `string` | - |
| suffix | 后缀内容 | `string` | - |
| lines | 显示行数，仅整数 `1` 到 `5` 生效 | `number` | - |
| line-height | 文本行高，须为具体 CSS 值 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| click | 点击文本时触发 | `Event` |

## Slots

| 名称 | 说明 |
| --- | --- |
| prefix | 前缀内容 |
| suffix | 后缀内容 |

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |
