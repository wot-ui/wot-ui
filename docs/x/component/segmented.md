---
demoUrl: /x/demo/index.html#/pages/segmented/index
---

# Segmented 分段器

分段器用于展示多个选项，并允许用户选择其中一个选项。

## 何时使用

- 在少量互斥选项之间切换。
- 切换选项时联动更新关联区域内容。

## 组件类型

### 基本用法

通过 `options` 设置选项，通过 `v-model:value` 绑定当前值。

```html
<wd-segmented :options="options" v-model:value="current" />
```

```ts
const options = ['评论', '点赞', '贡献', '打赏']
const current = ref('评论')
```

当绑定值不在选项中且选项非空时，组件会回退到第一项，并派发 `update:value` 和 `change`。`options` 可以为空，此时没有选中项；重新填充有效选项后会再次定位当前值。

## 组件状态

### 禁用整个分段器

```html
<wd-segmented
  :options="options"
  v-model:value="current"
  disabled
/>
```

### 禁用单个选项

对象选项支持 `disabled`。外部绑定值仍可以指向禁用项，用户点击不会改变选中值。

```html
<wd-segmented :options="options" v-model:value="current" />
```

```ts
const options: SegmentedOption[] = [
  { value: '评论' },
  { value: '点赞', disabled: true },
  { value: '贡献' }
]
```

## 组件变体

### 轮廓主题

`theme` 支持 `card` 和 `outline`。

```html
<wd-segmented
  :options="options"
  v-model:value="current"
  theme="outline"
/>
```

## 组件样式

### 自定义标签

`label` 插槽接收当前选项。对象选项中的 `payload` 会原样传入插槽，适合展示头像或其他业务数据。

```html
<wd-segmented :options="options" v-model:value="current">
  <template #label="{ option }">
    <view class="section-slot">
      <image class="avatar" :src="option.payload.avatar" />
      <text class="name">{{ option.value }}</text>
    </view>
  </template>
</wd-segmented>
```

## 特殊样式

### 切换振动

设置 `vibrate-short` 后，绑定值变化时调用短振动。平台没有该能力或调用失败时，选择结果仍正常更新。

```html
<wd-segmented
  :options="options"
  v-model:value="current"
  vibrate-short
/>
```

### 在弹窗中使用

弹层完成进入动画后，可以调用 `updateActiveStyle` 重新测量滑块位置。

```html
<wd-popup v-model="show" position="bottom" @after-enter="handlePopupShow">
  <wd-segmented
    ref="segmentedRef"
    :options="options"
    v-model:value="current"
  />
</wd-popup>
```

```ts
const segmentedRef = ref<SegmentedInstance | null>(null)

function handlePopupShow() {
  segmentedRef.value?.updateActiveStyle()
}
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| value / v-model:value | 当前选中的值 | `string \| number` | 必填 |
| options | 选项集合 | `string[] \| number[] \| SegmentedOption[]` | 必填，运行时默认 `[]` |
| disabled | 是否禁用整个分段器 | `boolean` | `false` |
| theme | 主题样式，可选 `card`、`outline` | `SegmentedTheme` | `'card'` |
| vibrate-short | 当前值变化时是否触发短振动 | `boolean` | `false` |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

### SegmentedOption

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| value | 选项值 | `string \| number` | - |
| disabled | 是否禁用该选项 | `boolean` | `false` |
| payload | 附加数据，原样传递给插槽和事件 | `any` | - |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| change | 可用选项切换且值发生变化时触发 | `SegmentedOption \| { value }` |
| click | 点击可用选项时触发 | `SegmentedOption \| { value }` |
| update:value | 当前值变化时触发 | `string \| number` |

## Methods

| 方法名 | 说明 | 参数 |
| --- | --- | --- |
| updateActiveStyle | 重新测量当前选中项并更新滑块位置 | `(animation?: boolean) => void`，`animation` 默认 `true` |

## Slots

| name | 说明 | 参数 |
| --- | --- | --- |
| label | 选项标签内容 | `{ option: SegmentedOption }` |

## 平台说明

当选项数量或容器尺寸发生运行时变化时，组件不持续轮询布局。弹层打开、容器尺寸切换等场景可以调用 `updateActiveStyle` 显式重测。

[返回 X 版安装指南](/x/guide/quick-use)
