---
demoUrl: /x/demo/index.html#/pages/loadmore/index
---

# LoadMore

Displays idle more, loading, finished, and failed states at the bottom of a list. The page manages the state according to each request result.

## Basic Usage

Place `wd-loadmore` at the bottom of the list and select the current prompt with `state`. When `state` is omitted or invalid, no state content is rendered.

```vue
<wd-loadmore state="more" />
<wd-loadmore state="more" more-mode="hint" />
<wd-loadmore state="loading" />
<wd-loadmore state="finished" />
<wd-loadmore state="error" />
```

## More State Modes ^($LOWEST_VERSION$)

Explicitly passing `state="more"` indicates that the list is idle and more items remain. Two modes are supported:

- Interactive mode (`more-mode="action"`, default): displays clickable `Load more` and emits `load` once when clicked (also supports `Enter` / `Space` keyboard activation on Web).
- Hint mode (`more-mode="hint"`): displays `Pull up to load more` without responding to clicks or keyboard activation and without emitting `load`. Bottom detection, paginated requests, and deduplication remain the page's responsibility.

```vue
<wd-loadmore state="more" @load="loadNextPage" />
<wd-loadmore state="more" more-mode="hint" />
```

## Custom Text

Set state text with `more-text`, `loading-text`, `finished-text`, and `error-text`. Both modes of `state="more"` can customize text via `more-text` without guessing interaction from text. The slot with the same name as the current state replaces the entire prompt area.

```vue
<wd-loadmore state="more" more-text="Click to load earlier messages" @load="loadNextPage" />
<wd-loadmore state="more" more-mode="hint" more-text="Pull up for message history" />
<wd-loadmore state="loading" loading-text="Loading messages" />
<wd-loadmore state="finished" finished-text="All messages loaded" />
<wd-loadmore state="error" error-text="Messages are temporarily unavailable" />
```

## Click to Continue Loading

When `state` is `more` (and `more-mode` is not `hint`), clicking the component area emits `load`. When `state` is `error`, clicking the component area continues to emit only `reload`. When handling a load or retry, the page should change the state to `loading` and update it again after the request completes. Content in a custom slot also uses the component area's click behavior.

```vue
<wd-loadmore :state="state" @load="loadNextPage" @reload="retry" />
```

## Application Implementation

For page scrolling, start paginated requests in `onReachBottom`. For a vertical `scroll-view`, listen to `scrolltolower`. The complete example uses `scrolltolower` and simulates a failed first request for the last page. After the user retries, it displays the finished state. Write the loading state as soon as a request starts to prevent repeated bottom events or clicks from starting concurrent requests.

```vue
<scroll-view direction="vertical" class="message-list" @scrolltolower="loadNextPage">
  <view v-for="index in itemCount" :key="index">
    <text>List item {{ index }}</text>
  </view>
  <wd-loadmore :state="state" @load="loadNextPage" @reload="retry" />
</scroll-view>
```

Give the scroll container a height or let it fill the available space in its parent layout. When more pages remain, set `state` to `more` (bind `@load="loadNextPage"` for clickable loading in the default `action` mode, or pass `more-mode="hint"` for a pull-up prompt when only lower-edge loading is desired) or clear `state` to wait silently for the next lower-edge event. After every page has loaded, set `state` to `finished`.

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| state | Loading state. Optional values are `loading`, `finished`, `error`, and `more` ^($LOWEST_VERSION$). Omitting it or passing another value hides the state content | `LoadMoreState` | `undefined` |
| more-mode ^($LOWEST_VERSION$) | Display and interaction mode when `state="more"`. Optional values are `action` (clickable / keyboard-activatable, emits `load`) and `hint` (display-only, does not emit `load`) | `LoadMoreMode` | `'action'` |
| more-text ^($LOWEST_VERSION$) | Prompt when `state="more"` | `string` | Current locale (`Load more` in `action` mode, `Pull up to load more` in `hint` mode) |
| loading-text | Loading prompt | `string` | Current locale `Loading...` |
| finished-text | Finished prompt | `string` | Current locale `Finished loading` |
| error-text | Failure prompt. The error state also displays the locale's independent retry prompt (`Refresh` in English) | `string` | Current locale `Failed to load...` |
| loading-props | Property configuration for the internal `wd-loading` component | `Partial<LoadingProps>` | `undefined` |
| custom-class | Custom class name for the root node | `string` | `''` |
| custom-style | Inline style for the root node | `string` | `''` |

An empty string passed to one of the four text properties uses the built-in text for the current locale.

#### LoadingProps

Supports `type`, `color`, `size`, `direction`, `text`, `customClass`, `customStyle`, and `customSpinnerClass`. When `size` is omitted, the LoadMore indicator size is used. See [Loading Attributes](/en-US/x/component/loading#attributes) for the field definitions.

## Slots

| Name | Description |
| --- | --- |
| loading | Replaces the loading content |
| finished | Replaces the finished content |
| error | Replaces the failure content |
| more ^($LOWEST_VERSION$) | Replaces the idle more content |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| load ^($LOWEST_VERSION$) | Emitted when the component area is clicked (or activated via keyboard on Web) while `state` is `more` and `more-mode` is not `hint` | None |
| reload | Emitted when the component area is clicked while `state` is `error` | None |

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root node style class |
