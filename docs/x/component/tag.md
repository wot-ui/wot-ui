---
demoUrl: /x/demo/index.html#/pages/tag/index
---

# Tag 标签

用于标记状态或概括主要内容。

## 组件类型

### 基本用法

通过 `type` 设置不同标签类型。

```html
<wd-tag>标签</wd-tag>
<wd-tag type="primary">常用标签</wd-tag>
<wd-tag type="danger">危险标签</wd-tag>
<wd-tag type="warning">警告标签</wd-tag>
<wd-tag type="success">成功标签</wd-tag>
<wd-tag type="volcano">火山</wd-tag>
<wd-tag type="lightblue">亮蓝</wd-tag>
<wd-tag type="cyan">青色</wd-tag>
<wd-tag type="pink">粉色</wd-tag>
<wd-tag type="purple">紫色</wd-tag>
```

## 组件变体

### 标签尺寸

通过 `size` 设置标签尺寸。未设置时继承 Provider，根级默认为 `default`。

```html
<wd-tag type="primary" size="small">小标签</wd-tag>
<wd-tag type="primary" size="medium">中标签</wd-tag>
<wd-tag type="primary">默认标签</wd-tag>
<wd-tag type="primary" size="large">较大标签</wd-tag>
<wd-tag type="primary" size="extra-large">特大标签</wd-tag>
```

### 浅色标签

设置 `variant="light"`。

```html
<wd-tag variant="light">标签</wd-tag>
<wd-tag type="primary" variant="light">常用标签</wd-tag>
<wd-tag type="danger" variant="light">危险标签</wd-tag>
```

### 镂空标签

设置 `variant="plain"`。

```html
<wd-tag variant="plain">标签</wd-tag>
<wd-tag type="primary" variant="plain">常用标签</wd-tag>
```

### 虚线标签

设置 `variant="dashed"`。`plain` 和 `dashed` 变体下，`bg-color` 用作边框色。

```html
<wd-tag variant="dashed">标签</wd-tag>
<wd-tag type="warning" variant="dashed">警告标签</wd-tag>
```

### 纯文本标签

设置 `variant="text"`。该变体只展示文字与图标，不渲染背景或边框，因此传入 `bg-color` 不会产生可见效果。

```html
<wd-tag variant="text">标签</wd-tag>
<wd-tag type="success" variant="text">成功标签</wd-tag>
```

## 组件样式

### 标记标签

设置 `mark` 生成右上角为直角的标记样式。

```html
<wd-tag mark>标签</wd-tag>
<wd-tag type="primary" mark>常用标签</wd-tag>
```

### 幽灵标记标签

组合 `mark` 与 `variant="plain"`。

```html
<wd-tag mark variant="plain">标签</wd-tag>
<wd-tag type="success" mark variant="plain">成功标签</wd-tag>
```

### 圆角标签

设置 `round` 使用全圆角。

```html
<wd-tag round>标签</wd-tag>
<wd-tag type="primary" round>常用标签</wd-tag>
```

### 设置图标

使用 `icon` 设置左侧图标，或通过 `icon` 插槽自定义；插槽优先于属性。

```html
<wd-tag icon="clock-circle" type="primary" mark>标签</wd-tag>
<wd-tag type="primary" mark>
  <text>插槽</text>
  <template #icon>
    <wd-icon name="thunderbolt" size="12" color="#ffffff" />
  </template>
</wd-tag>
```

### 自定义颜色

通过 `color` 设置文字颜色，通过 `bg-color` 设置背景色。`plain`、`dashed` 变体只把 `bg-color` 用作边框色，`text` 变体忽略 `bg-color`。

```html
<wd-tag color="#0083ff" bg-color="#d0e8ff">标签</wd-tag>
<wd-tag color="#f57f00" bg-color="#f57f00" variant="plain">标签</wd-tag>
```

## 特殊样式

### 可关闭

设置 `closable` 后显示关闭按钮，点击时触发 `close`。组件只上报事件，是否删除由业务维护。

```html
<wd-tag
  v-for="(tag, index) in tags"
  :key="index"
  :type="tag.type"
  closable
  @close="removeTag(index)"
>
  {{ tag.value }}
</wd-tag>
```

```ts
import { ref } from 'vue'

const tags = ref([
  { type: 'default', value: '标签' },
  { type: 'primary', value: '常用' }
])

function removeTag(index: number) {
  tags.value.splice(index, 1)
}
```

### 动态新增

设置 `dynamic` 后点击标签进入输入态，确认时触发 `confirm`，载荷为 `{ value }`。

```html
<wd-tag
  v-for="(tag, index) in dynamicTags"
  :key="index"
  type="primary"
  closable
  @close="removeDynamicTag(index)"
>
  {{ tag }}
</wd-tag>
<wd-tag type="primary" dynamic @confirm="addDynamicTag" />
```

```ts
import { ref } from 'vue'

const dynamicTags = ref(['标签一', '标签二'])

function removeDynamicTag(index: number) {
  dynamicTags.value.splice(index, 1)
}

function addDynamicTag({ value }: { value: string }) {
  if (value) dynamicTags.value.push(value)
}
```

### 自定义新增内容

`add` 插槽可替换新增标签的默认图标和文案。

```html
<wd-tag type="primary" dynamic @confirm="addDynamicTag">
  <template #add>
    <wd-icon name="pushpin" size="12" color="#ffffff" />
    <text class="tag-add-text">自定义</text>
  </template>
</wd-tag>
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| size | 标签尺寸，可选值为 `small`、`medium`、`large`、`extra-large`、`default` | `TagSize` | 继承 Provider，根级为 `default` |
| type | 标签类型，可选值为 `default`、`primary`、`success`、`warning`、`danger`、`volcano`、`lightblue`、`cyan`、`pink`、`purple` | `TagType` | `default` |
| icon | 左侧图标名称；`icon` 插槽存在时插槽优先 | `string` | `''` |
| closable | 是否显示关闭按钮 | `boolean` | `false` |
| dynamic | 是否为动态新增标签 | `boolean` | `false` |
| color | 文字和图标颜色 | `string` | `''` |
| bg-color | 背景色；`plain`、`dashed` 变体中用作边框色，`text` 变体忽略此属性 | `string` | `''` |
| round | 是否使用全圆角 | `boolean` | 继承 Provider，根级为 `false` |
| mark | 是否使用标记样式 | `boolean` | `false` |
| variant | 标签变体，可选值为 `light`、`dark`、`plain`、`dashed`、`text` | `TagVariant` | 继承 Provider，根级为 `dark` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| click | 点击标签时触发 | `unknown` |
| close | 点击关闭按钮时触发 | `unknown` |
| confirm | 动态标签输入确认时触发 | `{ value: string }` |

## Slots

| 名称 | 说明 |
| --- | --- |
| default | 标签内容 |
| icon | 自定义左侧图标，优先于 `icon` 属性 |
| add | 自定义动态新增标签内容 |

## Methods

Tag 未暴露公开实例方法。

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |
