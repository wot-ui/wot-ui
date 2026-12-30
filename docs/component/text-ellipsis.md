# TextEllipsis 文本省略

纯文本超出指定行数时在末尾省略，并提供展开/收起操作。

> [!NOTE]
> 首期只支持纯文本 `content` 和末尾省略。开头或中间省略、富文本内容、复杂或多行的 `#action` 插槽暂不支持。

## 组件类型

### 基本用法

通过 `content` 传入文本，默认最多展示 1 行。超出时在末尾显示省略符和“展开”操作；内容没有超出时不显示操作，原文保持不变。

```html
<wd-text-ellipsis :content="text" />
```

```ts
const text = ref('芦叶满汀洲，寒沙带浅流。二十年重过南楼。柳下系船犹未稳，能几日，又中秋。')
```

## 组件状态

### 受控展开

不传 `expanded` 时由组件内部维护展开状态。通过 `v-model:expanded` 传入布尔值后进入受控模式：点击操作只派发 `update:expanded` 和 `toggle`，实际展示以 `expanded` 为准。

```html
<wd-text-ellipsis v-model:expanded="expanded" :content="text" :rows="2" @toggle="handleToggle" />
```

```ts
import type { TextEllipsisToggleEvent } from '@/uni_modules/wot-ui'

const expanded = ref(false)

function handleToggle(event: TextEllipsisToggleEvent) {
  console.log(event.expanded)
}
```

### 动态内容与宽度

`content`、`rows`、操作文案和 `custom-style` 变化后会自动重新计算。H5 通过 `ResizeObserver` 感知容器宽度变化；小程序和 App 只监听窗口尺寸变化，容器原地变宽或变窄后需调用 `measure()`。

```html
<view :style="{ width: narrow ? '60%' : '100%' }">
  <wd-text-ellipsis ref="ellipsisRef" :content="text" :rows="2" />
</view>
<wd-button size="small" variant="plain" @click="switchWidth">切换宽度</wd-button>
```

```ts
import { nextTick, ref } from 'vue'
import type { TextEllipsisInstance } from '@/uni_modules/wot-ui'

const narrow = ref(false)
const ellipsisRef = ref<TextEllipsisInstance>()

async function switchWidth() {
  narrow.value = !narrow.value
  await nextTick()
  ellipsisRef.value?.measure()
}
```

## 组件变体

### 多行展示

通过 `rows` 设置收起时最多展示的行数。小于 1 或非数字时按 1 行处理，小数向下取整。

```html
<wd-text-ellipsis :content="text" :rows="3" />
```

### 自定义操作文案

通过 `expand-text` 和 `collapse-text` 设置操作文案，不传时使用国际化文案。

```html
<wd-text-ellipsis :content="text" :rows="2" expand-text="查看全文" collapse-text="收起全文" />
```

### 仅展开或仅省略

`collapse-text` 传入空字符串时，展开后不显示收起操作；`expand-text` 传入空字符串时只显示省略符，不提供展开操作。

```html
<wd-text-ellipsis :content="text" :rows="2" collapse-text="" />
<wd-text-ellipsis :content="text" :rows="2" expand-text="" />
```

## 组件样式

### 自定义样式

通过 `custom-style` 或下方 CSS 变量调整字号、行高和颜色，省略位置按实际排版重新计算。

```html
<wd-text-ellipsis :content="text" :rows="2" custom-style="font-size: 16px; line-height: 26px; color: #4d5260;" />
```

## 特殊样式

### 自定义操作插槽

`#action` 插槽替换展开/收起操作的内容，作用域参数为 `{ expanded }`。插槽内容和省略符排在同一行，只支持简短的纯文本。插槽只渲染一次，组件按它的实测宽度在候选文本中预留位置。

```html
<wd-text-ellipsis :content="text" :rows="2">
  <template #action="{ expanded }">{{ expanded ? '收起 ▴' : '展开 ▾' }}</template>
</wd-text-ellipsis>
```

### Emoji、长单词与换行

截断只发生在字素簇边界：ZWJ 组合、肤色、旗帜、按键符号等 emoji 和带变音符的字母不会被拆开。截断处末尾的空白会被去掉，省略符紧跟可见文字；原文中的换行会保留。

运行时缺少 `Intl.Segmenter` 时，组件改用内置的简化规则：印度系文字的辅音连写可能被拆开；如果运行时同时不支持正则的 Unicode 属性转义，只能识别常见的组合符，藏文、孟加拉文等文字的附加符号也可能与前一个字分开。

```html
<wd-text-ellipsis content="一家人👨‍👩‍👧‍👦在堆沙堡，路人纷纷点赞👍🏽，café、naïve 都会整体保留。" :rows="2" />
```

## 测量与平台说明

- 组件在同宽的隐藏节点中实测完整文本、`rows` 行参照文本和候选截断文本的高度，分批取候选、逐轮缩小范围，找出能放下的最长前缀。每轮的候选通过一次 `uni.createSelectorQuery` 批量读取。
- 内容、宽度快速变化或组件卸载后，未完成的测量结果会被丢弃，不会写回过期的截断。
- 容器窄到连省略符和操作都放不下 `rows` 行时，收起态只展示操作并按 `rows` 行截断，操作仍可点击展开；操作比容器还宽时，超出容器的部分被裁剪。
- 容器宽度为 0（例如位于未显示的标签页或弹出层中）时不猜测：保持按行数截断展示，不显示操作。H5 在容器获得宽度后自动计算；小程序和 App 在节点进入视口或窗口尺寸变化后计算，也可手动调用 `measure()`。
- 运行环境没有 `uni.createSelectorQuery` 时完整展示文本，不显示操作。服务端渲染首屏按行数截断展示，客户端挂载后再计算省略位置。
- 点击操作不会冒泡到外层节点。H5 中操作带有按钮语义，可用 Tab 聚焦，按 Enter 或空格切换，切换前后焦点保持在同一个操作上。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| content | 文本内容，仅支持纯文本 | `string` | `''` |
| rows | 收起时最多展示的行数；小于 1 或非数字时按 1 行处理，小数向下取整 | `number` | `1` |
| expand-text | 展开操作文案；不传时使用国际化文案，传入空字符串时不显示展开操作 | `string` | - |
| collapse-text | 收起操作文案；不传时使用国际化文案，传入空字符串时展开后不显示收起操作 | `string` | - |
| expanded / v-model:expanded | 是否展开；传入布尔值时为受控模式，不传时由组件内部维护 | `boolean` | - |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| toggle | 点击操作或调用 `toggle` 方法请求切换展开状态时触发，受控模式下同样触发 | `{ expanded: boolean }` |
| update:expanded | 请求切换展开状态时触发，用于 `v-model:expanded` | `boolean` |

## Slots

| 名称 | 说明 | 作用域参数 |
| --- | --- | --- |
| action | 自定义展开/收起操作内容，仅支持简短的纯文本 | `{ expanded: boolean }` |

## Methods

| 方法名称 | 说明 | 参数 |
| --- | --- | --- |
| toggle | 切换展开状态，不传参数时取反；状态没有变化时不触发事件 | `(expanded?: boolean)` |
| measure | 重新测量容器宽度并计算省略位置，返回的 Promise 在最新一次测量结束或组件卸载后 resolve；测量中途被新的测量取代时，会等新的测量结束 | - |

## CSS 变量

可通过 `wd-config-provider` 的 `theme-vars` 或页面 CSS 变量覆写以下变量。运行时修改字号或行高后，可调用 `measure()` 重新计算。

| 变量名 | 默认值 | 说明 |
| --- | --- | --- |
| `--wot-text-ellipsis-color` | `$text-main` | 文字颜色 |
| `--wot-text-ellipsis-font-size` | `$typography-body-size-main` | 文字字号 |
| `--wot-text-ellipsis-line-height` | `$typography-body-line-height-size-main` | 文字行高 |
| `--wot-text-ellipsis-action-color` | `$primary-6` | 展开/收起操作文字颜色 |
