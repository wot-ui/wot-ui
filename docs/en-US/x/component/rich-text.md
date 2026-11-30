---
demoUrl: /x/demo/index.html#/pages/rich-text/index
---

# RichText

Displays articles, activity descriptions, and other HTML content with formatted text, image previews, link events, tables, audio, and video.

Pass an HTML string to the component. Text selection, image lazy loading, and media playback depend on the target platform's native capabilities.

::: details Supported content and boundaries

- Supports headings, paragraphs, emphasis, quotes, code, lists, images, links, tables, and media, plus common named and numeric HTML entities.
- Preserves basic typography, colors, spacing, dimensions, and borders. External stylesheets, positioning, and Flex or Grid content layouts are not supported.
- Scripts, event attributes, and unsupported embedded content are filtered. Pass complete, well-formed HTML.
- Resources accept HTTP(S), protocol-relative URLs, and relative paths. Links also accept anchors, `mailto:`, and `tel:`. Platform domain and access requirements still apply.
- Each input is limited to 200000 UTF-16 code units, 10000 parsed nodes, and 128 nesting levels. Parsed output is limited to 2000000. Exceeding a limit emits `error` and displays the default slot. Split very long articles into sections.
:::

## Component Type

### Article

Pass an HTML string to `content`. Combine headings, paragraphs, quotes, and lists into an article. Enable `selectable` to allow text selection on supported platforms.

```vue
<template>
  <wd-rich-text :content="content" selectable />
</template>

<script setup lang="ts">
const content = `
  <h1>A weekend in the wild</h1>
  <p>Walk slowly along a forest path. <strong>Leave a little room for life.</strong></p>
  <blockquote>Give your weekend to the mountains, and your time to yourself.</blockquote>
  <h2>Three things to bring</h2>
  <ul><li>Comfortable shoes</li><li>Water and snacks</li><li>A bag for your litter</li></ul>
`
</script>
```

## Component State

### Updating and empty content

Change `content` to replace the article. The default slot appears for an empty string, content with no visible nodes after filtering, or a parsing failure.

```vue
<template>
  <wd-button text="Clear content" @click="content = ''" />
  <wd-rich-text :content="content"><text>No new letters yet</text></wd-rich-text>
</template>

<script setup lang="ts">
import { ref } from 'vue'
const content = ref('<p><strong>A weekend letter</strong></p><p>Step outside and let your eyes wander.</p>')
</script>
```

### Failed images

Failed images display their `alt` text, or `×` when absent, and emit `error`.

```vue
<wd-rich-text content='<img src="" alt="This photo is temporarily unavailable">' />
```

Use `loading-image` and `error-image` for loading and error placeholders. If a placeholder fails, text is shown instead without emitting another image error.

```vue
<wd-rich-text :content="content" loading-image="/static/loading.png" error-image="/static/error.png" @image-load="handleImageLoad" />
```

## Component Variant

### Image preview

Ordinary images open a preview on click by default. Enable `lazy-load` for platform-supported lazy loading. Set `:preview-image="false"` and handle `image-click` to provide your own interaction.

```vue
<wd-rich-text content='<img src="https://example.com/lake.jpg" alt="A mountain lake" width="100%">' lazy-load />
```

Images without explicit dimensions scale proportionally to the container width. HTTPS images are recommended for native preview; handle package paths and Data images according to platform requirements.

Set an image's `original-src` to a high-resolution preview URL while retaining `src` for its thumbnail. `data-preview="false"` excludes an image from automatic preview while still emitting `image-click`. These attributes undergo resource URL validation; an invalid original URL falls back to the display URL.

```html
<img src="https://example.com/thumb.jpg" original-src="https://example.com/full.jpg" alt="A mountain lake" />
<img src="https://example.com/logo.png" data-preview="false" alt="A decorative image" />
```

### Links and linked images

Links emit `link-click`; your application decides how to navigate or respond. Images inside valid links also emit this event. If the link URL is absent or filtered, the image behaves like an ordinary image.

```vue
<template>
  <wd-rich-text :content="content" @link-click="handleLink" />
</template>

<script setup lang="ts">
const content = '<p>Before leaving, read the <a href="/pages/guide/index">packing checklist</a>.</p>'
function handleLink({ href }: { href: string }) {
  if (href === '/pages/guide/index') uni.showToast({ title: 'Packing checklist selected', icon: 'none' })
}
</script>
```

Replace example links with your page URLs and handle navigation in the `link-click` callback.

## Component Style

### Tag and class styles

Use `tag-style` for tag defaults and `class-styles` for named HTML classes. This example turns ordinary text into an invitation.

```vue
<template>
  <wd-rich-text :content="content" :tag-style="tagStyle" :class-styles="classStyles" />
</template>

<script setup lang="ts">
const content =
  '<p class="eyebrow">YOU ARE INVITED</p><h2>Meet us in the mountains</h2><p>Spend an afternoon<br>with sunshine, grass, and good friends.</p>'
const tagStyle = { p: 'text-align:center;line-height:1.9;', h2: 'text-align:center;' }
const classStyles = { eyebrow: 'font-size:12px;letter-spacing:3px;color:var(--wot-success-main);' }
</script>
```

Precedence: defaults → `tag-style` → `class-styles` → inline HTML styles. Classes use these mappings rather than matching page CSS.

### Theme and typography

Default text follows the Wot UI theme. Fixed colors in HTML override theme colors; prefer semantic CSS variables.

```vue
<wd-rich-text
  content="<h3>Good night from the mountains</h3><p>May your dreams be peaceful tonight.</p>"
  custom-style="--wot-rich-text-font-size:16px;--wot-rich-text-line-height:1.9;"
/>
```

## Layout

### Lists and tables

Ordered, unordered, and nested lists are supported. Wide tables scroll horizontally inside the component without widening the page. Use `rowspan` and `colspan` to merge cells.

```vue
<wd-rich-text
  content='<table style="width:560px;table-layout:fixed"><colgroup><col width="20%"><col width="30%"><col width="50%"></colgroup><tr><th>Time</th><th colspan="2">Weekend plan</th></tr><tr><td>09:00</td><td>Meet by the lake</td><td>A gentle walk</td></tr></table>'
/>
```

Set pixel or percentage column widths with the `width` attribute or inline style on `colgroup` / `col`. Long words in tables wrap by default. To keep text on one line, use `white-space:nowrap` with a wide, horizontally scrolling table.

::: details Column width rules

Static tables use native table layout; use `table-layout:fixed` for fixed column widths. Tables containing links, images, or anchors use a grid when column widths or merged cells require it. Column definitions take precedence, followed by the first single-column cell with an explicit width in each column. Remaining columns share the available space. A spanning cell's total width does not determine individual column proportions; declare `col` widths instead.

Grid column widths accept numbers (px), `px`, and `%`, but do not resolve `em`, `calc()`, or CSS variables. Percentages refer to the table width; excessive widths overflow horizontally. `col` / `colgroup` support `span` from 1 to 99; extra column definitions do not expand the interactive grid. Native and grid layouts may differ slightly; verify on your target platforms.
:::

### Contents and anchors

Enable `enable-anchor`, read the heading list with `getHeadings()`, and navigate with `scrollToAnchor()`. When disabled, `getHeadings()` returns an empty array.

```vue
<template>
  <wd-button v-for="item in headings" :key="item.id" :text="item.text" @click="jump(item.id)" />
  <wd-rich-text ref="article" :content="content" enable-anchor @load="headings = article?.getHeadings() || []" />
</template>
<script setup lang="ts">
import { ref } from 'vue'
import type { RichTextExpose, RichTextHeading } from '@/uni_modules/wot-ui-x/components/wd-rich-text/types'
const article = ref<RichTextExpose>()
const headings = ref<RichTextHeading[]>([])
const content = '<h2 id="intro">Before leaving</h2><p>Bring water and snacks.</p><h2>Along the lake</h2><p>Take your time.</p>'
async function jump(id: string) {
  try {
    await article.value?.scrollToAnchor(id, { offset: 16, duration: 300 })
  } catch {
    uni.showToast({ title: 'Section unavailable', icon: 'none' })
  }
}
</script>
```

Headings use their HTML `id` when available, otherwise a generated identifier. The first occurrence retains a duplicate ID; later headings receive separate identifiers. Refresh the directory after content changes. Empty headings remain in the result and can be filtered by `text`. Ordinary elements can also be targets; `source`, `col`, `colgroup`, `thead`, `tbody`, `tfoot`, and `tr` are excluded. Put IDs on the table, cells, or inner headings instead.

The component does not automatically follow `href="#intro"`. Extract the ID in `link-click` and call the navigation method; decode URL-encoded fragments in application code. Hidden, unrendered, removed targets and queries invalidated by content updates reject their Promise.

`scrollToAnchor()` remeasures after the animation and corrects the position at most once to account for images loading during scrolling. A newer navigation request, content replacement, or unmount interrupts and rejects the old request. It does not keep following later layout changes; reserve image dimensions or navigate again after images load when needed.

::: details Navigation inside a scroll-view
`scrollToAnchor()` scrolls the page only. For a container, use `getAnchorRect(id)` and query the container's `top` and `scrollTop` with `uni.createSelectorQuery()`. Update its `scroll-top` using:

```ts
const nextScrollTop = currentScrollTop + anchor.top - container.top - offset
```

Coordinates use pixels in the uni-app content viewport, excluding the H5 navigation bar. Image loading can change layout; every call measures again rather than caching positions. `load` does not wait for images. Reserve image dimensions or navigate after image loading when a stable position is required.
:::

## Content Formats

### Editor content

Pass exported HTML to `content`: use `getSemanticHTML()` in Quill 2, `getHtml()` in wangEditor, or `getContent()` in TinyMCE. Editor CSS is not required.

```vue
<wd-rich-text :content="htmlFromEditor" @link-click="handleLink" />
```

Standard paragraphs, empty paragraphs, nested lists, captions, and code whitespace are supported. Built-in Quill mappings include `ql-align-center/right/justify`, `ql-indent-1`–`8` (3em per level), `ql-size-small/large/huge`, and `ql-font-serif/monospace`. Task lists display their checked state without editing it. Map other custom classes through `class-styles`.

Pass HTML strings exported by the editor. Add custom editor styles through `class-styles`; code blocks preserve text and indentation.

### Audio and video

Use `video` and `audio` in HTML. Direct `source` children can provide multiple sources. Media does not autoplay. Video uses native controls; audio provides play and pause buttons.

Assign a unique `id` to play, pause, or seek media. Enable `enable-anchor` to also scroll to the media.

```vue
<template>
  <wd-button text="Locate video" @click="locateVideo" />
  <wd-button text="Play video" @click="richText?.playMedia('trip')" />
  <wd-button text="Pause video" @click="richText?.pauseMedia('trip')" />
  <wd-button text="Seek to 5 seconds" @click="richText?.seekMedia('trip', 5)" />
  <wd-rich-text ref="richText" :content="content" enable-anchor @media-timeupdate="handleProgress" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { RichTextExpose, RichTextMediaTimeUpdate } from '@/uni_modules/wot-ui-x/components/wd-rich-text/types'

const richText = ref<RichTextExpose>()
const content = '<video id="trip" src="https://example.com/trip.mp4"></video><audio id="music" title="Reading time" src="https://example.com/music.mp3"></audio>'
async function locateVideo() {
  try {
    await richText.value?.scrollToAnchor('trip', { offset: 16 })
  } catch {
    uni.showToast({ title: 'Media unavailable', icon: 'none' })
  }
}
function handleProgress({ id, currentTime, duration }: RichTextMediaTimeUpdate) {
  console.log(id, currentTime, duration)
}
</script>
```

Locating or seeking does not start playback. Call play directly from a user interaction; platform events such as `media-play` confirm actual playback. Playing media pauses other media in the same component. The component automatically pauses all media when its page hides, and `pauseMedia()` remains available for explicit control.

The three control methods return a `boolean`: `true` means a command was sent, not that loading, playback, or seeking completed. An unmounted or failed target, an empty, missing, or duplicate ID, or a non-finite or negative seek position returns `false`. Call after the component's `load` event. IDs accept up to 128 UTF-16 code units without whitespace or control characters; keep them unique throughout the content.

`media-play`, `media-pause`, `media-ended`, and `media-timeupdate` include the media's HTML `id` and current source `src`; `id` is an empty string when no valid ID was provided. Progress is in seconds with platform-defined frequency; unknown duration is 0. The platform handles seeking beyond the duration or before the resource is ready.

Use an HTTP(S) image URL for video posters. Replace the example URLs and verify format support and network access on your target platforms.

After all sources fail, the component displays a fallback and emits `error`; it does not retry indefinitely. Update `content` after correcting the resource URL. To retry the same URL, change the component's `key` to remount it. Remounting resets the playback progress of all media in that component and does not start playback automatically.

### Long articles

Use `v-if` to mount long articles when users expand them, reducing the amount of content rendered initially.

```vue
<template>
  <wd-button :text="expanded ? 'Collapse article' : 'Expand article'" @click="expanded = !expanded" />
  <wd-rich-text v-if="expanded" :content="content" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
defineProps<{ content: string }>()
const expanded = ref(false)
</script>
```

::: details Relative resources and Base64 images
`base-url` resolves images, media, and posters without changing link `href` values. Use an absolute HTTP(S) base: a trailing `/` is treated as a directory, otherwise as a file URL. Without a base, platform resolution applies; an invalid base filters relative resources.

`allow-data-image` is disabled by default. When enabled, it accepts PNG/JPEG/GIF/WebP Base64 images up to 64 KiB, excluding SVG. Data images emit `image-click` but do not open native preview automatically.
:::

## Attributes

| Parameter        | Description                                                  | Type                     | Default |
| ---------------- | ------------------------------------------------------------ | ------------------------ | ------- |
| loading-image    | Loading placeholder URL; falls back to text on failure       | `string`                 | `''`    |
| error-image      | Error placeholder URL; falls back to alt text on failure     | `string`                 | `''`    |
| enable-anchor    | Enable the heading directory and anchor navigation           | `boolean`                | `false` |
| content          | HTML content                                                 | `string`                 | `''`    |
| selectable       | Allow text selection, subject to platform behavior           | `boolean`                | `false` |
| preview-image    | Automatically preview ordinary images                        | `boolean`                | `true`  |
| lazy-load        | Enable platform image lazy loading                           | `boolean`                | `false` |
| base-url         | Resource base URL; link href values are unchanged            | `string`                 | `''`    |
| allow-data-image | Allow PNG/JPEG/GIF/WebP Base64 images up to 64 KiB; no automatic preview | `boolean`                | `false` |
| tag-style        | Default inline styles by tag                                 | `Record<string, string>` | `{}`    |
| class-styles     | HTML class token to inline style mapping                     | `Record<string, string>` | `{}`    |
| custom-class     | Root class                                                   | `string`                 | `''`    |
| custom-style     | Root inline style                                            | `string`                 | `''`    |

## Events

| Event       | Description                                                                                       | Parameters                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| image-load  | An original content image loaded, once per node; placeholders are excluded                        | `{ src: string, index: number, width: number, height: number }`; intrinsic pixel dimensions                   |
| load        | Successful parsing and node updates, including an empty filtered result; does not wait for image or media resources | `{ imageCount: number }`                                                                                      |
| error       | Parse or resource failure                                                                         | parse: `{ source, message, code? }`; image: `{ source, src, index }`; audio/video: `{ source, src, message }` |
| link-click  | Valid text or image link clicked                                                                  | `{ href: string }`                                                                                            |
| image-click | Ordinary image clicked, whether or not automatic preview is enabled; failed images do not emit this event | `{ src: string, index: number }`                                                                              |
| media-play  | Playback starts                                                                                   | `{ id: string, type: 'video' \| 'audio', src: string }`                                                       |
| media-pause | Playback pauses                                                                                   | Same as media-play                                                                                            |
| media-ended | Playback ends                                                                                     | Same as media-play                                                                                            |
| media-timeupdate | Playback progress update | `{ id, type, src, currentTime: number, duration: number }`, in seconds |

Image indices are zero-based occurrence indices, including linked images and images without valid URLs.

## Methods

| Method         | Description                                                                                     | Parameters                                                                              | Return Value                               |
| -------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------ |
| getHeadings    | Copy the current heading list; empty when anchors are disabled                                  | -                                                                                       | `RichTextHeading[]`: `{ id, level, text }` |
| getAnchorRect  | Query the target's position in the content viewport                                             | `id: string`                                                                            | `Promise<{ top, left, width, height }>`    |
| scrollToAnchor | Scroll the page to a target; offset reserves space above it and duration controls the animation | `id: string, options?: { offset?: number, duration?: number }`; defaults to 0px / 300ms | `Promise<void>`                            |
| getText        | Filtered plain text with block breaks, line breaks, and image alt text                          | -                                                                                       | `string`                                   |
| playMedia      | Play the specified media                                                                        | `id: string`                                                                            | `boolean`                                  |
| pauseMedia     | Pause the specified media, or all media without an ID; returns true if at least one command was sent | `id?: string`                                                                      | `boolean`                                  |
| seekMedia      | Seek without starting playback                                                                  | `id: string, seconds: number`                                                           | `boolean`                                  |

## Slots

| Name    | Description                                                        |
| ------- | ------------------------------------------------------------------ |
| default | Empty input, zero rendered nodes after filtering, or parse failure |

## CSS Variables

The following variables can be set through `custom-style`. The component resolves them to concrete style values. A direct `color`, `font-size`, or `line-height` declaration takes precedence over its corresponding variable.

| Name                              | Description                    |
| --------------------------------- | ------------------------------ |
| --wot-rich-text-color             | Text color                     |
| --wot-rich-text-font-size         | Text size                      |
| --wot-rich-text-line-height       | Line height, defaults to `1.7` |
| --wot-rich-text-link-color        | Link color                     |
| --wot-rich-text-video-height      | Video height when no content height is specified; defaults to `225px` |
| --wot-rich-text-image-state-min-height | Minimum height while an image is loading or has failed; defaults to the base size token `--wot-n-48` (`48px`) |
| --wot-rich-text-image-state-color | Image status text color        |
| --wot-rich-text-image-state-bg    | Image status background        |
