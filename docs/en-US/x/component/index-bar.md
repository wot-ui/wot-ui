---
demoUrl: /x/demo/index.html#/pages/index-bar/index
---

# IndexBar

IndexBar groups list items by index and supports quick navigation. `wd-index-bar` creates a scrollable content area and a letter index on the right, while `wd-index-anchor` defines a group anchor.

## Component Types

### Basic Usage

Set an explicit height on the parent container of the index bar. Each group contains one `wd-index-anchor` and its list content.

```html
<view class="wrapper">
  <wd-index-bar sticky>
    <view v-for="group in groups" :key="group.index">
      <wd-index-anchor :index="group.index" />
      <wd-cell
        v-for="city in group.data"
        :key="city"
        border
        clickable
        :title="city"
      />
    </view>
  </wd-index-bar>
</view>
```

```scss
.wrapper {
  height: 500px;
}
```

## Special Usage

### Search Filtering and List Updates

Place a search component above the list and use the filtered groups as children of `wd-index-bar`. When members change, the component queries their order again and measures the anchors.

```html
<view class="page-index-bar">
  <wd-search
    v-model="keyword"
    hide-cancel
    placeholder="Search cities"
  />
  <view class="page-index-bar__stage">
    <wd-index-bar sticky>
      <view v-for="group in filteredGroups" :key="group.index">
        <wd-index-anchor :index="group.index" />
        <wd-cell
          v-for="city in group.data"
          :key="city"
          border
          clickable
          :title="city"
        />
      </view>
    </wd-index-bar>
  </view>
</view>
```

## Component States

### Sticky Index

When `sticky` is enabled, the current group title sticks within the content area. Its sticky position is constrained by the next anchor and the bottom of the content, so the next group pushes the previous title away.

```html
<wd-index-bar sticky>
  <!-- Anchors and list content -->
</wd-index-bar>
```

### Click and Drag Navigation

The right-side index supports both clicks and continuous dragging. Navigation relies on the stable identity of each anchor and its measured position. When layout is not ready or measurement fails, the component does not guess a target from an old position. It measures again after layout recovers.

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| sticky | Whether the index title is sticky | `boolean` | `false` |

## Slots

| Name | Description |
| --- | --- |
| default | Index groups and list content |

## IndexAnchor Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| index | Index character. Strings and numbers are distinguished by strict identity | `string \| number` | Required |
| custom-style | Custom style for the root node | `string` | `''` |
| custom-class | Custom class for the root node | `string` | `''` |

## IndexAnchor Slots

| Name | Description |
| --- | --- |
| default | Custom anchor title content |

## IndexAnchor Methods

| Method | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| top | Viewport top position from the latest measurement. Provided for public reference only | - | `number` |

## Platform Notes

The parent container of the index bar must have a definite height. The component uses an internal `scroll-view` for list scrolling and does not treat page scrolling as content scrolling. After dynamic data or layout changes, it queries member order and anchor positions again, and restores measurements when the page becomes visible again.

[Back to the uni-app x installation guide](/en-US/x/guide/quick-use)
