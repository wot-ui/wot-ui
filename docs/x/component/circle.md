---
demoUrl: /x/demo/index.html#/pages/circle/index
---

# Circle 环形进度条

环形进度条用于展示 0–100 的进度值，支持颜色、渐变、方向、宽度和中心内容定制。

## 组件类型

### 基础用法

通过 `modelValue` 或 `v-model` 绑定当前进度，使用 `text` 展示中心文案。该属性只控制进度展示，不会由组件向外回写。

```html
<wd-circle v-model="current" :text="current + '%'" />
```

## 组件样式

### 宽度控制

通过 `stroke-width` 设置圆环宽度，单位为 `px`。未设置 `fill` 时，Canvas 实际描边宽度沿用旧版视觉规则，为 `stroke-width` 的一半。

```html
<wd-circle v-model="current" :stroke-width="6" text="宽度定制" />
```

### 颜色定制

通过 `color` 设置进度条颜色，通过 `layer-color` 设置轨道颜色。`color` 为字符串时也会作为未通过 `custom-style` 指定颜色时的中心文字颜色。

```html
<wd-circle v-model="current" color="#F14646" layer-color="#E8F3FF" text="颜色定制" />
```

### 渐变色

`color` 也可以传入对象，以 0–100 的百分比为键定义渐变停止点。

```ts
const gradientColor = {
  '0': '#F14646',
  '100': '#FFFFFF'
}
```

```html
<wd-circle v-model="current" :color="gradientColor" text="渐变色" />
```

### 轨道填充

设置 `fill` 后，轨道会按完整宽度绘制，并使用指定颜色填充轨道路径。

```html
<wd-circle v-model="current" fill="#FFF7E8" text="轨道填充" />
```

### 逆时针方向

设置 `:clockwise="false"` 后，进度按逆时针方向增加。

```html
<wd-circle v-model="current" :clockwise="false" text="逆时针" />
```

### 大小与端点

通过 `size` 设置圆环直径，通过 `stroke-linecap` 设置端点形状。

```html
<wd-circle v-model="current" :size="160" stroke-linecap="butt" text="大小定制" />
```

### 文字样式

通过 `text-size` 和 `text-color` 单独设置内置中心文字 `text` 的字号与颜色，不影响默认插槽。

```html
<wd-circle v-model="current" :text-size="16" text-color="#F14646" text="文字样式" />
```

- **仅作用于 `text`**：使用默认插槽时不会改写插槽容器样式。请直接在插槽节点上设置样式；在 Native Vapor 原生端，`<view>` 的 `color` 和 `font-size` 不会继承给子 `<text>`。
- **优先级**：`text-color` > `ConfigProvider` 的 `circleTextColor` > `custom-style` 中的 `color` > 字符串 `color` > 渐变色回退 `text-main`；`text-size` > `ConfigProvider` 的 `circleTextFontSize` > 默认 `20px`。留空或传入非法值（如 `0`、负数、`NaN`、`Infinity`、空白或无效单位）时回退现有默认规则。
- **单位与行高**：`text-size` 传数字按 `px` 处理；**App 原生端（Android / iOS / HarmonyOS）**按 uni-app x 官方 `font-size` 规范仅支持 `px` 与 `rpx`（推荐使用 `px`），传入 `em`、`rem`、`vw`、`vh`、`vmin`、`vmax`、`%`、`upx` 等不支持单位时不输出显式 `font-size`，回退既有主题 / `ConfigProvider` 字号；**Web / 小程序端**支持 `px`、`rpx`、`upx`、`em`、`rem`、`vw`、`vh`、`vmin`、`vmax`、`%`。`text-color` 须为具体颜色值。默认 `line-height` 保持 `28px`；传入较大字号（如大于 `28px`）时，在 Native Vapor 上可能因行高小于字号产生上下裁切，建议同步通过 `ConfigProvider` 的 `circleTextLineHeight` 调整行高，或改用默认插槽自定义排版。

## 内容形态

### 使用默认插槽

当 `text` 为空时，默认插槽用于自定义圆环中心内容。

```html
<wd-circle v-model="current" :stroke-width="6">
  <text>{{ current }}%</text>
</wd-circle>
```

## 特殊样式

### 进度控制

`modelValue` 由页面维护，可以在页面事件中更新进度。

```ts
const current = ref(20)

function increase() {
  if (current.value < 100) current.value += 10
}
```

`speed` 表示每秒变化的进度值。设置为小于等于 `0` 或大于 `1000` 时不执行补间动画，直接绘制目标值。

页面隐藏后恢复时，组件会直接绘制最新目标值，不会在后台补间。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 当前进度，展示范围按 0–100 渲染 | `number` | `0` |
| size | 圆环直径，单位为 `px` | `number` | `120` |
| color | 进度条纯色或以 0–100 百分比为键的渐变对象 | `string \| Record<string, string>` | `#1C64FD` |
| layer-color | 轨道颜色 | `string` | `#F2F3F5` |
| fill | 轨道填充颜色 | `string` | `''` |
| speed | 动画速度，单位为进度/秒 | `number` | `50` |
| text | 圆环中心文字，非空时优先于默认插槽 | `string` | `''` |
| text-size | 环中心内置文字字号，仅对 `text` 生效；数字按 `px` 处理 | `string \| number` | `''` |
| text-color | 环中心内置文字颜色，仅对 `text` 生效；须为具体颜色值 | `string` | `''` |
| stroke-width | 进度条宽度，单位为 `px`；未设置 `fill` 时 Canvas 实际描边宽度为该值的一半 | `number` | `18` |
| stroke-linecap | 端点形状，可选值为 `butt`、`round`、`square` | `StrokeLinecapType` | `round` |
| clockwise | 是否顺时针增加 | `boolean` | `true` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Slots

| name | 说明 | 参数 |
| --- | --- | --- |
| default | 自定义圆环中心内容，仅在 `text` 为空时渲染 | - |

## 平台说明

圆环绘制依赖 Canvas 2D 异步上下文。HBuilderX 4.85 的 Web 运行时不提供 `uni.createCanvasContextAsync`，构建后页面不会绘制圆环并会在控制台提示初始化失败。请使用提供该 API 的 HBuilderX V 运行时，或在已支持 Canvas 2D 的 App、微信小程序目标验收圆环效果。
