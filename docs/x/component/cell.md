---
demoUrl: /x/demo/index.html#/pages/cell/index
---

# Cell 单元格

Cell 用于信息展示与轻交互，可以独立使用，也可以通过 CellGroup 统一管理分组、边框、尺寸和对齐配置。

## 组件类型

### 基本用法

```html
<wd-cell-group>
  <wd-cell title="标题文字" value="内容" />
  <wd-cell title="标题文字" label="描述信息" value="内容" />
</wd-cell-group>
```

### 分组标题

CellGroup 的 `title` 和 `value` 分别展示左侧标题与右侧内容，也可以通过同名插槽自定义。

设置 `bg-color="transparent"` 可让分组标题透出页面背景，也可以指定颜色，如 `#4d80f0`。子 Cell 保留自身背景。

```html
<wd-cell-group title="交易管理" value="内容" bg-color="transparent">
  <wd-cell title="标题文字" value="内容" />
  <wd-cell title="标题文字" label="描述信息" value="内容" />
</wd-cell-group>
```

## 组件状态

### 点击反馈

`clickable` 开启按压反馈并允许触发 `click`，`is-link` 会同时展示箭头、开启点击反馈并允许跳转。

```html
<wd-cell title="可点击" value="内容" clickable @click="handleClick" />
```

```ts
function handleClick() {
  uni.showToast({ title: '点击', icon: 'none' })
}
```

## 组件变体

### 占位内容

`placeholder` 仅在 `value` 为空且没有默认插槽时显示。

```html
<wd-cell-group>
  <wd-cell title="用户名" placeholder="请输入用户名" />
  <wd-cell title="手机号" value="188****8888" placeholder="请输入手机号" />
  <wd-cell title="左对齐" placeholder="请输入内容" value-align="left" />
  <wd-cell title="居中对齐" placeholder="请输入内容" value-align="center" />
</wd-cell-group>
```

### 页面跳转

仅当 `is-link` 为 `true` 且 `to` 有值时执行跳转。`replace` 为 `true` 时调用 `uni.redirectTo`，否则调用 `uni.navigateTo`。

```html
<wd-cell title="帮助与反馈" is-link to="/pages/help/index" />
<wd-cell title="设置" is-link to="/pages/settings/index" replace />
```

### 箭头方向

`arrow-direction` 仅在 `is-link` 为 `true` 时生效。

```html
<wd-cell title="向上箭头" is-link arrow-direction="up" />
<wd-cell title="向下箭头" is-link arrow-direction="down" />
<wd-cell title="向左箭头" is-link arrow-direction="left" />
<wd-cell title="默认箭头" is-link />
```

## 组件样式

### 图标

使用 `prefix-icon`、`suffix-icon` 展示内置图标或图片，通过 `icon-size` 设置图标尺寸。

```html
<wd-cell title="设置" value="内容" prefix-icon="settings" />
<wd-cell title="图片" value="内容" prefix-icon="/static/logo.svg" />
```

也可以使用 `prefix` 和 `suffix` 插槽完全自定义图标区域。

```html
<wd-cell title="自定义前缀" value="内容">
  <template #prefix>
    <image src="/static/logo.svg" />
  </template>
</wd-cell>
```

### 大尺寸

```html
<wd-cell size="large" title="标题文字" value="内容" />
```

### 垂直居中

```html
<wd-cell title="标题文字" value="内容" center />
```

### 卡片风格

```html
<wd-cell-group insert>
  <wd-cell title="标题文字" value="内容" />
  <wd-cell title="标题文字" label="描述信息" value="内容" />
</wd-cell-group>
```

## 特殊样式

### 边框

CellGroup 的 `border` 控制外边框与子 Cell 内边框。Cell 的 `border` 未设置时继承 CellGroup，首个子 Cell 不绘制内边框；显式设置时优先使用 Cell 自身值。

```html
<wd-cell-group title="交易管理" border>
  <wd-cell title="标题文字" value="内容" />
  <wd-cell title="标题文字" :border="false" value="内容" />
</wd-cell-group>
```

### 表单属性

```html
<wd-cell-group border>
  <wd-cell title="必填" required>
    <wd-rate v-model="rate" />
  </wd-cell>
  <wd-cell title="必填星号在右" required asterisk-position="end">
    <wd-rate v-model="rateRight" />
  </wd-cell>
  <wd-cell title="上下结构" layout="vertical" required>
    <wd-slider v-model="slider" />
  </wd-cell>
</wd-cell-group>
```

### 设置标题宽度

`title-width` 支持字符串或数字，数字按 `px` 处理，显式 `0` 会保留。

```html
<wd-cell title="标题文字" title-width="200px" label="描述信息" value="内容" />
```

### 内容省略

```html
<wd-cell title="正常显示" value="这是一段很长的文字内容" />
<wd-cell title="省略号显示" value="这是一段很长的文字内容" ellipsis />
<wd-cell title="左对齐省略" value="这是一段很长的文字内容" value-align="left" ellipsis />
```

### 自定义内容

```html
<wd-cell title="操作" center>
  <wd-button size="small" variant="plain">按钮</wd-button>
</wd-cell>
<wd-cell title="开关" center>
  <wd-switch v-model="switchValue" />
</wd-cell>
<wd-cell>
  <template #title>
    <view>
      <text>标题文字</text>
      <text>25天后到期</text>
    </view>
  </template>
</wd-cell>
```

## CellGroup Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| title | 分组标题 | `string` | - |
| value | 分组右侧内容 | `string` | - |
| bg-color | 分组背景色。未传或传空字符串时沿用主题背景，`custom-style` 优先。 | `string` | - |
| border | 是否展示外边框，并让子 Cell 继承内边框 | `boolean` | `false` |
| insert | 是否展示为圆角卡片风格 | `boolean` | `false` |
| center | 是否使内容垂直居中，子 Cell 可以覆盖 | `boolean` | `false` |
| size | 单元格尺寸，可选值为 `large` | `CellSize` | - |
| title-width | 左侧标题宽度，数字按 `px` 处理 | `string \| number` | - |
| layout | 单元格布局方式，可选值为 `horizontal`、`vertical` | `CellLayout` | - |
| value-align | 右侧内容对齐方式，可选值为 `left`、`right`、`center` | `CellValueAlign` | - |
| custom-style | 根节点自定义样式 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |

## Cell Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| title | 左侧标题 | `string` | - |
| value | 右侧内容，数字 `0` 正常显示 | `string \| number` | `''` |
| placeholder | 占位符，仅在 `value` 为空且没有默认插槽时显示 | `string` | - |
| label | 标题下方的描述信息 | `string` | - |
| prefix-icon | 前置图标名称或图片路径 | `string` | - |
| suffix-icon | 后置图标名称或图片路径 | `string` | - |
| icon-size | 图标尺寸，数字按 `px` 处理 | `string \| number` | - |
| to | 跳转地址，仅在 `is-link` 为 `true` 时生效 | `string` | - |
| replace | 跳转时是否替换当前页面历史 | `boolean` | `false` |
| clickable | 是否开启点击反馈并允许触发 `click` | `boolean` | `false` |
| is-link | 是否展示右侧箭头并开启点击反馈 | `boolean` | `false` |
| size | 单元格尺寸，可选值为 `large` | `CellSize` | 继承 CellGroup |
| border | 是否显示内边框，优先于 CellGroup 同名配置 | `boolean` | 继承 CellGroup |
| title-width | 左侧标题宽度，显式 `0` 会保留 | `string \| number` | 继承 CellGroup |
| center | 是否垂直居中 | `boolean` | 继承 CellGroup |
| required | 是否显示表单必填星号 | `boolean` | `false` |
| layout | 布局方式，可选值为 `horizontal`、`vertical` | `CellLayout` | 继承 CellGroup |
| value-align | 右侧内容对齐方式，可选值为 `left`、`right`、`center` | `CellValueAlign` | 继承 CellGroup |
| ellipsis | 内容是否超出隐藏并显示省略号 | `boolean` | `false` |
| use-title-slot | 是否启用 `title` 插槽 | `boolean` | `true` |
| use-label-slot | 是否启用 `label` 插槽 | `boolean` | `true` |
| asterisk-position | 必填星号位置，可选值为 `start`、`end` | `CellAsteriskPosition` | `start` |
| hide-asterisk | 是否隐藏必填星号 | `boolean` | `false` |
| arrow-direction | 箭头方向，可选值为 `left`、`up`、`down`、`right` | `CellArrowDirection` | `right` |
| custom-prefix-class | 前置图标自定义样式类 | `string` | `''` |
| custom-suffix-class | 后置图标自定义样式类 | `string` | `''` |
| custom-label-class | `label` 区域自定义样式类 | `string` | `''` |
| custom-value-class | `value` 区域自定义样式类 | `string` | `''` |
| custom-title-class | `title` 区域自定义样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |

## Cell Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| click | `clickable` 或 `is-link` 为 `true` 时，点击单元格触发 | - |

## CellGroup Slots

| 名称 | 说明 |
| --- | --- |
| default | 单元格内容 |
| title | 分组标题 |
| value | 分组右侧内容 |

## Cell Slots

| 名称 | 说明 |
| --- | --- |
| default | 右侧内容区域，优先于 `value` 显示 |
| prefix | 前置图标区域 |
| title | 标题区域；仅在 `use-title-slot` 为 `true` 时启用 |
| label | 描述信息区域；仅在 `use-label-slot` 为 `true` 时启用 |
| suffix | 后置图标区域，仅在 `is-link` 为 `false` 时渲染 |
