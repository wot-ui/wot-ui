---
demoUrl: /x/demo/index.html#/pages/grid/index
---

# Grid 宫格

宫格可以在水平方向上把页面分隔成等宽区块，用于展示内容或进行页面导航。

## 组件类型

### 基础用法

通过 `wd-grid-item` 的 `icon` 和 `text` 展示图标与文字。未设置 `column` 时按当前成员数等分。

```html
<wd-grid clickable>
  <wd-grid-item icon="image" text="文字" />
  <wd-grid-item icon="image" text="文字" />
  <wd-grid-item icon="image" text="文字" />
  <wd-grid-item icon="image" text="文字" />
</wd-grid>
```

### 内容插槽

`wd-grid-item` 的默认插槽可替换整块内容。

```html
<wd-grid>
  <wd-grid-item v-for="index in 3" :key="index">
    <image class="grid-image" src="/static/demo/grid.png" mode="aspectFill" />
  </wd-grid-item>
</wd-grid>
```

## 组件变体

### 自定义列数

通过 `column` 设置列数。

```html
<wd-grid :column="3">
  <wd-grid-item v-for="index in 6" :key="index" icon="image" text="文字" />
</wd-grid>
```

### 正方形格子

设置 `square` 后每个格子宽高相等。开启后不建议再自定义格子高度。

```html
<wd-grid square :column="4" border :gutter="10">
  <wd-grid-item v-for="index in 8" :key="index" icon="image" text="文字" />
</wd-grid>
```

## 组件样式

### 自定义背景颜色

通过 `bg-color` 设置格子内容区域的背景色。

```html
<wd-grid bg-color="rgba(0, 0, 0, 0.02)">
  <wd-grid-item v-for="index in 4" :key="index" icon="image" text="文字" />
</wd-grid>
```

### 边框

设置 `border` 显示格子分隔线；与 `gutter` 同时使用时显示环绕边框。

```html
<wd-grid border :column="3">
  <wd-grid-item v-for="index in 6" :key="index" icon="image" text="文字" />
</wd-grid>
```

### 格间隙

通过 `gutter` 设置格子间距，单位按 `px` 处理。

```html
<wd-grid :gutter="10" :column="4">
  <wd-grid-item v-for="index in 8" :key="index" icon="image" text="文字" />
</wd-grid>
```

### 徽标

`wd-grid-item` 支持点状徽标或数字徽标，并可通过 `badge-props` 继续配置 Badge。

```html
<wd-grid>
  <wd-grid-item is-dot icon="gift" text="文字" />
  <wd-grid-item :value="100" :max="99" icon="desktop" text="文字" />
</wd-grid>
```

## 布局能力

### 横向布局

设置 Grid 的 `direction="horizontal"` 后，图标与文字横向排列；配合 `reverse` 可交换前后位置。

```html
<wd-grid direction="horizontal" :column="2">
  <wd-grid-item icon="image" text="图标居左" />
  <wd-grid-item icon="settings" text="设置选项" />
</wd-grid>

<wd-grid direction="horizontal" reverse :column="2" border>
  <wd-grid-item icon="image" text="图标居右" />
  <wd-grid-item icon="settings" text="设置选项" />
</wd-grid>
```

## 特殊样式

### 图标和文字插槽

通过 `icon`、`text` 插槽自定义图标位和文字位。

```html
<wd-grid>
  <wd-grid-item text="文字">
    <template #icon>
      <image class="grid-slot-image" src="/static/demo/grid.png" mode="aspectFill" />
    </template>
  </wd-grid-item>
  <wd-grid-item icon="image">
    <template #text>
      <text class="grid-slot-text">自定义文字插槽</text>
    </template>
  </wd-grid-item>
</wd-grid>
```

### 文字省略

设置 `ellipsis` 后长文字单行显示并省略。`custom-text`、`custom-icon` 分别用于扩展文字和图标外部样式。

```html
<wd-grid>
  <wd-grid-item
    icon="search-line"
    text="较长文字内容"
    ellipsis
    custom-text="custom-grid-text"
    custom-icon="custom-grid-icon"
  />
</wd-grid>
```

### 页面导航

Grid 开启 `clickable` 后，GridItem 会先触发 `click`，再按 `url` 和 `link-type` 执行跳转。

```html
<wd-grid clickable>
  <wd-grid-item
    link-type="navigateTo"
    url="/pages/button/index"
    icon="edit"
    text="打开页面"
    @click="handleClick"
  />
</wd-grid>
```

## Grid Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| column | 列数；非 `0` 时按该值等分，否则按当前成员数等分 | `number` | - |
| border | 是否显示边框 | `boolean` | `false` |
| gutter | 格子之间的间距，单位为 `px` | `number` | - |
| square | 是否将格子固定为正方形 | `boolean` | `false` |
| clickable | 是否允许格子点击和导航 | `boolean` | `false` |
| bg-color | 格子内容背景色 | `string` | `''` |
| hover-class | 按下时作用于内容区域的自定义类名，仅在 `clickable` 为 `true` 时生效 | `string` | - |
| center | 是否居中排列内容 | `boolean` | `true` |
| direction | 内容排列方向，可选值为 `horizontal`、`vertical` | `GridDirection` | `vertical` |
| reverse | 是否交换图标和文字的位置 | `boolean` | `false` |
| icon-size | 图标尺寸，数字按 `px` 处理；未设置时使用 GridItem 主题值 | `string` | - |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Grid Events

Grid 未声明公开事件。

## Grid Slots

| 名称 | 说明 |
| --- | --- |
| default | GridItem 列表 |

## Grid Methods

Grid 未暴露公开实例方法。

## GridItem Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| text | 文字内容 | `string` | - |
| ellipsis | 是否单行省略超出文字 | `boolean` | `false` |
| icon | 图标名称，可选值参考 Icon 组件 | `string` | `''` |
| icon-color | 图标颜色 | `string` | - |
| is-dot | 是否显示点状徽标 | `boolean` | `false` |
| value | 徽标显示值 | `string \| number` | - |
| max | 徽标最大值，缺省为 `99` | `number` | `99` |
| badge-props | 透传给 Badge 的属性；非 `undefined` 的 `value`、`max`、`is-dot` 会覆盖对应字段 | `Partial<BadgeProps>` | - |
| url | 点击后跳转的链接地址 | `string` | - |
| link-type | 跳转方式，可选值为 `navigateTo`、`switchTab`、`reLaunch`、`redirectTo` | `LinkType` | `navigateTo` |
| custom-text | 文字节点外部样式类 | `string` | `''` |
| custom-icon | 图标节点外部样式类 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## GridItem Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| click | 格子可点击时触发；事件先于 `url` 导航执行 | - |

## GridItem Slots

| 名称 | 说明 |
| --- | --- |
| default | 替换整个格子内容 |
| icon | 自定义图标位内容 |
| text | 自定义文字位内容 |

## GridItem Methods

GridItem 未暴露公开实例方法。

## Grid 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |

## GridItem 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |

`custom-style` 是内联样式属性，见上方的 Attributes 表。
