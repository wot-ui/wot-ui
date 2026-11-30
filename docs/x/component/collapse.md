---
demoUrl: /x/demo/index.html#/pages/collapse/index
---

# Collapse 折叠面板

将一组内容放置在多个折叠面板中，点击面板标题可展开或收起内容。

## 组件类型

### 基本使用

`v-model` 用于受控展开状态。普通折叠绑定 `string[]`，手风琴模式绑定 `string`，查看更多模式绑定 `boolean`。不绑定 `v-model` 时使用组件内部状态。

```html
<wd-collapse v-model="value">
  <wd-collapse-item title="标签1" name="item1">这是一条简单的示例文字。</wd-collapse-item>
  <wd-collapse-item title="标签2" name="item2">这是一条简单的示例文字。</wd-collapse-item>
</wd-collapse>
```

```ts
import { ref } from 'vue'

const value = ref<string[]>(['item1'])
```

### 批量切换

通过 Collapse 实例方法 `toggleAll` 展开、收起或反转全部面板。

```html
<wd-collapse ref="collapseRef" v-model="value">...</wd-collapse>
<wd-button @click="collapseRef?.toggleAll(true)">全部展开</wd-button>
```

```ts
import { ref } from 'vue'
import type { CollapseInstance } from '@/uni_modules/wot-ui-x/components/wd-collapse/types'

const collapseRef = ref<CollapseInstance | null>(null)
```

## 组件状态

### 禁用

设置 `wd-collapse-item` 的 `disabled` 禁用单个面板。

```html
<wd-collapse v-model="value">
  <wd-collapse-item title="标签1" name="item1">这是一条简单的示例文字。</wd-collapse-item>
  <wd-collapse-item title="标签2" name="item2" disabled>这是一条简单的示例文字。</wd-collapse-item>
</wd-collapse>
```

### 异步展开

设置 `before-expend` 后，在用户主动展开面板前执行拦截。返回 `false`、抛出错误或 Promise 拒绝时阻止展开。外部绑定值变化不会调用该钩子。

```html
<wd-collapse v-model="value">
  <wd-collapse-item
    v-for="item in itemList"
    :key="item.name"
    :title="item.title"
    :name="item.name"
    :before-expend="beforeExpand"
  >
    {{ item.body }}
  </wd-collapse-item>
</wd-collapse>
```

```ts
function beforeExpand(name: string): Promise<boolean> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(Boolean(name)), 500)
  })
}
```

## 组件变体

### 非受控模式

不传 `v-model` 时，组件在内部维护展开状态。

```html
<wd-collapse>
  <wd-collapse-item title="标签1" name="item1">这是一条简单的示例文字。</wd-collapse-item>
  <wd-collapse-item title="标签2" name="item2">这是一条简单的示例文字。</wd-collapse-item>
</wd-collapse>
```

### 手风琴

设置 `accordion` 后同一时刻仅展开一个面板，绑定值为当前面板的 `name`。

```html
<wd-collapse v-model="value" accordion>
  <wd-collapse-item title="标签1" name="item1">这是一条简单的示例文字。</wd-collapse-item>
  <wd-collapse-item title="标签2" name="item2">这是一条简单的示例文字。</wd-collapse-item>
  <wd-collapse-item title="标签3" name="item3">这是一条简单的示例文字。</wd-collapse-item>
</wd-collapse>
```

```ts
import { ref } from 'vue'

const value = ref('item1')
```

### 查看更多

设置 `viewmore` 后可折叠长文本，`line-num` 控制收起状态下显示的行数。行数裁剪依赖当前主题行高是 `px` 值；行高使用其他单位时会完整显示内容，避免错误截断。

```html
<wd-collapse v-model="expanded" viewmore :line-num="3">
  这是一条较长的示例文字。这是一条较长的示例文字。这是一条较长的示例文字。
</wd-collapse>
```

```ts
import { ref } from 'vue'

const expanded = ref(false)
```

## 组件样式

### 自定义标题

`title` 插槽提供 `expanded`、`disabled`、`isFirst` 作用域参数。

```html
<wd-collapse v-model="value">
  <wd-collapse-item name="item1">
    <template #title="{ expanded, disabled, isFirst }">
      <view class="collapse-title">
        <text>{{ isFirst ? '首项' : '自定义标题' }}</text>
        <text>{{ disabled ? '已禁用' : expanded ? '展开' : '收起' }}</text>
      </view>
    </template>
    这是一条简单的示例文字。
  </wd-collapse-item>
</wd-collapse>
```

### 查看更多插槽

查看更多模式设置 `use-more-slot` 后，可通过 `more` 插槽替换默认展开按钮。

```html
<wd-collapse
  v-model="expanded"
  viewmore
  use-more-slot
  custom-more-slot-class="collapse-more"
>
  这是一条较长的示例文字。
  <template #more>
    <text>显示全部</text>
  </template>
</wd-collapse>
```

## 特殊样式

### 嵌套使用

Collapse 可嵌套。内容容器默认带有内边距，嵌套时可通过 `custom-body-style` 或 `custom-body-class` 调整。

```html
<wd-collapse v-model="rootValue">
  <wd-collapse-item
    v-for="item in 3"
    :key="item"
    :name="String(item)"
    :title="`标签${item}`"
    custom-body-style="padding: 0px;"
  >
    <wd-collapse :model-value="childValues[item - 1]" @update:model-value="childValues[item - 1] = $event">
      <wd-collapse-item
        v-for="child in children"
        :key="child.name"
        :name="child.name"
        :title="child.title"
      >
        {{ child.body }}
      </wd-collapse-item>
    </wd-collapse>
  </wd-collapse-item>
</wd-collapse>
```

## Collapse Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| v-model | 绑定值。普通模式为 `string[]`，手风琴模式为 `string`，查看更多模式为 `boolean`；不传时使用内部状态 | `CollapseValue` | - |
| accordion | 是否开启手风琴模式 | `boolean` | `false` |
| viewmore | 是否开启查看更多模式 | `boolean` | `false` |
| use-more-slot | 查看更多模式下是否使用 `more` 插槽 | `boolean` | `false` |
| line-num | 查看更多模式收起状态显示的行数，必须大于 `0` | `number` | `2` |
| custom-more-slot-class | `more` 插槽外部样式类 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Collapse Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 展开状态变化时触发，用于 `v-model`；模板中也可使用 kebab-case 监听 | `CollapseValue` |
| change | 展开状态变化时触发，位于 `update:modelValue` 之后 | `{ value: CollapseValue }` |

## Collapse Slots

| 名称 | 说明 |
| --- | --- |
| default | 普通模式的面板列表，或查看更多模式的内容 |
| more | 查看更多模式下替换默认展开按钮，需设置 `use-more-slot` |

## Collapse Methods

| 方法名 | 说明 | 参数 |
| --- | --- | --- |
| toggleAll | 切换全部面板。传 `true` 全部展开，传 `false` 全部收起，不传则反转当前状态；手风琴模式或成员顺序不可用时为空操作 | `options?: CollapseToggleAllOptions` |

### CollapseToggleAllOptions

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| expanded | `true` 展开全部，`false` 收起全部 | `boolean` | - |
| skipDisabled | 是否跳过禁用项并保留禁用项当前状态 | `boolean` | `false` |

## CollapseItem Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| name | 面板唯一标识符，必填 | `string` | - |
| title | 标题文字；`title` 插槽存在时插槽优先 | `string` | `''` |
| disabled | 是否禁用该面板 | `boolean` | `false` |
| before-expend | 展开前拦截函数，接收 `name`，返回布尔值或布尔 Promise | `CollapseItemBeforeExpand` | - |
| border | 是否显示面板边框 | `boolean` | `true` |
| custom-body-class | 内容容器外部样式类 | `string` | `''` |
| custom-body-style | 内容容器自定义样式 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

### CollapseItemBeforeExpand

```ts
type CollapseItemBeforeExpand = (name: string) => boolean | Promise<boolean>
```

## CollapseItem Events

CollapseItem 未声明公开事件。

## CollapseItem Slots

| 名称 | 说明 | 作用域 |
| --- | --- | --- |
| title | 自定义标题区域 | `{ expanded: boolean; disabled: boolean; isFirst: boolean }` |
| default | 折叠面板内容 | - |

## CollapseItem Methods

| 方法名 | 说明 | 参数 |
| --- | --- | --- |
| getExpanded | 获取当前实际展开状态，返回 `boolean` | - |
| updateExpand | 按当前绑定值重新同步展开状态，返回 `Promise<void>`；`useBeforeExpand` 控制是否执行展开前钩子 | `useBeforeExpand?: boolean` |
