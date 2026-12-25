import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { richTextLimits } from '../../../uni-app/src/uni_modules/wot-ui/components/wd-rich-text/limits'
import { getPlainText, parseHtml } from '../../../uni-app/src/uni_modules/wot-ui/components/wd-rich-text/parser'
import { compileRichText } from '../../../uni-app/src/uni_modules/wot-ui/components/wd-rich-text/transform'
import { richTextLimits as xLimits } from '../../../uni-app-x/uni_modules/wot-ui-x/components/wd-rich-text/limits'
import { parseHtml as parseX } from '../../../uni-app-x/uni_modules/wot-ui-x/components/wd-rich-text/parser'
import { compileRichText as compileX } from '../../../uni-app-x/uni_modules/wot-ui-x/components/wd-rich-text/transform'
import { resolveRichTextTheme } from '../../../uni-app-x/uni_modules/wot-ui-x/components/wd-rich-text/local-tokens'
import { resolveTheme } from '../../../uni-app-x/uni_modules/wot-ui-x/styles/theme'
import { lineLimit } from '../blocks'
import { compileSnapshot, MarkdownStream, parseMarkdown } from '../markdown'

const help = 'https://example.com/help'
const late = `见 [帮助][Doc] 或 [doc]。\n\n[doc]: ${help}`
const table = '| 名称 | 数字 | 示例 | 操作 |\n| :--- | ---: | :---: | --- |\n| a\\|b | 2 | `code` | 去看 |'
const code = '````ts\r\nconst note = "<b>&"\r\n```\r\n[doc]: /hidden\r\n````'
const theme = resolveRichTextTheme(resolveTheme())

function both(source: string) {
  const snapshot = parseMarkdown(source)
  assert.equal(snapshot.reason, undefined)
  const options = { baseUrl: 'https://example.com/img/' }
  const parsed = parseHtml(snapshot.content, options)
  const xParsed = parseX(snapshot.content, options)
  assert.deepEqual(xParsed, parsed)
  const classic = compileRichText(parsed, true)
  const vapor = compileX(xParsed, { enableAnchor: true, theme })
  assert.deepEqual(vapor.images, classic.images)
  assert.deepEqual(vapor.previewImages, classic.previewImages)
  assert.deepEqual(vapor.headings, classic.headings)
  return { ...snapshot, classic, vapor, text: getPlainText(parsed) }
}

test('paragraphs, headings, quotes, lists, tasks, emphasis and code', () => {
  const source =
    '# 开头 ##\n\n第一行\n第二行\n---\n\n> **注意**\n> 继续\n\n- [x] 是\n- [ ] 否\n3. *斜体* ~~删除~~\n4. `**原文**`\n\n软\n换行  \n硬换行'
  const { content, classic } = both(source)
  assert.deepEqual(
    classic.headings.map(({ level, text }) => [level, text]),
    [
      [1, '开头'],
      [2, '第一行 第二行']
    ]
  )
  assert.ok(content.includes('<blockquote><p><strong>注意</strong> 继续</p></blockquote>'))
  assert.ok(content.includes('<ul><li data-list="checked">是</li><li data-list="unchecked">否</li></ul>'))
  assert.ok(content.includes('<ol start="3"><li><em>斜体</em> <s>删除</s></li><li><code>**原文**</code></li></ol>'))
  assert.ok(content.endsWith('<p>软 换行<br>硬换行</p>'))
  assert.equal(both('snake_case_name 和 \\*文本\\*').text, 'snake_case_name 和 *文本*')
})

test('raw HTML, entities and code do not create actions', () => {
  for (const source of ['<img src="/x">', '<b>[go](/x)</b>', '文 <a href="/x">[go](/x)</a>', '&lt;tag&gt; &#38;', '<div>\n[go](/x)\n</div>']) {
    const result = both(source)
    assert.doesNotMatch(result.content, /<a |<img /)
    assert.equal(result.text, source.replace(/\n/g, ' '))
  }
  const { content, widgets, text } = both(`前 [doc]\n\n${code}\n\n后`)
  assert.ok(text.startsWith('前 [doc]'))
  assert.doesNotMatch(content, /<b>|<a /)
  const widget = widgets[0]
  assert.ok(widget.kind === 'code')
  assert.equal(widget.language, 'ts')
  assert.equal(widget.text, 'const note = "<b>&"\n```\n[doc]: /hidden\n')
  assert.ok(content.slice(widget.start, widget.end).startsWith('<pre><code>'))
  assert.equal(both('~~~js\n[go](/x)').content, '<pre><code>[go](/x)</code></pre>')
})

test('safe destinations survive the real classic and X content pipelines', () => {
  const url = `${help}?a=(b)&c=2`
  const result = both(`见 [帮助](${url}) 和 ![图"&](../photo.png)`)
  const link = result.classic.nodes[0].children[1]
  assert.equal(link.kind, 'link')
  assert.equal(link.href, url)
  const paragraph = result.vapor.nodes[0]
  assert.ok(paragraph.kind === 'block')
  const run = paragraph.children[0]
  assert.ok(run.kind === 'run')
  assert.equal(run.segments[1].href, url)
  assert.deepEqual(result.classic.images, ['https://example.com/photo.png'])
  assert.deepEqual(result.classic.previewImages, result.classic.images)
  assert.equal(result.classic.nodes[0].children[3].alt, '图"&')
  for (const target of ['mailto:a@example.com', 'tel:123', '#here', '/help', 'http://example.com/']) {
    assert.ok(both(`[go](${target})`).content.includes(`href="${target}"`))
  }
})

test('unsupported schemes, control characters and partial links remain text', () => {
  for (const target of [
    'javascript:test',
    'JaVaScript:test()',
    'file:/x',
    'vbscript:x',
    'data:image/png;base64,iVBORw0KGgo=',
    'data:text/html,x',
    'java\tscript:test',
    'java\u0001script:test',
    'java&#115;cript:test',
    'javascript&colon;test',
    'javascript%3atest',
    'a\\b',
    '//example.com',
    'https://',
    '/a"b'
  ]) {
    const result = both(`[go](${target}) ![pic](${target})`)
    assert.doesNotMatch(result.content, /<a |<img /, target)
    assert.deepEqual(result.classic.images, [])
  }
  for (const target of ['mailto:a@example.com', 'tel:123', '#here']) assert.equal(both(`![pic](${target})`).classic.images.length, 0)
  for (const partial of [`[go](${help}`, `![pic](${help}`, `[go](${help}(test)`, '[go][doc', '![pic][doc']) {
    const result = both(`${partial}\n\n[go]: /other\n[doc]: /other\n[pic]: /other`)
    assert.doesNotMatch(result.content, /<a |<img /)
    assert.equal(result.text, partial)
  }
  assert.equal(both('[go][doc]\n\n[doc]: javascript:test').text, '[go][doc]')
})

test('table slots preserve widths, alignment, escaping and interactive cells', () => {
  const result = both(table)
  assert.equal(result.classic.nodes[0].kind, 'table')
  assert.match(result.classic.nodes[0].style, /width:576px/)
  const node = result.vapor.nodes[0]
  assert.ok(node.kind === 'static')
  assert.equal(node.scrollWidth, 576)
  assert.ok(result.content.includes('<td style="text-align:center"><code>code</code></td>'))
  assert.ok(result.text.includes('a|b\t2'))
  assert.deepEqual(result.widgets, [{ kind: 'table', start: 0, end: result.content.length, width: 576 }])
  const linked = both(table.replace('去看', '[查看](/go) ![图](/1.png)'))
  assert.equal(linked.vapor.nodes[0].kind, 'table')
  assert.equal(linked.classic.nodes[0].nativeNodes, undefined)
  assert.deepEqual(linked.classic.images, ['https://example.com/1.png'])
  assert.equal(both('a | b\n---|---|---').widgets.length, 0)
})

test('late references rebind earlier blocks only after a complete definition', () => {
  const stream = new MarkdownStream()
  const token = stream.start(late.slice(0, -4))
  assert.doesNotMatch(stream.preview(token)!.content, /href=/)
  stream.append(token, 'help')
  assert.doesNotMatch(stream.preview(token)!.content, /href=/)
  stream.append(token, '\n[DOC]: /duplicate\n')
  const expected = `<p>见 <a href="${help}">帮助</a> 或 <a href="${help}">doc</a>。</p>`
  assert.equal(stream.preview(token)!.content, expected)
  assert.equal(stream.finish(token)!.content, expected)
  assert.equal(both(late).content, expected)
  assert.deepEqual(both('![图][asset]\n\n[ASSET]: pic.png').classic.images, ['https://example.com/img/pic.png'])
})

test('preview only interprets terminated lines and revises lookahead', () => {
  const stream = new MarkdownStream()
  const token = stream.start('标题\n==')
  assert.equal(stream.preview(token)!.content, '<p>标题</p>')
  stream.append(token, '=\n\nA|B\n---|--')
  assert.equal(stream.preview(token)!.content, '<h1>标题</h1><p>A|B</p>')
  stream.append(token, '-\n1|2\n\n[go](')
  const before = stream.preview(token)!
  assert.equal(before.widgets[0].kind, 'table')
  assert.equal(before.plain, '[go](')
  stream.append(token, help)
  assert.doesNotMatch(stream.preview(token)!.content, /href=/)
  stream.append(token, ')\n')
  assert.ok(stream.preview(token)!.content.includes(`href="${help}"`))
})

test('every UTF-16 split and single-unit replay end at the full snapshot', () => {
  for (const input of [
    '',
    late,
    code,
    table,
    '👩🏽‍💻\r\n===\r\n\r\n字e\u0301',
    '# 中文\n> 引用\n- **粗**\n- `行`',
    `${late}\n\n${table}\n\n${code}`,
    `![🙂](${help}) [go](${help}(v))`
  ]) {
    const expected = parseMarkdown(input)
    for (let split = 0; split <= input.length; split++) {
      const stream = new MarkdownStream()
      const token = stream.start(input.slice(0, split))
      const view = stream.preview(token)!
      assert.doesNotMatch(view.plain, /[\ud800-\udbff]$/)
      stream.append(token, input.slice(split))
      assert.deepEqual(stream.finish(token), expected, `split ${split}`)
    }
    const stream = new MarkdownStream()
    const token = stream.start()
    for (const chunk of input.split('')) {
      stream.append(token, chunk)
      stream.preview(token)
    }
    assert.deepEqual(stream.finish(token), expected)
  }
})

test('stop, retry, rollback and replacement invalidate every stale callback', () => {
  const stream = new MarkdownStream()
  const old = stream.start(late)
  assert.ok(stream.stop(old))
  assert.equal(stream.finish(old), null)
  assert.equal(stream.append(old, '!'), false)
  const retry = stream.start(late)
  assert.equal(stream.stop(old), false)
  const shorter = stream.replace(retry, '[doc]')!
  assert.equal(stream.append(retry, '\n[doc]: /old'), false)
  assert.equal(stream.replace(retry, 'stale'), null)
  assert.equal(stream.preview(retry), null)
  stream.append(shorter, '\n')
  assert.equal(stream.preview(shorter)!.content, '<p>[doc]</p>')
  const replacement = stream.replace(shorter, '# 新')!
  assert.equal(stream.finish(shorter), null)
  assert.equal(stream.stop(shorter), false)
  stream.append(replacement, '内容')
  assert.deepEqual(stream.finish(replacement), parseMarkdown('# 新内容'))
  assert.equal(stream.finish(replacement), null)
  assert.equal(stream.append(replacement, '!'), false)
})

test('exhausted generations fail closed without rollback or replacing an active stream', () => {
  const stream = new MarkdownStream()
  const internals = stream as unknown as { generation: number }
  internals.generation = Number.MAX_SAFE_INTEGER - 2
  const previous = stream.start('# next')
  const last = stream.start('last')
  assert.equal(previous, Number.MAX_SAFE_INTEGER - 1)
  assert.equal(last, Number.MAX_SAFE_INTEGER)
  assert.equal(stream.finish(last)!.content, '<p>last</p>')
  assert.equal(stream.append(previous, 'stale'), false)
  assert.equal(internals.generation, Number.MAX_SAFE_INTEGER)
  assert.throws(() => stream.start('overflow'), RangeError)
  assert.equal(stream.append(last, 'stale'), false)
  assert.equal(stream.preview(last), null)
  assert.equal(stream.finish(last), null)
  assert.equal(stream.stop(last), false)
  assert.equal(stream.replace(last, 'stale'), null)
  assert.throws(() => stream.start('retry'), RangeError)
  const stream2 = new MarkdownStream()
  ;(stream2 as unknown as { generation: number }).generation = Number.MAX_SAFE_INTEGER
  assert.throws(() => stream2.start('overflow'), RangeError)
  assert.throws(() => stream2.start(), RangeError)
  assert.equal(stream2.append(Number.MAX_SAFE_INTEGER, 'stale'), false)
  assert.equal(stream2.preview(Number.MAX_SAFE_INTEGER), null)
  assert.equal(stream2.finish(Number.MAX_SAFE_INTEGER), null)
  assert.equal(stream2.stop(Number.MAX_SAFE_INTEGER), false)

  const live = new MarkdownStream()
  ;(live as unknown as { generation: number }).generation = Number.MAX_SAFE_INTEGER - 1
  const token = live.start('live')
  assert.equal(token, Number.MAX_SAFE_INTEGER)
  assert.throws(() => live.start('overflow'), RangeError)
  assert.equal(live.append(token, 'stale'), false)
  assert.equal(live.preview(token), null)
  assert.equal(live.finish(token), null)
  assert.equal(live.stop(token), false)
  assert.equal(live.replace(token, 'stale'), null)
  assert.throws(() => live.start('never'), RangeError)
})

test('bounded plain-text fallback never retains partial actions or splits a pair', () => {
  assert.deepEqual(xLimits, richTextLimits)
  const huge = 'x'.repeat(lineLimit - 1) + '🙂'.repeat(40000)
  for (const [source, reason] of [
    [huge, 'INPUT_LIMIT'],
    ['<a>'.repeat(richTextLimits.input), 'INPUT_LIMIT'],
    ['\n'.repeat(richTextLimits.nodes), 'NODE_LIMIT'],
    ['- item\n'.repeat(5200), 'NODE_LIMIT'],
    ['&'.repeat(8000).concat('\n').repeat(6), 'OUTPUT_LIMIT'],
    ['a|'.repeat(33) + '\n' + '-|'.repeat(33), 'OUTPUT_LIMIT']
  ]) {
    const expected = parseMarkdown(source)
    assert.equal(expected.reason, reason)
    assert.equal(expected.content, '')
    assert.deepEqual(expected.widgets, [])
    assert.ok(expected.plain.length <= lineLimit)
    assert.doesNotMatch(expected.plain, /[\ud800-\udbff]$/)
    assert.equal(expected.truncated, expected.plain.length !== source.length)
    const stream = new MarkdownStream()
    const token = stream.start(source.slice(0, 7))
    stream.append(token, source.slice(7))
    assert.deepEqual(stream.finish(token), expected)
  }
  const stream = new MarkdownStream()
  const token = stream.start()
  let renders = 0
  for (const unit of huge.split('')) {
    stream.append(token, unit)
    if (stream.preview(token)) renders++
  }
  assert.ok(renders < 360)
  assert.deepEqual(stream.finish(token), parseMarkdown(huge))
})

test('unbalanced reference destinations and unfinished inline code stay inert', () => {
  for (const suffix of ['(v', 'v)', '((v)']) {
    assert.equal(both(`[go][doc]\n\n[doc]: ${help}/${suffix}`).text, '[go][doc]')
  }
  assert.equal(both(`[go][doc]\n\n[doc]: ${help}/(v)`).text, 'go')
  for (const tick of ['`', '``']) {
    const source = `${tick}![pic](/x) [go](/go)`
    assert.equal(both(source).text, source)
    assert.equal(both(source + tick).content, '<p><code>![pic](/x) [go](/go)</code></p>')
  }
  const title = 'a' + ' '.repeat(8100) + 'n'
  assert.equal(parseMarkdown(`# ${title} ###`).content, `<h1>${title}</h1>`)
})

test('the last allowed input, generated character, list node and table column fit', () => {
  const exact = ('文'.repeat(7999) + '\n').repeat(24) + '文'.repeat(7993)
  assert.equal(parseMarkdown(exact).content.length, richTextLimits.input)
  assert.equal(parseMarkdown(exact + '!').reason, 'OUTPUT_LIMIT')
  const full = exact + '\n'.repeat(7)
  assert.equal(full.length, richTextLimits.input)
  assert.equal(parseMarkdown(full).reason, undefined)
  const stream = new MarkdownStream()
  const token = stream.start(full)
  assert.equal(stream.preview(token)!.reason, undefined)
  stream.append(token, '!')
  assert.equal(stream.preview(token)!.reason, 'INPUT_LIMIT')
  stream.append(token, 'ignored'.repeat(50000))
  assert.deepEqual(stream.finish(token), parseMarkdown(full + '!'))
  assert.equal(parseMarkdown('x'.repeat(lineLimit)).reason, undefined)
  assert.equal(parseMarkdown('x'.repeat(lineLimit + 1)).reason, 'INPUT_LIMIT')
  assert.equal(parseMarkdown('- a\n'.repeat(4999)).reason, undefined)
  assert.equal(parseMarkdown('- a\n'.repeat(5000)).reason, 'NODE_LIMIT')
  assert.equal(parseMarkdown('a|'.repeat(32) + '\n' + '-|'.repeat(32)).widgets.length, 1)
  assert.equal(both('![pic](a)'.repeat(64)).classic.images.length, 64)
  assert.equal(parseMarkdown('![pic](a)'.repeat(65)).reason, 'OUTPUT_LIMIT')
  assert.ok(parseMarkdown(`[x](${'a'.repeat(2048)})`).content.includes('href='))
  assert.ok(!parseMarkdown(`[x](${'a'.repeat(2049)})`).content.includes('href='))
})

test('real renderer output limits discard all actions, but unrelated errors propagate', () => {
  const source = '![pic](a)'.repeat(64)
  const options = { baseUrl: `https://example.com/${'a'.repeat(13000)}/` }
  const snapshot = parseMarkdown(source)
  assert.ok(snapshot.content)
  const classic = compileSnapshot(source, snapshot, (content) => compileRichText(parseHtml(content, options)))
  const next = compileSnapshot(source, snapshot, (content) => compileX(parseX(content, options), { theme }))
  for (const result of [classic, next]) {
    assert.equal(result.tree, null)
    assert.equal(result.snapshot.reason, 'OUTPUT_LIMIT')
    assert.equal(result.snapshot.content, '')
    assert.equal(result.snapshot.plain, source)
    assert.deepEqual(result.snapshot.widgets, [])
  }
  assert.throws(() => compileSnapshot(source, snapshot, () => assert.fail('unexpected')), /unexpected/)
})
