---
demoUrl: /x/demo/index.html#/pages/sidebar/index
---

# Sidebar 侧边导航

垂直展示的导航栏，用于在不同内容区域之间切换。`wd-sidebar` 管理当前值，`wd-sidebar-item` 展示标题、图标和徽标。

## 组件类型

### 基础用法

通过 `v-model` 绑定当前选中项的值。`0` 与 `'0'` 按严格相等处理。

```html
<wd-sidebar v-model="active">
  <wd-sidebar-item :value="0" label="标签名称" />
  <wd-sidebar-item :value="1" label="标签名称" />
  <wd-sidebar-item :value="2" label="标签名称" />
</wd-sidebar>
```

```ts
const active = ref(0)
```

## 组件状态

### 徽标提示

设置 `is-dot` 显示红点。设置 `badge` 或 `badge-props` 显示数字徽标。

```html
<wd-sidebar v-model="active">
  <wd-sidebar-item :value="0" label="点状" is-dot />
  <wd-sidebar-item :value="1" label="数字" badge="5" />
  <wd-sidebar-item
    :value="2"
    label="自定义"
    :badge-props="{ type: 'warning', value: 55, max: 99 }"
  />
</wd-sidebar>
```

### 禁用与异步切换

设置子项 `disabled` 可以阻止点击。`before-change` 接收目标值，返回假值（包括未返回值）、拒绝 Promise 或抛出异常时不提交选中，也不派发事件。点击当前已选项时仍会执行拦截，成功后依次派发 `update:modelValue` 和 `change`。

```html
<wd-sidebar v-model="active" :before-change="beforeChange">
  <wd-sidebar-item :value="0" label="可用" />
  <wd-sidebar-item :value="1" label="禁用" disabled />
  <wd-sidebar-item :value="2" label="可用" />
</wd-sidebar>
```

```ts
const beforeChange: SidebarBeforeChange = (value) => {
  return Promise.resolve(true)
}
```

## 特殊样式

### 锚点用法

Sidebar 可以与独立的 `scroll-view` 组合。切换侧栏项时设置右侧滚动位置，右侧滚动时根据偏移反选侧栏项。

```html
<view class="sidebar-demo">
  <wd-sidebar v-model="active" @change="handleChange">
    <wd-sidebar-item :value="0" label="分类一" />
    <wd-sidebar-item :value="1" label="分类二" />
    <wd-sidebar-item :value="2" label="分类三" />
  </wd-sidebar>
  <scroll-view
    direction="vertical"
    :scroll-top="scrollTop"
    @scroll="handleScroll"
  >
    <view v-for="group in groups" :key="group.title">
      <text>{{ group.title }}</text>
    </view>
  </scroll-view>
</view>
```

### 切换页面用法

侧边栏也可以作为目录，右侧内容区随当前值切换。

```html
<view class="sidebar-demo">
  <wd-sidebar v-model="active">
    <wd-sidebar-item
      v-for="(item, index) in groups"
      :key="item.title"
      :value="index"
      :label="item.label"
      :icon="item.icon"
    />
  </wd-sidebar>
  <view class="content">
    <text>{{ groups[active].title }}</text>
  </view>
</view>
```

### 自定义图标

设置 `icon` 使用内置图标名或图标组件支持的图片路径。

```html
<wd-sidebar v-model="active">
  <wd-sidebar-item :value="0" label="点赞" icon="thumb-up" />
  <wd-sidebar-item :value="1" label="二维码" icon="qrcode" />
  <wd-sidebar-item :value="2" label="位置" icon="location" />
</wd-sidebar>
```

## Sidebar Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 当前激活项的值 | `number \| string` | `0` |
| before-change | 切换前同步或异步确认 | `SidebarBeforeChange` | - |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Sidebar Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| change | 切换完成后触发 | `{ value, label }` |
| update:modelValue | 切换完成后触发 | `value: number \| string` |

## Sidebar Slots

| name | 说明 |
| --- | --- |
| default | `wd-sidebar-item` 列表 |

## SidebarItem Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| label | 当前选项标题 | `string` | 必填 |
| value | 当前选项值，唯一标识 | `number \| string` | 必填 |
| badge | 徽标显示值 | `number \| string` | - |
| badge-props | 透传给 Badge 的属性；显式 `badge`、`is-dot`、`max` 优先 | `Partial<BadgeProps>` | - |
| icon | 图标名称或图片路径 | `string` | - |
| icon-prefix | API 兼容参数；X 版 Icon 暂不支持，当前不产生视觉效果 | `string` | - |
| css-icon | API 兼容参数；X 版 Icon 暂不支持，当前不产生视觉效果 | `boolean \| string` | `false` |
| is-dot | 是否显示点状徽标；未传时不覆盖 `badge-props` | `boolean` | - |
| max | 徽标最大值；未设置时依次读取 `badge-props.max` 和 `99` | `number` | - |
| disabled | 是否禁用当前选项 | `boolean` | `false` |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## SidebarItem Slots

| name | 说明 |
| --- | --- |
| icon | 自定义图标内容 |

## 平台说明

相邻项的圆角依赖当前平台可查询的实际成员顺序。顺序暂时不可用时，组件保留选中、禁用和事件能力，并暂停邻接圆角。`wd-sidebar-item` 当前只渲染 `icon`；`icon-prefix` 与 `css-icon` 只为兼容旧 API 保留，X 版 Icon 暂不支持对应能力。长列表需要固定在页面中时，请给 `wd-sidebar` 的父容器设置明确高度。

## Sidebar 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |

## SidebarItem 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |

[返回 X 版安装指南](/x/guide/quick-use)
