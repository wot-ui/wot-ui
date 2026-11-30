---
demoUrl: /x/demo/index.html#/pages/steps/index
---

# Steps 步骤条

用于引导用户按照流程完成任务，或展示当前所处步骤。

## 组件类型

### 基本用法

`active` 表示当前激活步骤的下标。

```html
<wd-steps :active="0">
  <wd-step />
  <wd-step />
  <wd-step />
</wd-steps>
```

### 标题和描述

通过 `title` 和 `description` 设置每个步骤的标题与描述。

```html
<wd-steps :active="active" align-center>
  <wd-step title="步骤1" description="注册1个账号" />
  <wd-step title="步骤2" description="登录账号并绑定手机" />
  <wd-step title="步骤3" description="完善个人信息" />
</wd-steps>
<wd-button size="small" text="下一步" @click="nextStep" />
```

```ts
import { ref } from 'vue'

const active = ref(0)

function nextStep() {
  active.value += 1
}
```

### 修改图标

通过 Step 的 `icon` 设置图标。父级设置 `dot` 后，点状指示器优先于 `icon` 属性和 `icon` 插槽。

```html
<wd-steps :active="1" align-center>
  <wd-step icon="settings" />
  <wd-step icon="list" />
  <wd-step icon="clock-circle" />
</wd-steps>
```

## 组件状态

### 修改状态

通过 Step 的 `status` 显式覆盖按 `active` 推导的状态。

```html
<wd-steps :active="1" align-center>
  <wd-step title="绑定手机" />
  <wd-step title="重新绑定手机" status="error" />
  <wd-step title="步骤3" />
</wd-steps>
```

## 组件样式

### 水平居中

设置 `align-center` 让横向步骤的指示器和文案居中。

```html
<wd-steps :active="0" align-center>
  <wd-step />
  <wd-step />
  <wd-step />
</wd-steps>
```

### 自定义间距

设置 `space` 为带单位的字符串。横向布局中该值作为每个步骤的宽度，纵向布局中作为高度。

```html
<wd-steps :active="1" align-center space="120px">
  <wd-step title="步骤1" />
  <wd-step title="步骤2" />
  <wd-step title="步骤3" />
</wd-steps>

<wd-steps :active="1" vertical space="80px">
  <wd-step title="步骤1" description="纵向间距作用于高度" />
  <wd-step title="步骤2" description="纵向间距作用于高度" />
  <wd-step title="步骤3" description="纵向间距作用于高度" />
</wd-steps>
```

## 布局能力

### 竖向步骤条

设置 `vertical` 后垂直展示步骤。

```html
<wd-steps :active="1" vertical>
  <wd-step description="注册1个账号" />
  <wd-step description="登录账号并绑定手机" />
  <wd-step description="完善个人信息" />
</wd-steps>
```

## 特殊样式

### 点状步骤条

设置 `dot` 使用点状指示器。

```html
<wd-steps :active="1" align-center dot>
  <wd-step title="步骤1" description="注册1个账号" />
  <wd-step title="步骤2" description="登录账号并绑定手机" />
  <wd-step title="步骤3" description="完善个人信息" />
</wd-steps>
```

### 可控制的点状步骤条

点状步骤条同样由外部 `active` 控制。

```html
<wd-steps :active="dotActive" align-center dot>
  <wd-step title="步骤1" description="注册一个账号" />
  <wd-step title="步骤2" description="登录账号并绑定手机" />
  <wd-step title="步骤3" description="完善个人信息" />
</wd-steps>
<wd-button size="small" text="下一步" @click="nextDotStep" />
```

```ts
import { ref } from 'vue'

const dotActive = ref(0)

function nextDotStep() {
  dotActive.value = (dotActive.value + 1) % 4
}
```

### 竖向点状步骤条

`vertical` 与 `dot` 可以组合使用。

```html
<wd-steps :active="1" vertical dot>
  <wd-step description="注册1个账号" />
  <wd-step description="登录账号并绑定手机" />
  <wd-step description="完善个人信息" />
</wd-steps>
```

### 具名插槽

Step 支持 `icon`、`title`、`description` 三个具名插槽，分别替换对应默认内容。

```html
<wd-steps :active="1" align-center>
  <wd-step>
    <template #icon>
      <wd-icon name="star" size="18" color="#6750a4" />
    </template>
    <template #title>
      <text class="step-title">标题插槽</text>
    </template>
    <template #description>
      <text class="step-description">描述插槽</text>
    </template>
  </wd-step>
  <wd-step title="图标属性" icon="settings" />
  <wd-step title="默认序号" />
</wd-steps>
```

## Steps Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| active | 当前激活步骤下标；不在有效范围内时，后续步骤状态按实际数值比较 | `number` | `0` |
| vertical | 是否垂直展示 | `boolean` | `false` |
| dot | 是否使用点状步骤条 | `boolean` | `false` |
| space | 步骤尺寸。横向作用于宽度，纵向作用于高度，字符串原样作为 CSS 值使用 | `string` | `''` |
| align-center | 是否水平居中，仅对横向步骤条有效 | `boolean` | `false` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Steps Events

Steps 未声明公开事件。

## Steps Slots

| 名称 | 说明 |
| --- | --- |
| default | Step 列表 |

## Steps Methods

Steps 未暴露公开实例方法。

## Step Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| title | 步骤标题；未设置时按当前 locale 和状态显示默认文案 | `string` | - |
| description | 步骤描述 | `string` | - |
| icon | 步骤图标；父级 `dot` 为 `true` 时不生效 | `string` | - |
| status | 步骤状态，可选值为 `finished`、`process`、`error`、`wait`；设置后覆盖由 `active` 推导的状态 | `StepStatus` | - |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Step Events

Step 未声明公开事件。

## Step Slots

| 名称 | 说明 |
| --- | --- |
| icon | 自定义步骤图标；父级 `dot` 为 `true` 时不生效 |
| title | 自定义步骤标题 |
| description | 自定义步骤描述 |

## Step Methods

Step 未暴露公开实例方法。
