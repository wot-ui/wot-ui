# Markdown

`wd-markdown` renders a bounded Markdown subset for AI replies. Give it business controlled content for streaming previews. Classic Vue and uni-app x share props, events, and parsing rules; `wd-rich-text` sanitizes and renders the body.

## Usage

```vue
<wd-markdown :content="reply" :streaming="streaming" :stream-key="requestId" @copy="copyCode" @link-click="openLink" />
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `content` | `string` | `''` | Markdown source |
| `streaming` | `boolean` | `false` | Preview complete lines; show the unfinished trailing line as plain text |
| `streamKey` | `string \| number` | `''` | Request or retry key; changing it resets the preview |
| `selectable` | `boolean` | `true` | Allow text selection |
| `highlighter` | `AiCodeHighlighter` | none | Optional synchronous callback returning consecutive original text segments |
| `customClass` / `customStyle` | `string` | `''` | Root styling |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `copy` | `{ code: string; language: string }` | Copy intent for a closed code fence; the app provides clipboard handling |
| `link-click` | `{ href: string }` | Safe link intent |
| `image-click` | `{ src: string; index: number }` | Image click with an article-wide index |
| `error` | Parse budget failure or `{ source: 'image'; src: string; index: number }` | Plain-text fallback or image failure |

## Supported Syntax

- Headings, paragraphs, blockquotes, single-level lists and task items, emphasis, strike-through, inline code, fenced code, simple pipe tables, images, links, and late reference definitions.
- Code fences render separately. The optional highlighter accepts only text segments that match the source in order; it cannot provide HTML or arbitrary styles. Copy emits an app event.
- Tables use RichText's horizontal container. Streaming updates replace complete previews and use geometric throttling when input grows.
- RichText limits apply: 200,000 UTF-16 code units, 10,000 nodes, depth 128, plus 8,192 units per line, 64 images, and 32 columns. Exceeding a limit removes actions and shows up to 8,192 units of plain text.
- This is not full CommonMark/GFM. Arbitrary nesting, multiline inline syntax, raw HTML execution, image preview, and built-in syntax highlighting are not provided. Native rendering and Vapor compilation have not been verified in this change.
