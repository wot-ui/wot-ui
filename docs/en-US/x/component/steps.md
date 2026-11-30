---
demoUrl: /x/demo/index.html#/pages/steps/index
---

# Steps

Steps guides users through a flow or displays their current position in that flow.

## Component Types

### Basic Usage

`active` is the index of the current active step.

```html
<wd-steps :active="0">
  <wd-step />
  <wd-step />
  <wd-step />
</wd-steps>
```

### Title and Description

Use `title` and `description` to set the title and description of each step.

```html
<wd-steps :active="active" align-center>
  <wd-step title="Step 1" description="Create an account" />
  <wd-step title="Step 2" description="Sign in and link a phone number" />
  <wd-step title="Step 3" description="Complete your profile" />
</wd-steps>
<wd-button size="small" text="Next" @click="nextStep" />
```

```ts
import { ref } from 'vue'

const active = ref(0)

function nextStep() {
  active.value += 1
}
```

### Custom Icon

Use `icon` on Step to set an icon. When the parent enables `dot`, the dot indicator takes precedence over both the `icon` property and the `icon` slot.

```html
<wd-steps :active="1" align-center>
  <wd-step icon="settings" />
  <wd-step icon="list" />
  <wd-step icon="clock-circle" />
</wd-steps>
```

## Component States

### Modify Status

Use `status` on Step to explicitly override the status derived from `active`.

```html
<wd-steps :active="1" align-center>
  <wd-step title="Link phone" />
  <wd-step title="Relink phone" status="error" />
  <wd-step title="Step 3" />
</wd-steps>
```

## Component Styles

### Horizontal Center

Enable `align-center` to center indicators and text in horizontal steps.

```html
<wd-steps :active="0" align-center>
  <wd-step />
  <wd-step />
  <wd-step />
</wd-steps>
```

### Custom Spacing

Set `space` to a string with a unit. In horizontal layouts this value is used as each step's width, and in vertical layouts it is used as the height.

```html
<wd-steps :active="1" align-center space="120px">
  <wd-step title="Step 1" />
  <wd-step title="Step 2" />
  <wd-step title="Step 3" />
</wd-steps>

<wd-steps :active="1" vertical space="80px">
  <wd-step title="Step 1" description="Vertical spacing controls height" />
  <wd-step title="Step 2" description="Vertical spacing controls height" />
  <wd-step title="Step 3" description="Vertical spacing controls height" />
</wd-steps>
```

## Layout Capabilities

### Vertical Steps

Enable `vertical` to display steps vertically.

```html
<wd-steps :active="1" vertical>
  <wd-step description="Create an account" />
  <wd-step description="Sign in and link a phone number" />
  <wd-step description="Complete your profile" />
</wd-steps>
```

## Special Styles

### Dot Steps

Enable `dot` to use dot indicators.

```html
<wd-steps :active="1" align-center dot>
  <wd-step title="Step 1" description="Create an account" />
  <wd-step title="Step 2" description="Sign in and link a phone number" />
  <wd-step title="Step 3" description="Complete your profile" />
</wd-steps>
```

### Controllable Dot Steps

Dot steps are also controlled by the external `active` value.

```html
<wd-steps :active="dotActive" align-center dot>
  <wd-step title="Step 1" description="Create an account" />
  <wd-step title="Step 2" description="Sign in and link a phone number" />
  <wd-step title="Step 3" description="Complete your profile" />
</wd-steps>
<wd-button size="small" text="Next" @click="nextDotStep" />
```

```ts
import { ref } from 'vue'

const dotActive = ref(0)

function nextDotStep() {
  dotActive.value = (dotActive.value + 1) % 4
}
```

### Vertical Dot Steps

`vertical` and `dot` can be used together.

```html
<wd-steps :active="1" vertical dot>
  <wd-step description="Create an account" />
  <wd-step description="Sign in and link a phone number" />
  <wd-step description="Complete your profile" />
</wd-steps>
```

### Named Slots

Step supports the `icon`, `title`, and `description` named slots, which replace the corresponding default content.

```html
<wd-steps :active="1" align-center>
  <wd-step>
    <template #icon>
      <wd-icon name="star" size="18" color="#6750a4" />
    </template>
    <template #title>
      <text class="step-title">Title slot</text>
    </template>
    <template #description>
      <text class="step-description">Description slot</text>
    </template>
  </wd-step>
  <wd-step title="Icon property" icon="settings" />
  <wd-step title="Default index" />
</wd-steps>
```

## Steps Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| active | Index of the current active step. When outside the valid range, subsequent step states use actual numeric comparison. | `number` | `0` |
| vertical | Whether to display vertically | `boolean` | `false` |
| dot | Whether to use dot steps | `boolean` | `false` |
| space | Step size. Used as width in horizontal layouts and height in vertical layouts. The string is used as a CSS value unchanged. | `string` | `''` |
| align-center | Whether to center horizontally. Applies only to horizontal steps. | `boolean` | `false` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Steps Events

Steps does not declare public events.

## Steps Slots

| Name | Description |
| --- | --- |
| default | Step list |

## Steps Methods

Steps does not expose public instance methods.

## Step Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| title | Step title. When omitted, default text is displayed according to the status. | `string` | - |
| description | Step description | `string` | - |
| icon | Step icon. It has no effect when the parent `dot` is `true`. | `string` | - |
| status | Step status. Valid values are `finished`, `process`, `error`, and `wait`. Overrides the status derived from `active`. | `StepStatus` | - |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Step Events

Step does not declare public events.

## Step Slots

| Name | Description |
| --- | --- |
| icon | Custom step icon. Has no effect when the parent `dot` is `true`. |
| title | Custom step title |
| description | Custom step description |

## Step Methods

Step does not expose public instance methods.
