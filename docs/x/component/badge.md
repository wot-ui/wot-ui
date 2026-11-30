---
demoUrl: /x/demo/index.html#/pages/badge/index
---

# Badge 徽标

出现在按钮、图标旁的数字或状态标记。

## 组件类型

### 展示消息数量

通过 `value` 展示数字或文本。`type` 控制颜色，可选值为 `primary`、`success`、`warning`、`danger`、`info`。

```html
<wd-badge :value="12">
  <wd-button :round="false" type="info" size="small">评论</wd-button>
</wd-badge>
<wd-badge :value="3" bg-color="green">
  <wd-button :round="false" type="info" size="small">回复</wd-button>
</wd-badge>
<wd-badge :value="1" type="primary">
  <wd-button :round="false" type="info" size="small">评论</wd-button>
</wd-badge>
<wd-badge :value="2" type="warning">
  <wd-button :round="false" type="info" size="small">回复</wd-button>
</wd-badge>
```

## 组件状态

### 点状标注

设置 `is-dot` 后只显示圆点。点状状态优先于 `value` 和 `show-zero`。

```html
<wd-badge is-dot>数据查询</wd-badge>
<wd-badge is-dot>
  <wd-button :round="false" type="info" size="small">回复</wd-button>
</wd-badge>
```

### 显示 0 值

设置 `show-zero` 后，数字 `value` 为 `0` 时仍显示徽标。字符串 `"0"` 本身不是空值，无需 `show-zero` 也会显示。

```html
<wd-badge :value="0" show-zero>
  <wd-button :round="false" type="info" size="small">评论</wd-button>
</wd-badge>
<wd-badge :value="0">
  <wd-button :round="false" type="info" size="small">回复</wd-button>
</wd-badge>
```

## 组件变体

### 徽标形状

通过 `shape` 切换圆形、方形或气泡形状。

```html
<wd-badge :value="12" shape="square">
  <wd-button :round="false" type="info" size="small">方形</wd-button>
</wd-badge>
<wd-badge :value="12" shape="bubble">
  <wd-button :round="false" type="info" size="small">气泡</wd-button>
</wd-badge>
```

## 组件样式

### 最大显示值

通过 `max` 限制数字显示值，超过后显示 `{max}+`。该属性仅对数字 `value` 生效。

```html
<wd-badge :value="200" :max="99">
  <wd-button :round="false" type="info" size="small">评论</wd-button>
</wd-badge>
<wd-badge :value="200" :max="10">
  <wd-button :round="false" type="info" size="small">回复</wd-button>
</wd-badge>
```

### 位置偏移

通过 `top` 和 `right` 调整角标偏移，正值分别向下、向左偏移。数字按 `px` 处理，字符串保留原单位。

```html
<wd-badge :value="8" :top="-4" :right="6">
  <wd-button :round="false" type="info" size="small">偏移</wd-button>
</wd-badge>
```

## 特殊样式

### 描边徽标

设置 `border` 后显示白色描边。

```html
<wd-badge :value="12" border>
  <wd-button :round="false" type="primary" size="small">描边</wd-button>
</wd-badge>
<wd-badge :value="1" border type="primary">
  <wd-button :round="false" type="danger" size="small">描边</wd-button>
</wd-badge>
```

## 内容形态

### 自定义内容

传入字符串 `value` 可展示数字以外的文本。

```html
<wd-badge value="new">
  <wd-button :round="false" type="info" size="small">评论</wd-button>
</wd-badge>
<wd-badge value="hot">
  <wd-button :round="false" type="info" size="small">回复</wd-button>
</wd-badge>
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| value | 显示值，字符串和数字不做等价转换 | `string \| number` | - |
| max | 最大显示值，超过后显示 `{max}+`，仅对数字 `value` 生效 | `number` | - |
| top | 角标纵向偏移，数字按 `px` 处理 | `string \| number` | - |
| right | 角标横向偏移，数字按 `px` 处理 | `string \| number` | - |
| is-dot | 是否显示为点状标注 | `boolean` | `false` |
| hidden | 是否隐藏徽标 | `boolean` | `false` |
| type | 徽标类型，可选值为 `primary`、`success`、`warning`、`danger`、`info` | `BadgeType` | 使用 `danger` 色板 |
| bg-color | 背景颜色，优先于类型背景 | `string` | - |
| show-zero | 数字 `value` 为 `0` 时是否显示；字符串 `"0"` 不受此属性控制 | `boolean` | `false` |
| shape | 徽标形状，可选值为 `circle`、`square`、`bubble` | `BadgeShape` | `circle` |
| border | 是否显示白色描边 | `boolean` | `false` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

Badge 未声明公开事件。

## Slots

| 名称 | 说明 |
| --- | --- |
| default | 徽标包裹的内容；不传入时按独立徽标展示 |

## Methods

Badge 未暴露公开实例方法。
