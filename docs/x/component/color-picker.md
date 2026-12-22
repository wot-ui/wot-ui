---
demoUrl: /x/demo/index.html#/pages/color-picker/index
---

# ColorPicker 颜色选择器

ColorPicker 提供面向 uni-app x Vapor 的颜色选择能力，支持自定义取色面板（二维饱和度/明度色板、色相与透明度滑轨）、HEX/RGB/HSL 格式输入与非法值回滚、预设色板、主题明暗色响应以及可选弹窗确认/取消模式。

> [!NOTE]
> 组件采用 6 段两色渐变色相条与平坦 BEM + Flexbox 布局，不输出嵌套 `var()`，兼容 HBuilderX 5.31+ 基线；滑动取色时自动锁定触摸冒泡与默认滚动行为，避免与页面或弹层滚动冲突。

## 组件类型

### 基础模式

设置 `mode="basic"` 仅展示色板、色相/透明度条与预设色板。

```html
<wd-color-picker v-model="value" mode="basic" format="rgba" />
```

### 高级模式

默认 `mode="advanced"`，展示预览色块、HEX/通道输入、格式切换与复制按钮。

```html
<wd-color-picker v-model="value" mode="advanced" format="rgba" />
```

### 弹窗模式

设置 `popup` 启用底部弹窗模式，可通过默认插槽放置触发器（文本请显式使用 `<text>`），或使用 `v-model:visible` / `open()` / `close()` 控制显隐。弹窗内修改仅作用于草稿值，点击确认后提交，取消或点击遮罩自动回滚。

```html
<wd-color-picker
  v-model="value"
  v-model:visible="visible"
  popup
  format="rgba"
  title="选择颜色"
  @confirm="handleConfirm"
  @cancel="handleCancel"
>
  <view class="trigger">
    <text class="trigger-text">{{ value }}</text>
  </view>
</wd-color-picker>
```

### 预设色板与暗黑主题

通过 `presets` 自定义预设色块，配合 `wd-config-provider` 的 `theme="dark"` 自动响应明暗主题。

```html
<wd-config-provider theme="dark">
  <wd-color-picker v-model="value" :presets="presets" />
</wd-config-provider>
```

## 组件状态

```html
<wd-color-picker v-model="disabledColor" disabled />
<wd-color-picker v-model="readonlyColor" readonly />
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 受控颜色值，支持 `#rgb`、`#rgba`、`#rrggbb`、`#rrggbbaa`、`rgb()`、`rgba()`、`hsl()`、`hsla()`、`transparent` | `string` | `'#2f65f6'` |
| title | 面板标题或弹窗标题 | `string` | `''` |
| format / v-model:format | 输出格式，可选值为 `hex`、`hexa`、`rgb`、`rgba`、`hsl`、`hsla` | `ColorPickerFormat` | `'hex'` |
| formats | 可切换的输出格式列表 | `ColorPickerFormat[]` | `['hex', 'hexa', 'rgb', 'rgba', 'hsl', 'hsla']` |
| mode | 选择器面板模式，可选值为 `basic`、`advanced` | `ColorPickerMode` | `'advanced'` |
| presets | 预设色板列表 | `(string \| ColorPickerPreset)[]` | `defaultColorPresets` |
| preset-shape | 预设色块形状，可选值为 `square`、`circle` | `ColorPickerShape` | `'square'` |
| show-presets | 是否显示预设色板 | `boolean` | `true` |
| show-custom | 是否显示自定义取色面板 | `boolean` | `true` |
| show-alpha | 是否支持透明度调节 | `boolean` | `true` |
| show-preview | 是否显示当前颜色预览（`advanced` 模式生效） | `boolean` | `true` |
| show-input | 是否显示颜色值/通道输入框（`advanced` 模式生效） | `boolean` | `true` |
| show-copy | 是否显示复制按钮（`advanced` 模式生效） | `boolean` | `true` |
| show-format-switch | 是否显示格式切换按钮（`advanced` 模式生效） | `boolean` | `true` |
| disabled | 是否禁用（支持继承 `wd-form` / `wd-form-item`） | `boolean` | `false` |
| readonly | 是否只读 | `boolean` | `false` |
| validate-event | 颜色更新或确认时是否触发表单校验 | `boolean` | `true` |
| popup | 是否启用弹窗模式 | `boolean` | `false` |
| visible / v-model:visible | 弹窗显隐状态（`popup` 为 `true` 时生效） | `boolean` | `false` |
| confirm-button-text | 弹窗确认按钮文案 | `string` | `''` |
| cancel-button-text | 弹窗取消按钮文案 | `string` | `''` |
| before-confirm | 弹窗确认前校验函数 | `(value: string) => boolean \| Promise<boolean>` | `-` |
| close-on-click-modal | 弹窗模式下点击蒙层是否关闭并取消 | `boolean` | `true` |
| safe-area-inset-bottom | 弹窗模式下是否适配底部安全区 | `boolean` | `true` |
| z-index | 弹窗层级 | `number` | `15` |
| root-portal | 弹窗是否脱离页面层级渲染 | `boolean` | `false` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 颜色值更新时触发（弹窗模式在确认后触发） | `value: string` |
| change | 颜色变化时触发（弹窗模式在确认后触发） | `value: string` |
| customChange | 自定义取色或输入变更时触发（内联模式） | `value: string` |
| update:format | 切换输出格式时触发 | `format: ColorPickerFormat` |
| copy | 复制颜色值成功时触发 | `value: string` |
| update:visible | 弹窗显隐状态变化时触发 | `visible: boolean` |
| open | 弹窗打开时触发 | `-` |
| confirm | 弹窗点击确认后触发 | `value: string` |
| cancel | 弹窗取消或关闭时触发 | `-` |

## Slots

| 名称 | 说明 | 作用域参数 |
| --- | --- | --- |
| default | 弹窗模式下的触发器内容 | `{ value, open, disabled, readonly }` |

## Methods

| 方法名 | 说明 | 参数 |
| --- | --- | --- |
| updateRect | 重新测量取色色板与滑轨尺寸 | `-` |
| open | 打开颜色选择器弹窗（`popup` 模式下） | `-` |
| close | 关闭弹窗并回滚草稿值（`popup` 模式下） | `-` |
