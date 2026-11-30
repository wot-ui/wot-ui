---
demoUrl: /x/demo/index.html#/pages/loadmore/index
---

# LoadMore

Displays loading, finished, and failed states at the bottom of a list. The page manages the state according to each request result.

## Basic Usage

Place `wd-loadmore` at the bottom of the list and select the current prompt with `state`. When `state` is omitted or invalid, no state content is rendered.

```vue
<wd-loadmore state="loading" />
<wd-loadmore state="finished" />
<wd-loadmore state="error" />
```

## Custom Text

Set state text with `loading-text`, `finished-text`, and `error-text`. The slot with the same name as the current state replaces the entire prompt area.

```vue
<wd-loadmore state="loading" loading-text="Loading messages" />
<wd-loadmore state="finished" finished-text="All messages loaded" />
<wd-loadmore state="error" error-text="Messages are temporarily unavailable" />
```

## Click to Continue Loading

When `state` is `error`, clicking the component area emits `reload`. During a retry, the page should change the state to `loading` and update it again after the request completes. Content in a custom error slot also uses the component area's click behavior.

```vue
<wd-loadmore :state="state" @reload="retry" />
```

## Application Implementation

For page scrolling, start paginated requests in `onReachBottom`. For a vertical `scroll-view`, listen to `scrolltolower`. The complete example uses `scrolltolower` and simulates a failed first request for the last page. After the user retries, it displays the finished state. Write the loading state as soon as a request starts to prevent repeated bottom events or clicks from starting concurrent requests.

```vue
<scroll-view direction="vertical" class="message-list" @scrolltolower="loadNextPage">
  <view v-for="index in itemCount" :key="index">
    <text>List item {{ index }}</text>
  </view>
  <wd-loadmore :state="state" @reload="retry" />
</scroll-view>
```

Give the scroll container a height or let it fill the available space in its parent layout. When more pages remain, clear `state` and wait for the next lower-edge event. After every page has loaded, set `state` to `finished`.

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| state | Loading state. Optional values are `loading`, `finished`, and `error`. Omitting it or passing another value hides the state content | `LoadMoreState` | `undefined` |
| loading-text | Loading prompt | `string` | Current locale `Loading...` |
| finished-text | Finished prompt | `string` | Current locale `Finished loading` |
| error-text | Failure prompt. The error state also displays the locale's independent retry prompt (`Refresh` in English) | `string` | Current locale `Failed to load...` |
| loading-props | Property configuration for the internal `wd-loading` component | `Partial<LoadingProps>` | `undefined` |
| custom-class | Custom class name for the root node | `string` | `''` |
| custom-style | Inline style for the root node | `string` | `''` |

An empty string passed to one of the three text properties uses the built-in text for the current locale.

#### LoadingProps

Supports `type`, `color`, `size`, `direction`, `text`, `customClass`, `customStyle`, and `customSpinnerClass`. When `size` is omitted, the LoadMore indicator size is used. See [Loading Attributes](/en-US/x/component/loading#attributes) for the field definitions.

## Slots

| Name | Description |
| --- | --- |
| loading | Replaces the loading content |
| finished | Replaces the finished content |
| error | Replaces the failure content |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| reload | Emitted when the component area is clicked while `state` is `error` | None |

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root node style class |
