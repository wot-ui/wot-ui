---
demoUrl: /x/demo/index.html#/pages/tabs/index
---

# Tabs 标签页

标签页组件，用于在不同内容区域之间切换。`wd-tabs` 管理当前项和指示线，`wd-tab` 承载标题与内容。

## 组件类型

### 基本用法

`v-model` 可以使用数字索引，也可以使用子项显式设置的名称。

```html
<wd-tabs v-model="active" @change="handleChange">
  <wd-tab v-for="item in 4" :key="item" :title="`标签${item}`">
    <view class="content">内容{{ active + 1 }}</view>
  </wd-tab>
</wd-tabs>
```

```ts
const active = ref(0)
```

### name 匹配

名称按严格相等匹配，数字 `1` 和字符串 `'1'` 是不同的标识。没有设置 `name` 的子项使用实际渲染索引。

```html
<wd-tabs v-model="active">
  <wd-tab
    v-for="name in tabs"
    :key="name"
    :name="name"
    :title="name"
  >
    <view class="content">内容{{ active }}</view>
  </wd-tab>
</wd-tabs>
```

```ts
const tabs = ['this', 'is', 'a', 'individual', 'example']
const active = ref('a')
```

### 数字名称

数字名称支持负数、`0` 和不连续数值。绑定一个不存在的名称或非法数字索引时，组件会回退到第 1 个子项并回写规范化后的值；如果第 1 个子项已禁用，则保持当前活动项且不回写。

```html
<wd-tabs v-model="active">
  <wd-tab
    v-for="name in names"
    :key="name"
    :name="name"
    :title="`标签${name}`"
    :disabled="name === 0"
  >
    <view class="content">内容{{ name }}</view>
  </wd-tab>
</wd-tabs>
```

## 组件状态

### 禁用

设置 `disabled` 阻止用户选中该标签。点击禁用项时派发 `disabled`。

```html
<wd-tabs v-model="active">
  <wd-tab v-for="item in 4" :key="item" :title="`标签${item}`" :disabled="item === 2">
    <view class="content">内容{{ item }}</view>
  </wd-tab>
</wd-tabs>
```

### 懒加载

`lazy` 默认开启。内容首次被选中后才创建，之后保留实例。

```html
<wd-tabs v-model="active">
  <wd-tab title="首次加载" lazy>
    <view class="content">进入后保留内容</view>
  </wd-tab>
  <wd-tab title="标签">
    <view class="content">其他内容</view>
  </wd-tab>
</wd-tabs>
```

## 组件样式

### 指示线样式

`line-theme` 支持 `normal`、`text`、`underline`、`dot`。`line-width` 和 `line-height` 支持数字或带单位字符串；数字与无单位字符串按 `px` 处理。

```html
<wd-tabs v-model="active" line-theme="text" line-width="40" line-height="4">
  <wd-tab title="标签一">内容一</wd-tab>
  <wd-tab title="标签二">内容二</wd-tab>
</wd-tabs>
```

### 标题颜色

通过 `color` 设置激活标题颜色，通过 `inactive-color` 设置非激活标题颜色。

```html
<wd-tabs
  v-model="active"
  color="#ee0a24"
  inactive-color="#646566"
>
  <wd-tab title="标签一">内容一</wd-tab>
  <wd-tab title="标签二">内容二</wd-tab>
</wd-tabs>
```

## 特殊样式

### 点击事件

成功点击一个可用标签时先切换内容，再依次派发 `change`、`update:modelValue` 和 `click`。点击禁用项只派发 `disabled`。

```html
<wd-tabs
  v-model="active"
  @change="handleChange"
  @click="handleClick"
  @disabled="handleDisabled"
>
  <wd-tab title="标签一">内容一</wd-tab>
  <wd-tab title="标签二" disabled>内容二</wd-tab>
</wd-tabs>
```

### 在弹窗中使用

弹层完成进入动画后，可以调用 `updateLineStyle(false)` 在没有动画的情况下重新测量指示线。

```html
<wd-popup v-model="show" position="bottom" @after-enter="handlePopupShow">
  <wd-tabs ref="tabsRef" v-model="active">
    <wd-tab title="标签一">内容一</wd-tab>
    <wd-tab title="标签二">内容二</wd-tab>
  </wd-tabs>
</wd-popup>
```

```ts
const tabsRef = ref<TabsExpose | null>(null)

function handlePopupShow() {
  void tabsRef.value?.updateLineStyle(false)
}
```

## Tabs Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 当前标签名称；没有匹配名称时，数字按索引解析 | `number \| string` | `0` |
| color | 激活标题颜色 | `string` | 主题值 |
| inactive-color | 非激活标题颜色 | `string` | 主题值 |
| line-theme | 指示线形态，可选 `normal`、`text`、`underline`、`dot` | `TabsLineTheme` | `'normal'` |
| line-width | 指示线宽度，数字和无单位字符串按 `px` 处理 | `number \| string` | 形态默认值 |
| line-height | 指示线高度，数字和无单位字符串按 `px` 处理 | `number \| string` | 形态默认值 |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Tabs Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| change | 激活项变化时触发 | `{ index, name }` |
| update:modelValue | 激活项变化时触发 | `name: number \| string` |
| click | 点击可用标签时触发 | `{ index, name }` |
| disabled | 点击禁用标签时触发 | `{ index, name }` |
| error | 无法建立成员顺序时触发 | `TabsOrderError` |

## Tabs Methods

| 方法名 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| setActive | 按最新顺序设置激活值；目标项禁用时不切换 | `(value?: number \| string)` | `Promise<void>` |
| updateLineStyle | 重新测量指示线 | `(animation?: boolean)` | `Promise<void>` |
| refresh | 重新查询成员顺序，用于布局恢复后的显式重查 | - | `Promise<TabsOrderSnapshot>` |

## Tabs Slots

| name | 说明 |
| --- | --- |
| default | `wd-tab` 列表 |

## Tab Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| name | 标签唯一名称；未设置时使用实际渲染索引 | `number \| string` | - |
| title | 标签标题 | `string` | `''` |
| disabled | 是否禁止用户选中 | `boolean` | `false` |
| lazy | 首次选中后才创建内容，此后保留实例 | `boolean` | `true` |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Tab Slots

| name | 说明 |
| --- | --- |
| default | 页签内容 |

## 平台说明

X 版 Tabs 当前支持受控切换、名称解析、禁用、懒加载、指示线形态和公开测量方法。业务页面依赖稳定选中值时，应为每个 `wd-tab` 设置唯一的 `name`。

[返回 X 版安装指南](/x/guide/quick-use)
