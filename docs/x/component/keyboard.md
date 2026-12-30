---
demoUrl: /x/demo/index.html#/pages/keyboard/index
---

# Keyboard 虚拟键盘

虚拟数字键盘支持默认、自定义和车牌号三种模式，可用于金额、验证码、身份证号等输入场景。

## 基本用法

点击可输入按键时依次触发 `input` 与 `update:modelValue`。点击关闭按钮或外部遮罩时依次触发 `close` 与 `update:visible(false)`。

```vue
<wd-keyboard v-model="value" v-model:visible="visible" title="输入金额" close-text="完成" />
```

## 组件类型

### 带右侧栏的键盘

`custom` 模式在右侧提供删除键和关闭键，并支持 `extra-key`。

```vue
<wd-keyboard v-model="value" v-model:visible="visible" mode="custom" extra-key="." close-text="完成" />
```

### 身份证键盘

```vue
<wd-keyboard v-model="value" v-model:visible="visible" extra-key="X" />
```

### 车牌号键盘

```vue
<wd-keyboard v-model="value" v-model:visible="visible" mode="car" auto-switch-lang />
```

## 组件变体

### 车牌号键盘语言控制

非受控时使用 `auto-switch-lang` 自动切换。需要主动控制时使用 `v-model:car-lang`，语言变化会触发 `update:carLang`。

```vue
<wd-keyboard
  v-model="value"
  v-model:visible="visible"
  v-model:car-lang="lang"
  mode="car"
/>
```

### 带标题的键盘

```vue
<wd-keyboard v-model="value" v-model:visible="visible" title="请输入数字" close-text="完成" />
```

### 带取消按钮的键盘

设置 `cancel-text` 后，`default`、`custom` 和 `car` 模式都会在标题栏左侧显示取消按钮。默认留空，不显示按钮。取消按钮沿用标题栏关闭按钮的主题样式，不受 `custom` 模式右侧完成键加载状态影响。

点击取消只请求收起键盘：先触发 `close`，再触发 `update:visible(false)`，不会清空或更新输入值。若由父组件控制 `visible`，是否收起仍由父组件决定。

```html
<wd-cell title="带取消按钮的键盘" :value="value" is-link @click="visible = true" />
<wd-keyboard v-model="value" v-model:visible="visible" title="输入金额" cancel-text="取消" close-text="完成" />
```

### 使用 slot 自定义标题

```vue
<wd-keyboard v-model="value" v-model:visible="visible" title="标题">
  <template #title>
    <text>自定义标题</text>
  </template>
</wd-keyboard>
```

### 多个额外按键

`custom` 模式支持最多两个额外按键。

```vue
<wd-keyboard v-model="value" mode="custom" :extra-key="['00', '.']" />
```

### 随机数字键盘

`random-key-order` 打乱 1 到 9 的顺序，`0` 与删除键保持固定。

```vue
<wd-keyboard v-model="value" random-key-order />
```

## 特殊用法

### 双向绑定

```vue
<wd-keyboard v-model="code" v-model:visible="visible" :maxlength="6" />
```

### 展示蒙层遮罩

`hide-on-click-outside` 决定是否渲染遮罩并允许点击外部关闭。`modal` 决定遮罩是否具有深色外观。

```vue
<wd-keyboard v-model="value" v-model:visible="visible" modal />
<wd-keyboard v-model="value" v-model:visible="visible" :modal="false" />
```

## 平台说明

`maxlength` 在追加按键前判断当前位置，因此属于软上限。多字符额外键（例如 `00`）仍可能让最终值超过一位长度。`root-portal` 可用于需要脱离页面滚动容器的场景。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| v-model:visible | 是否显示键盘 | `boolean` | `false` |
| v-model | 当前输入值 | `string` | `''` |
| title | 键盘标题 | `string` | - |
| mode | 键盘模式，可选 `default`、`custom`、`car` | `KeyboardMode` | `default` |
| z-index | 弹层层级 | `number` | `100` |
| maxlength | 最大输入长度 | `number` | `Infinity` |
| show-delete-key | 是否显示删除键；仅影响 `default`、`custom` 模式，`car` 模式始终提供删除键 | `boolean` | `true` |
| random-key-order | 是否随机打乱 1 至 9 的数字键；不影响 `car` 模式 | `boolean` | `false` |
| close-text | 关闭按钮文案 | `string` | - |
| cancel-text | 标题栏左侧的取消按钮文本，适用于所有模式；为空时不显示 | `string` | `''` |
| delete-text | 删除按钮文案，为空时显示图标 | `string` | - |
| close-button-loading | `custom` 模式右侧关闭键是否显示加载状态 | `boolean` | `false` |
| modal | 是否使用深色遮罩 | `boolean` | `false` |
| hide-on-click-outside | 是否允许点击外部关闭并渲染遮罩 | `boolean` | `true` |
| lock-scroll | 是否锁定页面滚动 | `boolean` | `true` |
| safe-area-inset-bottom | 是否适配底部安全区 | `boolean` | `true` |
| extra-key | 额外按键；`default` 模式接受一个，`custom` 模式支持最多两个，`car` 模式不使用 | `string \| string[]` | - |
| root-portal | 是否将弹层移出页面层级 | `boolean` | `false` |
| v-model:car-lang | 车牌键盘语言，可选 `zh`、`en` | `CarKeyboardLang` | - |
| auto-switch-lang | 车牌键盘是否自动切换语言 | `boolean` | `false` |
| custom-class | 根节点样式类 | `string` | `''` |
| custom-style | 根节点样式 | `string` | `''` |

## Slots

| 名称 | 说明 |
| --- | --- |
| title | 自定义标题内容 |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| input | 点击可输入按键 | `string \| number` |
| delete | 点击删除键 | - |
| close | 点击取消按钮、关闭按钮或外部遮罩 | - |
| update:visible | 显隐状态变化 | `boolean` |
| update:modelValue | 输入值变化 | `string` |
| update:carLang | 车牌键盘语言变化 | `'zh' \| 'en'` |

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式 |
