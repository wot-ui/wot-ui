---
demoUrl: /x/demo/index.html#/pages/tabbar/index
---

# Tabbar 标签栏

底部导航栏，用于在多个页面或内容区域之间切换。`wd-tabbar` 负责受控选中状态，`wd-tabbar-item` 负责标签内容和徽标。

## 组件类型

### 基础用法

`v-model` 绑定选中标签的索引值或名称。

在 `wd-tabbar-item` 上设置 `active-icon`，选中时即可切换图标。`#icon` 插槽优先于两个图标属性，默认插槽会替换整个标签内容。

```html
<wd-tabbar v-model="tabbar">
  <wd-tabbar-item title="首页" icon="home" active-icon="home-fill" />
  <wd-tabbar-item title="分类" icon="store" />
  <wd-tabbar-item title="我的" icon="user" />
</wd-tabbar>
```

### 通过名称匹配

为子项设置 `name` 后，使用相同的字符串或数字匹配选中项。`0` 与 `'0'` 按严格相等处理。

```html
<wd-tabbar v-model="tabbar">
  <wd-tabbar-item name="home" title="首页" icon="home" />
  <wd-tabbar-item name="cart" title="分类" icon="store" />
  <wd-tabbar-item name="user" title="我的" icon="user" />
</wd-tabbar>
```

未设置 `name` 的子项使用平台可查询的实际渲染顺序作为索引。顺序尚未就绪时，无名子项不会提前使用注册顺序猜测索引。跨平台使用时，推荐为每个子项显式设置唯一的 `name`。

## 组件状态

### 徽标提示

通过 `value` 显示徽标，通过 `is-dot` 显示点状徽标，通过 `max` 控制数字最大值。

```html
<wd-tabbar v-model="tabbar">
  <wd-tabbar-item is-dot :value="2" title="点状" icon="home" />
  <wd-tabbar-item :value="30" title="我的" icon="user" />
  <wd-tabbar-item :value="200" title="最大值" icon="user" />
</wd-tabbar>
```

## 组件变体

### 悬浮标签栏

设置 `shape="round"` 使用悬浮样式。

```html
<wd-tabbar v-model="tabbar" shape="round">
  <wd-tabbar-item title="首页" icon="home" />
  <wd-tabbar-item title="分类" icon="store" />
  <wd-tabbar-item title="我的" icon="user" />
</wd-tabbar>
```

## 组件样式

### 自定义图标

使用 `icon` 插槽替换子项图标，插槽参数包含当前项的 `active` 状态。

```html
<wd-tabbar v-model="tabbar">
  <wd-tabbar-item title="首页" icon="home" />
  <wd-tabbar-item title="分类" icon="store">
    <template #icon="{ active }">
      <wd-img round height="40rpx" width="40rpx" src="https://wot-ui.cn/assets/panda.jpg" />
    </template>
  </wd-tabbar-item>
</wd-tabbar>
```

### 自定义颜色

通过 `active-color` 和 `inactive-color` 覆盖父级标签颜色。

```html
<wd-tabbar
  v-model="tabbar"
  active-color="#ee0a24"
  inactive-color="#7d7e80"
>
  <wd-tabbar-item title="首页" icon="home" />
  <wd-tabbar-item title="分类" icon="store" />
  <wd-tabbar-item title="我的" icon="user" />
</wd-tabbar>
```

## 特殊样式

### 监听切换事件

`change` 在切换成功后触发，同时派发 `update:modelValue`。

```html
<wd-tabbar v-model="tabbar" @change="handleChange">
  <wd-tabbar-item title="首页" icon="home" />
  <wd-tabbar-item title="分类" icon="store" />
</wd-tabbar>
```

### 默认插槽

`wd-tabbar-item` 的默认插槽会替换整个徽标、图标和标题区域，适合中间凸起按钮等形态。

```html
<wd-tabbar v-model="tabbar">
  <wd-tabbar-item title="首页" icon="home" />
  <wd-tabbar-item>
    <view class="custom-raised-button">
      <wd-icon name="plus" :size="32" />
    </view>
  </wd-tabbar-item>
  <wd-tabbar-item title="我的" icon="user" />
</wd-tabbar>
```

### 切换前拦截

`before-change` 接收目标值。返回假值（包括未返回值）、拒绝 Promise 或抛出异常时，停止本次切换。返回真值或解析为 `true` 的 Promise 后提交选中并派发事件。

```html
<wd-tabbar v-model="tabbar" :before-change="beforeChange">
  <wd-tabbar-item title="首页" icon="home" />
  <wd-tabbar-item title="分类" icon="store" />
</wd-tabbar>
```

```ts
function beforeChange(value: string | number) {
  return Promise.resolve(value !== 'locked')
}
```

### 固定底部

通过 `fixed` 固定到底部。需要保留布局空间时同时设置 `placeholder`，需要底部安全区时设置 `safe-area-inset-bottom`。

```html
<wd-tabbar
  v-model="tabbar"
  fixed
  bordered
  placeholder
  safe-area-inset-bottom
>
  <wd-tabbar-item title="首页" icon="home" />
  <wd-tabbar-item title="分类" icon="store" />
  <wd-tabbar-item title="我的" icon="user" />
</wd-tabbar>
```

## Tabbar Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 选中标签的索引值或名称 | `number \| string` | `0` |
| fixed | 是否固定在底部 | `boolean` | `false` |
| bordered | 是否显示顶部边框；仅默认形状绘制 | `boolean` | `false` |
| safe-area-inset-bottom | 是否设置底部安全区 | `boolean` | `false` |
| shape | 标签栏形状，可选 `default`、`round` | `TabbarShape` | `'default'` |
| active-color | 激活标签颜色 | `string` | - |
| inactive-color | 未激活标签颜色 | `string` | - |
| placeholder | 固定底部时是否生成等高占位 | `boolean` | `false` |
| z-index | 组件层级 | `number` | 主题默认 `10` |
| before-change | 切换前同步或异步确认 | `TabbarBeforeChange` | - |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Tabbar Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| change | 标签切换成功后触发 | `{ value }` |
| update:modelValue | 标签切换成功后触发 | `value: number \| string` |

## Tabbar Slots

| name | 说明 |
| --- | --- |
| default | `wd-tabbar-item` 列表 |

## TabbarItem Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| title | 标签页标题 | `string` | - |
| name | 唯一标识；未设置时使用实际渲染索引 | `string \| number` | - |
| icon | 图标名称 | `string` | - |
| active-icon | 选中时显示的图标，未传或为空字符串时沿用 `icon` | `string` | - |
| value | 徽标显示值 | `number \| string` | - |
| is-dot | 是否显示点状徽标；默认值也会覆盖 `badge-props` 中的 `isDot` | `boolean` | `false` |
| max | 徽标最大值；未设置时依次读取 `badge-props.max` 和 `99` | `number` | - |
| badge-props | 透传给 Badge 的属性；`value`、`is-dot`、`max` 属性优先 | `Partial<BadgeProps>` | - |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## TabbarItem Slots

| name | 说明 | 参数 |
| --- | --- | --- |
| default | 替换整个标签项内容 | - |
| icon | 自定义图标 | `{ active }` |

## 平台说明

无名子项的索引来自当前平台的实际渲染顺序。微信小程序以注册顺序作为基线，App 和 Web 在查询到完整成员顺序后建立索引。业务依赖稳定标识时，请显式设置 `name`。

## Tabbar 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |

## TabbarItem 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |

[返回 X 版安装指南](/x/guide/quick-use)
