---
demoUrl: /x/demo/index.html#/pages/markdown/index
---

# Markdown

`wd-markdown` renders a bounded Markdown subset and shares its props, events, and parsing rules with uni-app Classic. Body content uses X `wd-rich-text` theme resolution and node compilation.

Props: `content` (`string`), `streaming` (`boolean`), `streamKey` (`string | number`), `selectable` (`boolean`), and optional `highlighter` (`AiCodeHighlighter`). Defaults are `''`, `false`, `''`, and `true` respectively.

`copy` emits `{ code, language }`; `link-click` emits `{ href }`; `image-click` uses an article-wide image index; `error` reports parser budgets or image failures. The highlighter must return consecutive source text segments. Apps handle copy and link intents.

Supported syntax includes headings, paragraphs, blockquotes, simple lists, inline syntax, fenced code, pipe tables, and late references. Tables reuse RichText horizontal scrolling. Budget failures remove actions and show plain text; this is not full CommonMark/GFM. jsdom tests do not verify Vapor compilation or native rendering.
