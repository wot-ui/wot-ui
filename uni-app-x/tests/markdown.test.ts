import { afterEach, expect, test, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdMarkdown from '../uni_modules/wot-ui-x/components/wd-markdown/wd-markdown.vue'
import WdRichText from '../uni_modules/wot-ui-x/components/wd-rich-text/wd-rich-text.vue'
import { createPreview } from '../uni_modules/wot-ui-x/components/wd-markdown/markdown'
import { getPlainText, parseHtml } from '../uni_modules/wot-ui-x/components/wd-rich-text/parser'
import { resolveRichTextTheme } from '../uni_modules/wot-ui-x/components/wd-rich-text/local-tokens'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

vi.mock('@dcloudio/uni-app', () => ({ onHide: () => {} }))

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const global = { stubs: { 'rich-text': true, 'wd-icon': true, 'scroll-view': { template: '<div><slot /></div>' } } }
const preview = createPreview(resolveRichTextTheme(resolveTheme()))
const code = '```ts\r\nconst html = "<b>&"\r\n```'
const table = '名称 | 状态 | 时间 | 说明\n:---|---:|:---:|---\na\\|b | 2 | `code` | 去看'
const late = '[帮助][Doc]\n\n[doc]: https://example.com/help'

function html(source: string, streaming = false) {
  return preview(source, streaming)
    .blocks.map((block) => (block.kind === 'rich' ? block.html : ''))
    .join('')
}

test('标题、段落、列表、引用与未闭合语法', () => {
  expect(html('# 标题\n\n正文\n---\n\n> **引用**\n\n- [x] *完成*')).toBe(
    '<h1>标题</h1><h2>正文</h2><blockquote><p><strong>引用</strong></p></blockquote><ul><li data-list="checked"><em>完成</em></li></ul>'
  )
  for (const raw of ['<div>\n[x](/go)\n</div>', '文 <a href="/x">[go](/x)</a>', '&lt;img&gt;', '`[go](/go)', '[go](https://example.com']) {
    expect(html(raw)).not.toMatch(/<a |<img /)
    expect(getPlainText(parseHtml(html(raw)))).toBe(raw.replace(/\n/g, ' '))
  }
})

test('地址通过公共契约与 RichText 双重校验', () => {
  for (const url of [
    'javascript:test()',
    'java&#115;cript:test',
    'javascript%3atest',
    'data:text/html,x',
    '//x',
    'a\\b',
    'https://',
    '/a&amp;#9;b',
    '/a\u0080b',
    'a'.repeat(2049)
  ]) {
    expect(html(`[go](${url}) ![pic](${url})`)).not.toMatch(/<a |<img /)
  }
  for (const url of ['mailto:a@example.com', 'tel:123', '#here', '/help', 'https://example.com/(v)', 'a'.repeat(2048)]) {
    expect(html(`[go](${url})`)).toContain(`href="${url}"`)
  }
  expect(html('[go](/a&amp;amp;b)')).toContain('href="/a&amp;amp;b"')
  expect(html('[go](/a&amp;amp;b)')).not.toContain('href="/a&amp;amp;amp;b"')
  expect(html('[go](&amp;#x6a;avascript:alert(1))')).not.toMatch(/<a /)
  expect(html('![a](tel:123) [go][doc]\n\n[doc]: /a(')).not.toMatch(/<a |<img /)
})

test('跨空行 HTML 注释保持纯文本，不激活其中的 Markdown', () => {
  const source = '<!--\n\n[go](/go)\n-->'
  expect(html(source)).not.toMatch(/<a /)
  expect(html(source)).toContain('&lt;!--')
  expect(html(source)).toContain('[go](/go)')
})

test('迟到定义只在换行或结束时激活，逐单元回放和一次性解析一致', () => {
  expect(html(late, true)).toBe('<p>[帮助][Doc]</p>')
  expect(html(late + '\n[DOC]: /duplicate\n', true)).toBe('<p><a href="https://example.com/help">帮助</a></p>')
  const source = `🪶é\r\n${late}\n\n${table}\n\n${code}`
  const replay = createPreview(resolveRichTextTheme(resolveTheme()))
  for (let index = 0; index <= source.length; index++) {
    const current = replay(source.slice(0, index), true)
    expect(current.plain).not.toMatch(/[\ud800-\udbff]$/)
  }
  expect(replay(source, false)).toEqual(preview(source, false))
})

test('受控流合并追加，取消、同前缀重试、回退、卸载均隔离旧刷新', async () => {
  vi.useFakeTimers()
  const wrapper = mount(WdMarkdown, { global, props: { content: 'A', streaming: true, streamKey: 0 } })
  const timers = vi.spyOn(globalThis, 'setTimeout')
  await wrapper.setProps({ content: 'A旧' })
  const stale = timers.mock.calls.find((call) => call[1] === 48)?.[0] as () => void
  await wrapper.setProps({ content: 'A旧重试', streamKey: 1 })
  expect(wrapper.text()).toBe('A旧重试')
  await wrapper.setProps({ content: 'A旧重试新' })
  stale()
  await nextTick()
  expect(wrapper.text()).toBe('A旧重试')
  await wrapper.setProps({ content: 'A' })
  await wrapper.setProps({ content: 'AB' })
  await wrapper.setProps({ content: 'ABC' })
  await vi.advanceTimersByTimeAsync(48)
  expect(wrapper.text()).toBe('ABC')
  await wrapper.setProps({ content: 'ABCD' })
  await wrapper.setProps({ streaming: false })
  expect(wrapper.getComponent(WdRichText).props('content')).toBe('<p>ABCD</p>')
  await wrapper.setProps({ streaming: true, content: '清空' })
  await wrapper.setProps({ content: '清空前' })
  await wrapper.setProps({ content: '' })
  expect(wrapper.text()).toBe('')
  await wrapper.setProps({ content: '待卸载' })
  wrapper.unmount()
  expect(vi.getTimerCount()).toBe(0)
})

test('代码高亮只接受原文片段，闭合后点击复制只发原文', async () => {
  const highlighter = vi.fn((value: string) => [
    { text: 'const', type: 'keyword' },
    { text: value.slice(5), type: '<img>' }
  ])
  const wrapper = mount(WdMarkdown, { global, props: { content: code.slice(0, -3), highlighter } })
  expect(wrapper.find('.wd-markdown__copy').exists()).toBe(false)
  expect(highlighter).not.toHaveBeenCalled()
  await wrapper.setProps({ content: code })
  const value = 'const html = "<b>&"\n'
  expect(highlighter).toHaveBeenCalledWith(value, 'ts')
  expect(wrapper.find('b').exists()).toBe(false)
  expect(wrapper.html()).not.toContain('<img>')
  await wrapper.get('.wd-markdown__copy').trigger('click')
  expect(wrapper.emitted('copy')).toEqual([[{ code: value, language: 'ts' }]])
  await wrapper.setProps({ highlighter: () => [{ text: '<a>wrong</a>' }] })
  expect(wrapper.text()).toContain(value.trim())
  await wrapper.setProps({
    highlighter: () => {
      throw new Error('unsupported')
    }
  })
  expect(wrapper.text()).toContain(value.trim())
})

test('横滚由 RichText 承接，跨代码块传递全局图片索引', async () => {
  const wrapper = mount(WdMarkdown, { global, props: { content: `${table}\n\n![a](/a)\n\n${code}\n\n![b](/b) [x](/go)`, selectable: false } })
  expect(wrapper.findAll('.wd-rich-text__scroll')).toHaveLength(1)
  const rich = wrapper.findAllComponents(WdRichText)
  expect(rich).toHaveLength(2)
  expect(rich[0].props('content')).toContain('<table width="576">')
  expect(rich[0].props('content')).toContain('<td style="text-align:left">a|b</td>')
  expect(rich[1].props('selectable')).toBe(false)
  expect(rich[1].props('previewImage')).toBe(false)
  rich[1].vm.$emit('link-click', { href: '/go' })
  rich[1].vm.$emit('image-click', { src: '/b', index: 0 })
  rich[1].vm.$emit('error', { source: 'image', src: '/b', index: 0 })
  expect(wrapper.emitted('link-click')).toEqual([[{ href: '/go' }]])
  expect(wrapper.emitted('image-click')).toEqual([[{ src: '/b', index: 1 }]])
  expect(wrapper.emitted('error')).toEqual([[{ source: 'image', src: '/b', index: 1 }]])
  expect(wrapper.find('.wd-markdown__copy').exists()).toBe(true)
  rich[1].vm.$emit('error', { source: 'parse', code: 'OUTPUT_LIMIT', message: 'limit' })
  await nextTick()
  expect(wrapper.findComponent(WdRichText).exists()).toBe(false)
  expect(wrapper.find('.wd-markdown__copy').exists()).toBe(false)
})

test('输入、行、节点、输出、表格和图片按整篇限额，超限不留动作或半个代理对', async () => {
  const exact = ('文'.repeat(7999) + '\n').repeat(24) + '文'.repeat(7993)
  const full = exact + '\n'.repeat(7)
  expect(html(exact)).toHaveLength(200000)
  expect(preview(full, false).reason).toBeUndefined()
  expect(preview(full + 'x', true).reason).toBe('INPUT_LIMIT')
  expect(preview(exact + '!', false).reason).toBe('OUTPUT_LIMIT')
  expect(preview('x'.repeat(8192), false).reason).toBeUndefined()
  const fence = '```'
  const codeBlocks = Array.from({ length: 100 }, () => `${fence}\n${'x'.repeat(1000)}\n${fence}`).join('\n')
  expect(codeBlocks.length).toBeGreaterThan(100000)
  expect(preview(codeBlocks, false).reason).toBeUndefined()
  expect(preview('- a\n'.repeat(4999), false).reason).toBeUndefined()
  expect(preview('- a\n'.repeat(5000), false).reason).toBe('NODE_LIMIT')
  expect(preview('a|'.repeat(33) + '\n' + '-|'.repeat(33), false).reason).toBe('OUTPUT_LIMIT')
  const images = '![pic](a)'.repeat(32)
  const article = `${images}\n${code}\n${images}`
  expect(preview(article, false).reason).toBeUndefined()
  expect(preview(article + '![z](b)', false).blocks).toEqual([])
  const wrapper = mount(WdMarkdown, { global, props: { content: code } })
  await wrapper.setProps({ content: 'x'.repeat(8191) + '🪶' })
  expect(wrapper.text()).toHaveLength(8191)
  expect(wrapper.find('.wd-markdown__copy').exists()).toBe(false)
  expect(wrapper.emitted('error')).toEqual([[{ source: 'parse', code: 'INPUT_LIMIT', truncated: true }]])
})
