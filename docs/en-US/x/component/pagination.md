---
demoUrl: /x/demo/index.html#/pages/pagination/index
---

# Pagination

Use Pagination to divide large data sets. It is controlled through `v-model`, which updates the current page, and emits `change` when the user navigates.

## Component Types

### Basic Usage

Bind the current page with `v-model`, and calculate the page count from `total` and `page-size`. When `total` is a finite positive number, the result of `total / page-size` takes precedence.

```html
<wd-pagination v-model="page" :total="190" @change="handleChange" />
```

```ts
const page = ref(1)

function handleChange({ value }: { value: number }) {
  console.log(value)
}
```

You can also set the total number of pages directly with `total-page`.

```html
<wd-pagination v-model="page" :total-page="8" />
```

## Component Variants

### Button Style

`button-variant` is passed through to the internal `wd-button` and supports `base`, `plain`, `dashed`, `soft`, `subtle`, and `text`.

```html
<wd-pagination v-model="page" :total="190" button-variant="plain" />
<wd-pagination v-model="page" :total="190" button-variant="dashed" />
<wd-pagination v-model="page" :total="190" button-variant="base" />
```

### Icon

Enable `show-icon` to use icons for the previous and next page actions instead of text.

```html
<wd-pagination v-model="page" :total="19" show-icon />
```

### Text Hint

Enable `show-message` to display the current page and page size. The total item count is also displayed only when `total` is truthy.

```html
<wd-pagination
  v-model="page"
  :total="160"
  :page-size="20"
  show-icon
  show-message
/>
```

## Content Forms

### Custom Slots

The `prev`, `size`, `next`, and `message` slots always provide `modelValue`, `totalPageNum`, `total`, and `pageSize`. The `message` slot is rendered only when `show-message` is `true`.

The custom paging buttons update the parent's `page` directly, so Pagination does not emit `change` or `update:modelValue`. To fetch data on page changes, make the request in the custom button handler or watch the page number in the parent.

```html
<wd-pagination v-model="page" :total="190" show-message>
  <template #prev="{ modelValue }">
    <wd-button
      :disabled="modelValue <= 1"
      size="small"
      type="danger"
      text="Previous"
      @click="page -= 1"
    />
  </template>
  <template #next="{ modelValue, totalPageNum }">
    <wd-button
      :disabled="modelValue >= totalPageNum"
      size="small"
      type="danger"
      text="Next"
      @click="page += 1"
    />
  </template>
  <template #size="{ modelValue, totalPageNum }">
    <view class="custom-size">
      <text>{{ modelValue }}</text>
      <text>/</text>
      <text>{{ totalPageNum }}</text>
    </view>
  </template>
  <template #message="{ total }">
    <view>Page {{ page }} of {{ total }} items</view>
  </template>
</wd-pagination>
```

## Component States

### Hide When There Is One Page

When `total-page` or the calculated page count is exactly `1`, `hide-if-one-page` hides the entire component. A page count of `0` does not hide it.

```html
<wd-pagination
  v-model="page"
  :total-page="1"
  hide-if-one-page
/>
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Current page | `number` | Required |
| total-page | Total number of pages, rounded down. A finite positive `total` overrides it, and other invalid values produce `0` pages | `number` | `1` |
| total | Total number of items. Only finite positive values participate in page-count calculation, and the total count is displayed only when this value is truthy | `number` | `0` |
| page-size | Number of items per page. Non-finite values or values less than or equal to `0` produce `0` pages | `number` | `10` |
| prev-text | Previous-page button text. An empty string falls back to the built-in text | `string` | - |
| next-text | Next-page button text. An empty string falls back to the built-in text | `string` | - |
| show-icon | Whether to use icons instead of page-navigation text | `boolean` | `false` |
| show-message | Whether to show the text hint | `boolean` | `false` |
| button-variant | Style of the page-navigation buttons | `ButtonVariant` | `'text'` |
| hide-if-one-page | Whether to hide the component when the total page count is exactly `1` | `boolean` | `false` |
| custom-class | Custom class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| change | Emitted when a built-in button requests a valid page, before `update:modelValue` | `{ value: number }` |
| update:modelValue | Emitted when a built-in button requests a valid page | `value: number` |

## Slots

| Name | Description | Parameters |
| --- | --- | --- |
| prev | Custom previous-page button | `PaginationSlotScope` |
| size | Custom page-number area | `PaginationSlotScope` |
| next | Custom next-page button | `PaginationSlotScope` |
| message | Custom footer hint. Rendered only when `show-message` is enabled | `PaginationSlotScope` |

## Platform Notes

The component does not modify the current page internally. Listen for `change` or use `v-model` to update the parent page value. Otherwise, the display remains at the value supplied by the parent.

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Style class for the root node |

[Back to the uni-app x installation guide](/en-US/x/guide/quick-use)
