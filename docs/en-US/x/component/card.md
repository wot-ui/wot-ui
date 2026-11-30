---
demoUrl: /x/demo/index.html#/pages/card/index
---

# Card

Card groups content such as a title, body, and footer actions.

## Component Types

### Basic Usage

Set the title with `title`, pass content through the default slot, and use the `footer` slot for the bottom action area.

```html
<wd-card title="Yueyang Tower">
  <text class="card-content">
    When spring arrives, the lake is calm and the sky and water blend in a single expanse of green.
    Gulls gather and fish swim, while fragrant plants flourish on the shores.
  </text>
  <template #footer>
    <wd-button size="small" variant="plain">Read full text</wd-button>
  </template>
</wd-card>
```

### Rectangle Card

Set `type="rectangle"` to use the full-width rectangle card style.

```html
<wd-card title="Daily Life" type="rectangle">
  <view class="record">
    <image src="/static/demo/card.png" class="record__image" mode="aspectFill" />
    <view class="record__content">
      <text class="record__title">Beautiful weather today</text>
      <text class="record__desc">February 11, 2026, sunny, 22°C</text>
    </view>
  </view>
  <template #footer>
    <wd-button size="small" variant="plain">Like</wd-button>
  </template>
</wd-card>
```

## Component Styles

### Complex Card

The default slot can combine business content such as images, tags, and property lists.

```html
<wd-card title="Pet Profile">
  <view class="pet-profile">...</view>
  <template #footer>
    <wd-button size="small" variant="plain">Like (12k)</wd-button>
  </template>
</wd-card>
```

## Content Forms

### Custom Title

When a `title` slot is provided, the title area is determined entirely by the slot content.

```html
<wd-card type="rectangle">
  <template #title>
    <view class="custom-title">
      <text class="custom-title__text">Interests</text>
      <view class="custom-title__tip">
        <wd-icon name="heart" size="14px" />
        <text class="custom-title__tip-text">Source of joy</text>
      </view>
    </view>
  </template>
  <view class="record-list">...</view>
</wd-card>
```

## Special Styles

### Remove Footer

When the `footer` slot is not provided, the bottom area is not rendered.

```html
<wd-card title="Highlights" type="rectangle">
  <view class="moment-card">...</view>
</wd-card>
```

## Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| title | Card title. The `title` slot takes precedence when present. | `string` | - |
| type | Card type. `rectangle` means a full-width rectangle card. | `CardType` | - |
| custom-title-class | External style class for the title area | `string` | `''` |
| custom-content-class | External style class for the default slot content container | `string` | `''` |
| custom-footer-class | External style class for the footer area | `string` | `''` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Events

Card does not declare public events.

## Slots

| Name | Description |
| --- | --- |
| default | Card body content |
| title | Custom title area. Takes precedence over the `title` property. |
| footer | Footer action area. Not rendered when omitted. |

## Methods

Card does not expose public instance methods.
