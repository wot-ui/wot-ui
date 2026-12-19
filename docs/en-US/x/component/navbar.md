---
demoUrl: /x/demo/index.html#/pages/navbar/index
---

# Navbar

Navbar provides page navigation and is commonly placed at the top of a page. Set the title with `title` and configure actions through the left and right slots or text properties.

## Component Type

### Basic Usage

```html
<wd-navbar title="Title" />
```

### Return to Previous Page

Set `left-arrow` and `left-text`, and handle navigation through `click-left`.

```html
<wd-navbar title="Title" left-text="Back" left-arrow @click-left="handleClickLeft" />
```

### Right Button

Set `right-text` and respond to the right-side action through `click-right`.

```html
<wd-navbar
  title="Title"
  left-text="Back"
  left-arrow
  right-text="Action"
  @click-left="handleClickLeft"
  @click-right="handleClickRight"
/>
```

## Component State

### Disabled Buttons

`left-disabled` and `right-disabled` reduce the opacity of the corresponding area and prevent event emission.

```html
<wd-navbar
  title="Title"
  left-text="Back"
  right-text="Action"
  left-arrow
  left-disabled
  right-disabled
/>
```

## Component Style

### Fixed at Top

Set both `fixed` and `placeholder` to fix the navbar at the top while preserving equal-height space in its original location. `safe-area-inset-top` adapts the top safe area and counts the status bar height only once.

```html
<wd-navbar
  fixed
  placeholder
  title="Navbar"
  left-arrow
  safe-area-inset-top
/>
```

When `fixed` is `true`, the component reserves space for right-side content in environments where system capsule information is available. Plain title text stays centered across the full bar and narrows to avoid side actions. Custom `title` slot content, such as a search field, fills the available space between the actions as their widths change.

## Content Form

### Use Slots

The `left`, `title`, and `right` slots replace their corresponding areas. When a slot is detected, the text configured for the same area is not rendered.

```html
<wd-navbar title="Title">
  <template #left>
    <wd-icon name="left" :size="24" />
  </template>
  <template #right>
    <wd-icon name="search-line" :size="18" />
  </template>
</wd-navbar>
```

### Capsule Style

The `capsule` slot takes precedence over the `left` slot. Use `wd-navbar-capsule` to provide back and back-home actions.

```html
<wd-navbar title="Title">
  <template #capsule>
    <wd-navbar-capsule @back="handleBack" @back-home="handleBackHome" />
  </template>
</wd-navbar>
```

### With Search Bar

Place a search component in the `title` slot. The X native styles do not depend on deep selectors, so public Search tokens can be adjusted through `wd-config-provider`.

```html
<wd-navbar left-text="Back" left-arrow>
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

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| title | Title text. Replaced by `title` slot content when present | `string` | - |
| left-text | Left text. Not rendered when a `capsule` or `left` slot is present | `string` | - |
| right-text | Right text. Not rendered when a `right` slot is present | `string` | - |
| left-arrow | Whether to display the leading arrow | `boolean` | `false` |
| bordered | Whether to display the bottom border | `boolean` | `false` |
| fixed | Whether to fix the navbar at the top | `boolean` | `false` |
| placeholder | Whether to generate equal-height space when fixed at the top | `boolean` | `false` |
| z-index | Fixed navbar stacking level | `number` | Theme default `10` |
| safe-area-inset-top | Whether to adapt the top safe area | `boolean` | `false` |
| left-disabled | Whether to disable the left button | `boolean` | `false` |
| right-disabled | Whether to disable the right button | `boolean` | `false` |
| custom-class | Root node custom class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| click-left | Triggered when the left area is clicked. Not triggered while disabled | - |
| click-right | Triggered when the right area is clicked. Not triggered while disabled | - |

## Slots

| Name | Description |
| --- | --- |
| capsule | Custom capsule. Takes precedence over `left` when present |
| left | Left content |
| title | Title content |
| right | Right content |

## NavbarCapsule Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| custom-class | Root node custom class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## NavbarCapsule Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| back | Triggered when the back button is clicked | - |
| back-home | Triggered when the home button is clicked | - |

## Platform Notes

The component emits capsule button events only. The consuming page handles routing. Call `uni.navigateBack` to go back, and use a home route that exists in the current project to return home.

[Return to the X installation guide](/en-US/x/guide/quick-use)
