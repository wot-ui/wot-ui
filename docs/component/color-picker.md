# ColorPicker 颜色选择器

用于选择颜色，支持自定义取色面板（色板、色相与透明度调节）、HEX/RGB/HSL 多格式输入与校验回滚、预设色板以及可选弹窗确认/取消模式。

## 组件类型

### 基础模式

通过 `mode="basic"` 仅展示取色色板、色相/透明度滑轨与预设色板，界面更紧凑。

```html
<wd-color-picker v-model="value" mode="basic" format="rgba" />
```

```ts
const value = ref('rgba(255, 122, 0, 0.88)')
```

### 高级模式

默认 `mode="advanced"`，展示当前颜色预览、颜色值/通道输入框（非法输入自动回滚）、格式切换与复制按钮。

```html
<wd-color-picker v-model="value" mode="advanced" format="rgba" @copy="handleCopy" />
```

```ts
const value = ref('rgba(47, 101, 246, 0.92)')
function handleCopy(color: string) {
  console.log('copied:', color)
}
```

### 弹窗模式

设置 `popup` 启用底部弹窗模式，可通过默认插槽提供触发器，或使用 `v-model:visible` / `open()` / `close()` 控制显隐。弹窗内交互仅修改草稿值，点击确认后提交 `update:modelValue`、`change`、`confirm`；点击取消或遮罩关闭会自动回滚到打开前的颜色值。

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
  <view class="trigger">当前颜色：{{ value }}</view>
</wd-color-picker>
```

```ts
const value = ref('rgba(138, 43, 226, 0.9)')
const visible = ref(false)
```

### 预设色板

通过 `presets` 自定义预设色块（支持颜色字符串或 `{ label, value }` 对象），配合 `mode="basic"` 与 `:show-custom="false"` 可实现纯预设色板模式。

```html
<wd-color-picker v-model="value" mode="basic" :show-custom="false" :presets="presets" />
```

```ts
const value = ref('#2f65f6')
const presets = [
  { label: '品牌蓝', value: '#2f65f6' },
  { label: '活力橙', value: '#ff7a00' },
  { label: '薄荷绿', value: '#28c76f' }
]
```

## 组件状态

### 禁用与只读状态

设置 `disabled` 禁用颜色选择器（同时支持继承 `wd-form` / `wd-form-item` 的禁用态）；设置 `readonly` 保持正常可读样式但阻止颜色修改。

```html
<wd-color-picker v-model="disabledColor" disabled />
<wd-color-picker v-model="readonlyColor" readonly />
```

## 组件样式

### 无透明度

设置 `:show-alpha="false"` 关闭透明度调节，组件会隐藏透明度滑轨、透明预设色块，并自动过滤 `hexa`、`rgba`、`hsla` 格式。

```html
<wd-color-picker v-model="value" :show-alpha="false" />
```

### 色块形状

通过 `preset-shape` 设置预设色块形状，可选值为 `square`、`circle`。

```html
<wd-color-picker v-model="value" mode="basic" preset-shape="circle" />
```

### 自定义辅助控件与格式列表

通过 `formats`、`show-preview`、`show-input`、`show-copy`、`show-format-switch` 灵活控制高级模式下的辅助控件。

```html
<wd-color-picker
  v-model="value"
  :formats="['hex', 'hexa', 'rgba']"
  :show-copy="false"
/>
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
| show-custom | 是否显示自定义取色面板（色板与滑轨） | `boolean` | `true` |
| show-alpha | 是否支持透明度调节与透明格式/色块 | `boolean` | `true` |
| show-preview | 是否显示当前颜色预览（`advanced` 模式生效） | `boolean` | `true` |
| show-input | 是否显示颜色值/通道输入框（`advanced` 模式生效） | `boolean` | `true` |
| show-copy | 是否显示复制颜色按钮（`advanced` 模式生效） | `boolean` | `true` |
| show-format-switch | 是否显示输出格式切换（`advanced` 模式生效） | `boolean` | `true` |
| disabled | 是否禁用 | `boolean` | `false` |
| readonly | 是否只读 | `boolean` | `false` |
| validate-event | 颜色更新或确认时是否触发表单校验 | `boolean` | `true` |
| popup | 是否启用弹窗模式 | `boolean` | `false` |
| visible / v-model:visible | 弹窗显隐状态（`popup` 为 `true` 时生效） | `boolean` | `false` |
| confirm-button-text | 弹窗确认按钮文案 | `string` | `''` |
| cancel-button-text | 弹窗取消按钮文案 | `string` | `''` |
| before-confirm | 弹窗确认前校验函数，返回 `boolean` 或 `Promise<boolean>` | `(value: string) => boolean \| Promise<boolean>` | `-` |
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

## 类型定义

```ts
type ColorPickerFormat = 'hex' | 'hexa' | 'rgb' | 'rgba' | 'hsl' | 'hsla'

type ColorPickerMode = 'basic' | 'advanced'

type ColorPickerShape = 'circle' | 'square'

type ColorPickerPreset = {
  label: string
  value: string
}
```
