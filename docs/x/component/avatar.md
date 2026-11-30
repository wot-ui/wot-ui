---
demoUrl: /x/demo/index.html#/pages/avatar/index
---

# Avatar 头像

用来代表用户或事物，支持图片、文本、图标或自定义内容展示。

## 组件类型

### 基础用法

头像支持图片、文本和图标三种内容。默认插槽优先于图片、文本和图标。

```ts
const avatarURL = '/static/demo/avatar.png'
```

```html
<wd-avatar :src="avatarURL" />
<wd-avatar text="U" />
<wd-avatar icon="user" />
```

### 头像组

使用 `wd-avatar-group` 组合多个头像。

```html
<wd-avatar-group>
  <wd-avatar :src="avatarURL" />
  <wd-avatar icon="star-fill" />
  <wd-avatar text="A" bg-color="#1c64fd" />
  <wd-avatar text="B" bg-color="#22b8cf" />
</wd-avatar-group>
```

## 组件状态

### 可点击

头像点击时触发 `click` 事件，事件不携带参数。

```html
<wd-avatar size="large" :src="avatarURL" @click="handleClick" />
<wd-avatar size="large" text="点我" bg-color="#1c64fd" @click="handleClick" />
```

```ts
import { useToast } from '@/uni_modules/wot-ui-x/components/wd-toast'

const toast = useToast()

function handleClick() {
  toast.show('点击头像')
}
```

### 图片加载失败

图片加载失败时触发 `error` 事件，可用于替换头像或显示备用内容。

```html
<wd-avatar :src="avatarURL" @error="handleError" />
```

## 组件样式

### 头像形状

设置 `shape` 为 `round` 或 `square`。头像未显式设置时继承头像组，根级默认为 `round`。

```html
<wd-avatar :src="avatarURL" shape="round" />
<wd-avatar :src="avatarURL" shape="square" />
```

### 头像尺寸

支持预设尺寸 `large`、`medium`、`normal`、`small`，也可传入数字或带单位的字符串。数字按 `px` 处理；数字 `0` 会沿用旧版真值回退逻辑，改用头像组尺寸，根级则回退到 `normal`。

```html
<wd-avatar :src="avatarURL" size="large" />
<wd-avatar :src="avatarURL" size="normal" />
<wd-avatar :src="avatarURL" :size="60" />
<wd-avatar :src="avatarURL" size="40px" />
<wd-avatar :src="avatarURL" size="100rpx" />
```

### 自定义颜色

通过 `bg-color` 设置背景色，通过 `color` 设置文字和内置图标颜色。只设置背景色而未设置文字颜色时，文字颜色回退为白色。

```html
<wd-avatar bg-color="#dc143c" color="#ffffff" text="W" />
<wd-avatar bg-color="#228b22" color="#ffffff" text="O" />
<wd-avatar bg-color="#eeeeee" color="#7b8198" icon="user" />
```

## 特殊样式

### 带徽记的头像

将头像放入 `wd-badge`，可展示数字徽标或点状徽标。

```html
<wd-badge :value="10" type="primary">
  <wd-avatar :src="avatarURL" shape="square" />
</wd-badge>
<wd-badge :value="20" type="danger">
  <wd-avatar :src="avatarURL" shape="square" />
</wd-badge>
<wd-badge is-dot>
  <wd-avatar text="A" shape="square" bg-color="#1c64fd" />
</wd-badge>
```

## 内容形态

### 自定义内容

默认插槽可放置任意头像内容。

```html
<wd-avatar>
  <view class="avatar-content">
    <text class="avatar-content__text">VIP</text>
  </view>
</wd-avatar>
<wd-avatar>
  <wd-icon name="star-fill" size="24px" color="#f57f00" />
</wd-avatar>
```

## 布局能力

### 限制头像组数量

设置 `max-count` 后只展示前 N 个成员，其余成员折叠为一个头像。`collapse-avatar` 可替换默认的 `+N` 文案。

```html
<wd-avatar-group :max-count="3">
  <wd-avatar :src="avatarURL" />
  <wd-avatar icon="star-fill" />
  <wd-avatar text="A" bg-color="#1c64fd" />
  <wd-avatar text="B" bg-color="#228b22" />
  <wd-avatar text="C" bg-color="#dc143c" />
</wd-avatar-group>

<wd-avatar-group :max-count="2" collapse-avatar="更多">
  <wd-avatar :src="avatarURL" />
  <wd-avatar icon="star-fill" />
  <wd-avatar text="A" bg-color="#1c64fd" />
</wd-avatar-group>
```

### 头像组叠层方向

通过 `cascading` 控制左侧或右侧头像位于上层。

```html
<wd-avatar-group cascading="left-up" :max-count="4">
  <wd-avatar :src="avatarURL" />
  <wd-avatar icon="star-fill" />
  <wd-avatar text="A" bg-color="#1c64fd" />
  <wd-avatar text="B" bg-color="#228b22" />
</wd-avatar-group>

<wd-avatar-group cascading="right-up" :max-count="4">
  <wd-avatar :src="avatarURL" />
  <wd-avatar icon="star-fill" />
  <wd-avatar text="A" bg-color="#1c64fd" />
  <wd-avatar text="B" bg-color="#228b22" />
</wd-avatar-group>
```

### 垂直堆叠

设置 `vertical` 后头像组沿垂直方向排列。

```html
<wd-avatar-group vertical :max-count="4">
  <wd-avatar :src="avatarURL" />
  <wd-avatar icon="star-fill" />
  <wd-avatar text="A" bg-color="#1c64fd" />
  <wd-avatar text="B" bg-color="#228b22" />
</wd-avatar-group>
```

## Avatar Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| src | 图片地址 | `string` | `''` |
| text | 文本内容 | `string` | `''` |
| size | 头像尺寸，可选值为 `large`、`medium`、`normal`、`small`，也支持数值或带单位字符串 | `string \| number` | 继承 AvatarGroup，根级为 `normal` |
| shape | 头像形状，可选值为 `round`、`square` | `AvatarShape` | 继承 AvatarGroup，根级为 `round` |
| bg-color | 背景颜色 | `string` | `''` |
| color | 文字和内置图标颜色 | `string` | `''` |
| icon | 图标名称 | `string` | `''` |
| mode | 图片填充模式，可选值参考 Img 组件 | `ImageMode` | `aspectFill` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Avatar Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| click | 点击头像时触发 | - |
| error | 图片加载失败时触发 | `unknown` |

## Avatar Slots

| 名称 | 说明 |
| --- | --- |
| default | 自定义头像内容，优先于 `src`、`text` 和 `icon` |

## AvatarGroup Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| max-count | 最多显示的头像数量，超出部分折叠；未设置、`0` 或非法值表示不限制 | `number` | - |
| cascading | 层叠方向，可选值为 `left-up`、`right-up` | `AvatarGroupCascadingValue` | `left-up` |
| shape | 组内头像统一形状，子头像可显式覆盖 | `AvatarShape` | `round` |
| size | 组内头像统一尺寸，子头像可显式覆盖 | `string \| number` | `normal` |
| collapse-avatar | 折叠头像文案；未设置时显示 `+N` | `string` | `''` |
| vertical | 是否垂直排列并堆叠 | `boolean` | `false` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## AvatarGroup Slots

| 名称 | 说明 |
| --- | --- |
| default | 头像列表，放置 `wd-avatar` 组件 |

## AvatarGroup Methods

AvatarGroup 未暴露公开实例方法。
