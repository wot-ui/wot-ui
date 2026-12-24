---
demoUrl: /x/demo/index.html#/pages/navbar/index
---

# Navbar 导航栏

为页面提供导航功能，常用于页面顶部。通过 `title` 设置标题，通过左右插槽或文字配置操作区域。

## 组件类型

### 基础用法

```html
<wd-navbar title="标题" />
```

### 返回上级

设置 `left-arrow` 和 `left-text`，通过 `click-left` 处理返回。

```html
<wd-navbar title="标题" left-text="返回" left-arrow @click-left="handleClickLeft" />
```

### 右侧按钮

设置 `right-text`，通过 `click-right` 响应右侧操作。

```html
<wd-navbar
  title="标题"
  left-text="返回"
  left-arrow
  right-text="按钮"
  @click-left="handleClickLeft"
  @click-right="handleClickRight"
/>
```

## 组件状态

### 禁用按钮

`left-disabled` 和 `right-disabled` 会降低对应区域透明度，并阻止事件派发。

```html
<wd-navbar
  title="标题"
  left-text="返回"
  right-text="按钮"
  left-arrow
  left-disabled
  right-disabled
/>
```

## 组件样式

### 固定在顶部

同时设置 `fixed` 和 `placeholder`，可以让导航栏固定在页面顶部，并在原位置保留等高占位。`safe-area-inset-top` 用于适配顶部安全区，状态栏高度只计算一次。

```html
<wd-navbar
  fixed
  placeholder
  title="Navbar 导航栏"
  left-arrow
  safe-area-inset-top
/>
```

`fixed` 为 `true` 时，组件会在可获取系统胶囊信息的环境中为右侧内容预留空间。普通标题仍相对整个导航栏居中，较长时会缩窄以避开两侧操作。若使用 `title` 插槽（例如放置搜索框），插槽会使用两侧操作之间的可用空间，随两侧宽度变化调整。

## 内容形态

### 使用插槽

`left`、`title` 和 `right` 插槽分别替换对应区域。检测到插槽时，同位置的文字配置不再渲染。

```html
<wd-navbar title="标题">
  <template #left>
    <wd-icon name="left" :size="24" />
  </template>
  <template #right>
    <wd-icon name="search-line" :size="18" />
  </template>
</wd-navbar>
```

### 胶囊样式

`capsule` 插槽优先于 `left` 插槽。可以配合 `wd-navbar-capsule` 提供返回和返回首页入口。

```html
<wd-navbar title="标题">
  <template #capsule>
    <wd-navbar-capsule @back="handleBack" @back-home="handleBackHome" />
  </template>
</wd-navbar>
```

### 带搜索栏

使用 `title` 插槽承载搜索组件。X 版原生样式不依赖深度选择器，可以通过 `wd-config-provider` 调整搜索组件的公开令牌。

```html
<wd-navbar left-text="返回" left-arrow>
  <template #title>
    <wd-config-provider
      :theme-vars="{ searchPadding: '0px', searchBg: 'transparent' }"
      custom-style="display:flex;flex-direction:column;justify-content:center;width:100%;height:100%;"
    >
      <wd-search v-model="keyword" hide-cancel placeholder-left />
    </wd-config-provider>
  </template>
</wd-navbar>
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| title | 标题文字；存在 `title` 插槽时由插槽内容替代 | `string` | - |
| left-text | 左侧文案；存在 `capsule` 或 `left` 插槽时不渲染 | `string` | - |
| right-text | 右侧文案；存在 `right` 插槽时不渲染 | `string` | - |
| left-arrow | 是否显示左侧箭头 | `boolean` | `false` |
| bordered | 是否显示下边框 | `boolean` | `false` |
| fixed | 是否固定到顶部 | `boolean` | `false` |
| placeholder | 固定到顶部时是否生成等高占位 | `boolean` | `false` |
| z-index | 固定导航栏层级 | `number` | 主题默认 `10` |
| safe-area-inset-top | 是否开启顶部安全区适配 | `boolean` | `false` |
| left-disabled | 是否禁用左侧按钮 | `boolean` | `false` |
| right-disabled | 是否禁用右侧按钮 | `boolean` | `false` |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| click-left | 点击左侧区域时触发；禁用时不触发 | - |
| click-right | 点击右侧区域时触发；禁用时不触发 | - |

## Slots

| name | 说明 |
| --- | --- |
| capsule | 自定义胶囊；存在时优先于 `left` |
| left | 左侧内容 |
| title | 标题内容 |
| right | 右侧内容 |

## NavbarCapsule Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## NavbarCapsule Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| back | 点击返回按钮时触发 | - |
| back-home | 点击首页按钮时触发 | - |

## 平台说明

组件只派发胶囊按钮事件，路由由调用方自行处理。需要返回时应调用 `uni.navigateBack`，需要回到首页时应使用当前工程实际存在的首页路由。

[返回 X 版安装指南](/x/guide/quick-use)
