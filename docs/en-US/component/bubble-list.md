# BubbleList

A dynamic-height scroll container for chat history. Classic and uni-app x share the same API. Your application owns the messages, and your default slot renders them without depending on `wd-bubble`.

## Usage

During branch review, import `WdBubbleList` explicitly from the corresponding component source. Package exports, navigation, and demo routes are not registered yet.

```vue
<wd-bubble-list :items="messages" :session-id="conversationId" :streaming="streaming" :height="360" back-to-bottom-text="Back to bottom" @reach-top="loadOlder">
  <template #default="{ item, refreshLayout }">
    <text>{{ item.content }}</text>
    <image v-if="item.imageUrl" :src="String(item.imageUrl)" mode="widthFix" @load="refreshLayout" />
  </template>
  <template #empty><text>No messages yet</text></template>
</wd-bubble-list>
```

- Order `items` from oldest to newest. Prepend history with `items = [...older, ...items]` and append new messages at the end. Throttle, deduplicate, and cancel history requests in the application.
- The list starts at the bottom and pauses following when the user scrolls away. It preserves the reading position by stable key when prepending or when a row above the viewport changes height. Only new IDs after the former tail count as unread; history, reordering existing IDs, and same-message chunks do not.
- Update streaming content through `items` or reactive slot data. `streaming` coalesces layout measurements in approximately 32 ms windows without buffering or mutating messages. Stopping, switching conversations, clearing, or unmounting invalidates old layout callbacks; the application must reject stale network chunks separately.
- Pass a `height` that already accounts for keyboard and safe-area insets. If resize observers are unavailable, call `refreshLayout()` after independent slot changes such as image loads or expandable cards.

## API

| Prop | Description | Type | Default |
| --- | --- | --- | --- |
| items | Controlled messages, oldest first | `readonly BubbleListItem[]` | `[]` |
| key-option | Key field or `(item, index) => key`. Dynamic lists need unique stable strings or finite numbers; index fallback is static-only | `string \| Function` | `'id'` |
| session-id | Conversation identity; changing it resets unread and resumes following | `string \| number` | `''` |
| height | Available viewport height, numbers in px; percentages need a definite parent height | `string \| number` | `'100%'` |
| streaming | Coalesces layout measurement during streaming | `boolean` | `false` |
| bottom-threshold | Distance in px considered at the bottom | `number` | `16` |
| back-to-bottom-text | Default return button label | `string` | `'回到底部'` |
| custom-class / custom-style | Custom class / style on the root | `string` | `''` |

| Event | Description | Payload |
| --- | --- | --- |
| follow-change | Following or unread count changed | `{ following: boolean, unreadCount: number }` |
| reach-top | The scroll container reached its top threshold | None |

| Slot | Description | Props |
| --- | --- | --- |
| default | Renders each message | `{ item, index, refreshLayout }` |
| empty | Content shown for an empty list | None |
| back-to-bottom | Replaces the default button while follow is paused | `{ unreadCount, scrollToBottom }` |

Call the exposed `scrollToBottom()` method to resume following and clear unread messages, or `refreshLayout()` to request a batched measurement.

## Verification Limits

Both versions render all messages inside a `scroll-view` MVP intended for bounded histories; there is no fixed-row or recycling guarantee. Target SDK and device testing must cover native scroll event sources, momentum, prepend and late resizing, keyboard changes, long-history cost, and X `list-view` recycling with variable heights and stable anchors. Simulated geometry and Vue mounts under Node/Vitest do not prove SDK compilation or device behavior.

Integration follow-up: both `global.d.ts` and package entry points, component catalog, bilingual navigation, Classic/X/demo routes and support matrix, E2E inventory, and locale for the default label. The button uses the existing Button theme, with no new global roles.
