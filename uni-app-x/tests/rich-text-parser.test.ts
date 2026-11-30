import { describe, expect, it } from 'vitest'
import { decodeEntities } from '../uni_modules/wot-ui-x/components/wd-rich-text/entities'
import { getPlainText, parseHtml } from '../uni_modules/wot-ui-x/components/wd-rich-text/parser'
import { sanitizeStyle, getStyleValue } from '../uni_modules/wot-ui-x/components/wd-rich-text/style'
import { sanitizeUrl, resolveResourceUrl, canPreviewImage } from '../uni_modules/wot-ui-x/components/wd-rich-text/resource'
import { layoutTable } from '../uni_modules/wot-ui-x/components/wd-rich-text/table'
import { compileRichText } from '../uni_modules/wot-ui-x/components/wd-rich-text/transform'
import { resolveRichTextTheme } from '../uni_modules/wot-ui-x/components/wd-rich-text/local-tokens'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { buildTableRows, stripStyleProperty } from '../uni_modules/wot-ui-x/components/wd-rich-text/table-view'
import type { RichTextBlockNode, RichTextRenderNode, RichTextTableNode } from '../uni_modules/wot-ui-x/components/wd-rich-text/types'
import editorFixtures from '../../tests/fixtures/rich-text-editors.json'
import { columnTableContent, staticColumnTableContent } from '../../tests/fixtures/rich-text-tables'
import {
  expandedTagsContent,
  imageContent,
  inlineContent,
  listContent,
  longContent,
  staticContent,
  staticTableContent,
  tableContent
} from '../../tests/fixtures/rich-text'

/**
 * 纯解析/清洗/限制/转换契约。复用旧库 fixtures 与阈值，
 * 不依赖 Vue 渲染，也不代表 Vapor 或真实目标平台的渲染结果。
 */
const theme = resolveRichTextTheme(resolveTheme())
const compile = (html: string, options: Parameters<typeof parseHtml>[1] = {}) =>
  compileRichText(parseHtml(html, options), { theme, enableAnchor: !!options.enableAnchor })

it('静态原生 HTML 显式继承暗色主题排版，同时保留内容自己的颜色', () => {
  const darkTheme = resolveRichTextTheme(resolveTheme('dark'), '--wot-rich-text-font-size:16px;--wot-rich-text-line-height:1.9;')
  const result = compileRichText(parseHtml('<h3>标题</h3><p style="color:red">正文</p>'), { theme: darkTheme })
  const node = result.nodes[0]
  expect(node.kind).toBe('static')
  if (node.kind !== 'static') throw new Error('Expected static HTML')
  const host = node.nativeNodes[0]
  if (!('name' in host)) throw new Error('Expected native element node')
  expect(host.name).toBe('div')
  expect(getStyleValue(host.attrs?.style ?? '', 'color')).toBe(darkTheme.color)
  expect(getStyleValue(host.attrs?.style ?? '', 'font-size')).toBe('16px')
  expect(getStyleValue(host.attrs?.style ?? '', 'line-height')).toBe('30.4px')
  const paragraph = host.children[1]
  if (!paragraph || !('attrs' in paragraph)) throw new Error('Expected paragraph element')
  expect(paragraph.attrs.style).toContain('color:red')
})

function flatten(nodes: RichTextRenderNode[]): RichTextRenderNode[] {
  return nodes.flatMap((node) => [node, ...(node.kind === 'block' ? flatten(node.children) : [])])
}

it('图片与媒体的原生宿主移除 HTML display 模型，并保留隐藏语义', () => {
  const result = compile(
    '<img src="/a.png" style="display:inline-block"><video src="/a.mp4" style="display:block"></video><img src="/b.png" style="display:none">'
  )
  const nodes = flatten(result.nodes).filter((node) => node.kind === 'image' || node.kind === 'media')
  expect(nodes).toHaveLength(3)
  expect(getStyleValue(nodes[0].style, 'display')).toBeUndefined()
  expect(getStyleValue(nodes[1].style, 'display')).toBeUndefined()
  expect(getStyleValue(nodes[2].style, 'display')).toBe('none')
})

describe('实体解码', () => {
  it('常用命名实体、大小写别名与数字引用', () => {
    expect(decodeEntities('&amp;&lt;&gt;&quot;&apos;&AMP;&LT;&GT;&QUOT;')).toBe('&<>"\'&<>"')
    expect(decodeEntities('&nbsp;&ensp;&emsp;&thinsp;')).toBe('\u00a0\u2002\u2003\u2009')
    expect(decodeEntities('&copy;&reg;&trade;&yen;&euro;&hellip;&mdash;&ldquo;&rdquo;&larr;&rarr;&times;&divide;')).toBe('©®™¥€…—“”←→×÷')
    expect(decodeEntities('&#20013;&#x4e2d;&#X1F600;&#128512;')).toBe('中中😀😀')
  })
  it('未知名称、缺少分号、异常码点与只解码一次', () => {
    expect(decodeEntities('&Amp;&COPY;&constructor;&toString;&NotEqualTilde;')).toBe('&Amp;&COPY;&constructor;&toString;&NotEqualTilde;')
    const malformed = '&amp &copy &#65 &#x41 &#; &#x; &#-1; &#12oops; &#xGG; &notit;'
    expect(decodeEntities(malformed)).toBe(malformed)
    expect(decodeEntities('&amp;copy; &#38;lt; &amp;#65; &amp;amp;')).toBe('&copy; &lt; &#65; &amp;')
    expect(decodeEntities('&#0;&#xD800;&#xDFFF;&#x110000;')).toBe('����')
    expect(decodeEntities('&#128;&#x80;&#x91;')).toBe('€€‘')
    expect(decodeEntities(`&#${'9'.repeat(400)};`)).toBe('�')
  })
})

describe('URL 与资源清洗', () => {
  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'java\nscript:alert(1)',
    '/images/a\u0000b.png',
    '/images/a\u007fb.png',
    '/images/a\u0085b.png',
    'data:text/html,test',
    'vbscript:test',
    'file:///tmp/test',
    '\\evil.test'
  ])('拒绝危险协议或控制字符：%s', (url) => {
    expect(sanitizeUrl(url)).toBe('')
  })
  it('空格编码、协议白名单与图片/链接差异', () => {
    expect(sanitizeUrl(' /uploads/my photo.jpg ', true)).toBe('/uploads/my%20photo.jpg')
    expect(sanitizeUrl('/search?q=hello world')).toBe('/search?q=hello%20world')
    expect(sanitizeUrl('mailto:a@example.com')).toBe('mailto:a@example.com')
    expect(sanitizeUrl('mailto:a@example.com', true)).toBe('')
    expect(sanitizeUrl('#section', true)).toBe('')
    expect(sanitizeUrl('java script:alert(1)')).toBe('java%20script:alert(1)')
    expect(canPreviewImage('data:image/png;base64,AA==')).toBe(false)
    expect(canPreviewImage('https://a.test/a.png')).toBe(true)
  })
  it('baseUrl 只作用于资源，支持目录、文件、父路径、查询与协议相对地址', () => {
    const nodes = parseHtml('<img src="../a.png"><img src="/root.png"><img src="?v=2"><img src="//cdn.test/a.png"><a href="/pages/detail">详情</a>', {
      baseUrl: 'https://example.test/articles/page.html?v=1'
    })
    expect(nodes).toMatchObject([
      { attrs: { src: 'https://example.test/a.png' } },
      { attrs: { src: 'https://example.test/root.png' } },
      { attrs: { src: 'https://example.test/articles/page.html?v=2' } },
      { attrs: { src: 'https://cdn.test/a.png' } },
      { attrs: { href: '/pages/detail' } }
    ])
    expect(resolveResourceUrl('a.png', 'javascript:bad')).toBe('')
  })
  it('Base64 图片必须显式开启并校验类型、签名和 64 KiB 上限', () => {
    const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/WxoAAAAASUVORK5CYII='
    expect(sanitizeUrl(pixel, true)).toBe('')
    expect(sanitizeUrl(pixel, true, true)).toBe(pixel)
    expect(sanitizeUrl('data:image/svg+xml;base64,PHN2Zz4=', true, true)).toBe('')
    expect(sanitizeUrl('data:image/png;base64,PHNjcmlwdD4=', true, true)).toBe('')
  })
})

describe('样式清洗', () => {
  it('只保留受支持属性、枚举和值；过滤全局定位与函数注入', () => {
    expect(sanitizeStyle('color:red;position:fixed;z-index:9;background-image:url(https://a);width:expression(alert(1))')).toBe('color:red;')
    expect(sanitizeStyle('COLOR:rgb(1, 2, 3);font-size:16px;width:calc(100% - 2px);color:var(--article-color);display:flex;')).toBe(
      'color:var(--article-color);font-size:16px;width:calc(100% - 2px);'
    )
    expect(sanitizeStyle('color:e\\78pression(foo);width:/*x*/100px;behavior:url(a);font-size:20px!important;')).toBe('')
    expect(sanitizeStyle('font-family:"A;B", "宋体";white-space:PRE-WRAP;display:flex;color:red')).toBe(
      'font-family:"A;B", "宋体";white-space:pre-wrap;color:red;'
    )
    expect(sanitizeStyle('color:rgb(1,2,3;display:none')).toBe('')
    expect(sanitizeStyle('table-layout:fixed;table-layout:invalid')).toBe('table-layout:fixed;')
    expect(getStyleValue('font-family:"test;height:50px";height:40px', 'height')).toBe('40px')
  })
  it('标签样式、class 映射、编辑器预设与内容内联样式按优先级合并', () => {
    expect(
      parseHtml('<p class="ql-align-center custom" style="color:green">正文</p>', {
        tagStyle: { p: 'color:red;line-height:2' },
        classStyles: { custom: 'color:blue;font-size:18px;position:fixed' }
      })
    ).toMatchObject([{ attrs: { style: 'color:green;line-height:2;text-align:center;font-size:18px;' } }])
    expect(parseHtml('<div class="ql-indent-2">缩进</div>')).toMatchObject([{ attrs: { style: 'padding-left:6em;' } }])
    expect(parseHtml('<p class="ql-size-small">A</p><p class="ql-size-huge">B</p>')).toMatchObject([
      { attrs: { style: 'font-size:0.75em;' } },
      { attrs: { style: 'font-size:2.5em;' } }
    ])
  })
})

describe('HTML 解析', () => {
  it('大小写、引号内大于号、别名、实体与未闭合标签', () => {
    expect(parseHtml('<P title="a>b">A &amp; B &#x1f600; <B>粗体</B><br/>尾部</P>')).toMatchObject([
      { name: 'p', children: [{ text: 'A & B 😀 ' }, { name: 'strong', children: [{ text: '粗体' }] }, { name: 'br' }, { text: '尾部' }] }
    ])
    expect(parseHtml('<widget><p>一<p>二</widget>')).toMatchObject([
      { name: 'p', children: [{ text: '一' }] },
      { name: 'p', children: [{ text: '二' }] }
    ])
    expect(parseHtml('1 < 2')).toEqual([
      { type: 'text', text: '1 ' },
      { type: 'text', text: '<' },
      { type: 'text', text: ' 2' }
    ])
    expect(parseHtml('<p title="unfinished')).toEqual([{ type: 'text', text: '<p title="unfinished' }])
  })
  it('脚本、样式、嵌入内容和事件属性不进入渲染树', () => {
    const result = parseHtml(
      '<!doctype html><!--comment--><script>attack()</script><style>body{display:none}</style><iframe>hidden</iframe><svg><a>hidden</a></svg><p onclick="attack()" class="external" id="global">可见</p>'
    )
    expect(result).toEqual([{ type: 'element', name: 'p', attrs: {}, children: [{ type: 'text', text: '可见' }] }])
    expect(parseHtml('<script>unclosed<p>hidden')).toEqual([])
    expect(parseHtml('<!--unclosed')).toEqual([])
    expect(parseHtml('<a href="java&#x73;cript&#58;alert(1)">x</a>')).toMatchObject([{ attrs: { href: '' } }])
  })
  it('white-space 继承与子节点覆盖、pre 保留换行', () => {
    const nodes = parseHtml(
      '<div style="white-space:pre-wrap"> A\n  <span>B\n C</span><span style="white-space:normal">D\n  E</span></div><pre style="white-space:normal">F\n  G</pre><p style="white-space:pre-line">H\n  I</p>'
    )
    expect(nodes).toMatchObject([
      { children: [{ text: ' A\n  ' }, { children: [{ text: 'B\n C' }] }, { children: [{ text: 'D E' }] }] },
      { children: [{ text: 'F G' }] },
      { children: [{ text: 'H\n I' }] }
    ])
  })
  it('输入、节点、深度和输出预算明确报错', () => {
    expect(() => parseHtml('a'.repeat(200001))).toThrow(expect.objectContaining({ code: 'INPUT_LIMIT' }))
    expect(() => parseHtml('<span>'.repeat(129))).toThrow(expect.objectContaining({ code: 'DEPTH_LIMIT' }))
    expect(() => parseHtml('<br>'.repeat(10001))).toThrow(expect.objectContaining({ code: 'NODE_LIMIT' }))
    expect(() => parseHtml('<p>a</p>'.repeat(1000), { tagStyle: { p: `font-family:"${'a'.repeat(3000)}"` } })).toThrow(
      expect.objectContaining({ code: 'OUTPUT_LIMIT' })
    )
    expect(() => parseHtml('a', { tagStyle: { p: 'a'.repeat(200001) } })).toThrow(expect.objectContaining({ code: 'INPUT_LIMIT' }))
  })
})

describe('表格布局', () => {
  const tableNode = (content: string) => {
    const node = parseHtml(content)[0]
    if (node.type !== 'element') throw new Error('Expected table')
    return node
  }
  it('省略列组、行组、行和单元格结束标签时保留行与列宽', () => {
    const node = tableNode(
      '<table><colgroup><col width="30%"><col width="70%"><thead><tr><th>标题<th>说明<tbody><tr><td>A<td>B<tfoot><tr><td>C<td>D</table>'
    )
    expect(node.children?.map((child) => child.type === 'element' && child.name)).toEqual(['colgroup', 'thead', 'tbody', 'tfoot'])
    const layout = layoutTable(node)
    expect(layout.widths).toEqual(['30%', '70%'])
    expect(layout.cells.map((cell) => cell.row)).toEqual([1, 1, 2, 2, 3, 3])
  })
  it('col 优先、span 展开、缺失列取首个单列宽度，跨列不猜比例', () => {
    const layout = layoutTable(
      tableNode(
        '<table><colgroup><col width="80" span="2"><col></colgroup><tr><td width="500">A</td><td>B</td><td style="width:40%">C</td><td>D</td></tr><tr><td colspan="4" width="900">E</td></tr></table>'
      )
    )
    expect(layout.widths).toEqual(['80px', '80px', '40%', undefined])
    expect(
      layoutTable(tableNode('<table><colgroup span="2" width="30%"></colgroup><tr><td>A</td><td>B</td><td width="120">C</td></tr></table>')).widths
    ).toEqual(['30%', '30%', '120px'])
  })
  it('行组边界、嵌套表格、行列扩张预算与属性清洗', () => {
    const node = tableNode('<table><tbody><tr><td><table><colgroup><col><tbody><tr><td>内层</table></td></tr><tr><td>外层</table>')
    expect(layoutTable(node).cells.map((cell) => getPlainText([cell.node]))).toEqual(['内层', '外层'])
    expect(node.children).toHaveLength(1)
    expect(() => compile(('<table><colgroup>' + '<col span="99">'.repeat(102) + '</colgroup><tr><td>A</td></tr></table>') as string)).toThrow(
      expect.objectContaining({ code: 'OUTPUT_LIMIT' })
    )
    expect(
      parseHtml('<table><colgroup onclick="x"><col span="999999" width="javascript:x" style="width:expression(x);position:fixed"></colgroup></table>')
    ).toMatchObject([{ children: [{ attrs: {}, children: [{ attrs: { style: '' } }] }] }])
  })
  it('行槽位保留跨列宽度、跨行占位与后续行空占位', () => {
    const node = compile(
      '<table><colgroup><col width="20%"><col width="25%"><col width="55%"></colgroup><tr><th>行程</th><th colspan="2">计划</th></tr><tr><td rowspan="2">上午</td><td>09:00</td><td>湖边</td></tr><tr><td>10:00</td><td><a href="/a">轻徒步</a></td></tr></table>'
    ).nodes[0] as RichTextTableNode
    expect(node.kind).toBe('table')
    expect(node.table.columns).toBe(3)
    expect(node.table.rows).toBe(3)
    expect(node.table.tracks).toEqual([
      { kind: 'percent', value: 20 },
      { kind: 'percent', value: 25 },
      { kind: 'percent', value: 55 }
    ])
    const built = buildTableRows(node.table)
    expect(built.rows[0].slots.map((slot) => slot.widthStyle)).toEqual(['width:20%;flex-shrink:0;', 'width:80%;flex-shrink:0;'])
    expect(built.rows[1].slots.map((slot) => slot.kind)).toEqual(['placeholder', 'cell', 'cell'])
    expect(built.rows[2].slots.map((slot) => slot.kind)).toEqual(['spacer', 'cell', 'cell'])
    expect(built.spanCells).toHaveLength(1)
    expect(stripStyleProperty('display:table-cell;padding:8px;border:1px solid red', 'display')).toBe('padding:8px;border:1px solid red;')
  })
  it('静态表格保留原生节点，超宽表格带滚动宽度', () => {
    const staticNode = compile(staticTableContent).nodes[0]
    expect(staticNode.kind).toBe('static')
    if (staticNode.kind !== 'static') throw new Error('Expected static')
    expect(staticNode.nativeNodes[0]).toHaveProperty('children.0.name', 'table')
    expect(staticNode.scrollWidth).toBe(600)
    const nested = compile('<div><table><tr><td>A</td></tr></table></div>').nodes[0]
    expect(nested.kind).toBe('static')
  })
  it('交互表格保留列比例、合并关系与列组', () => {
    const table = compile(columnTableContent).nodes[0] as RichTextTableNode
    expect(table.kind).toBe('table')
    expect(table.table.tracks).toEqual([
      { kind: 'percent', value: 25 },
      { kind: 'percent', value: 75 }
    ])
    const built = buildTableRows(table.table)
    expect(built.rows[0].slots[0].widthStyle).toBe('width:100%;flex-shrink:0;')
    expect(built.spanCells).toHaveLength(1)
    expect(built.rows[1].slots.map((slot) => slot.kind)).toEqual(['placeholder', 'cell'])
    expect(built.rows[2].slots.map((slot) => slot.kind)).toEqual(['spacer', 'cell'])
    // 同一份列定义在不含交互节点时仍走原生表格。
    const native = compile(staticColumnTableContent).nodes[0]
    expect(native.kind).toBe('static')
  })
})

describe('渲染树转换', () => {
  it('连续静态段落合并且不修改输入', () => {
    const input = parseHtml(staticContent)
    const before = JSON.stringify(input)
    const result = compileRichText(input, { theme })
    expect(result.nodes).toHaveLength(1)
    expect(result.nodes[0].kind).toBe('static')
    expect(JSON.stringify(input)).toBe(before)
    expect(compileRichText(parseHtml(longContent), { theme }).nodes).toHaveLength(1)
  })
  it('交互段落展开祖先并保持文字、链接、文字顺序', () => {
    const paragraph = compile(inlineContent).nodes[0] as RichTextBlockNode
    expect(paragraph.kind).toBe('block')
    const run = paragraph.children[0]
    expect(run.kind).toBe('run')
    if (run.kind !== 'run') throw new Error('Expected run')
    expect(run.segments.map((segment) => segment.text)).toEqual(['前文', '行内链接', '后文'])
    expect(run.segments[1].href).toBe('/pages/detail')
    expect(run.segments[1].style).toContain('text-decoration:underline')
    expect(run.segments[1].style).toContain('color:#1C64FDFF')
  })
  it('重复图片保留出现顺序和索引，图片链接优先链接语义', () => {
    const result = compile(imageContent)
    expect(result.images).toEqual(['/static/icon/app.png', '/static/icon/app.png'])
    const images = flatten(result.nodes).filter((node) => node.kind === 'image')
    expect(images.map((node) => (node.kind === 'image' ? node.imageIndex : -1))).toEqual([0, 1])
    expect(images[1].kind === 'image' && images[1].href).toBe('/pages/image-detail')
    expect(images[0].kind === 'image' && !images[0].href).toBe(true)
  })
  it('列表序号、type/start、任务状态与嵌套列表', () => {
    const items = flatten(compile('<ol start="3" type="A"><li>第三项<a href="/x">链接</a></li><li>第四项</li></ol>').nodes).filter(
      (node): node is RichTextBlockNode => node.kind === 'block' && node.name === 'li'
    )
    const texts = items.map((item) => {
      const run = item.children.find((child) => child.kind === 'run')
      return run?.kind === 'run' ? run.segments.map((segment) => segment.text).join('') : ''
    })
    expect(texts).toEqual(['C.\u00a0第三项链接', 'D.\u00a0第四项'])
    const nested = compile(listContent)
    expect(flatten(nested.nodes).filter((node) => node.kind === 'block' && node.name === 'li')).toHaveLength(3)
    expect(flatten(nested.nodes).filter((node) => node.kind === 'run' && node.segments.some((segment) => segment.href))).toHaveLength(2)
  })
  it('任务清单状态以文字标记保留，且不进入原生属性', () => {
    const tree = compile('<ul><li data-list="checked">收好行囊</li><li data-list="unchecked"><a href="/x">准备</a></li></ul>')
    const root = tree.nodes[0] as RichTextBlockNode
    expect(root.kind).toBe('block')
    const first = root.children[0] as RichTextBlockNode
    const run = first.children[0]
    expect(run.kind === 'run' && run.segments[0].text).toBe('☑\u00a0')
    expect(JSON.stringify(tree)).not.toContain('data-list')
  })
  it('标题锚点编号、重复 id 与媒体 id 分离', () => {
    const content = '<div><h2>第一章</h2><p>一</p><h3 id="heading-1">第二节</h3><h3 id="heading-1">重复</h3><p id="正文">目标</p></div>'
    const tree = compile(content, { enableAnchor: true })
    expect(tree.headings).toEqual([
      { id: 'heading-2', level: 2, text: '第一章' },
      { id: 'heading-1', level: 3, text: '第二节' },
      { id: 'heading-3', level: 3, text: '重复' }
    ])
    expect(flatten(tree.nodes).some((node) => node.kind === 'block' && node.anchorId === '正文')).toBe(true)
    const media = compile('<video id="movie" src="/a.mp4"></video><audio id="sound" src="/b.mp3"></audio>', { enableAnchor: true })
    const video = flatten(media.nodes).find((node) => node.kind === 'media')
    expect(video?.kind === 'media' && video.anchorId).toBe('movie')
    expect(video?.kind === 'media' && video.mediaId).toBe('movie')
    // 未开启锚点时媒体 id 仍用于播放控制，但不注册定位。
    const noAnchor = flatten(compile('<video id="movie" src="/a.mp4"></video>').nodes).find((node) => node.kind === 'media')
    expect(noAnchor?.kind === 'media' && noAnchor.mediaId).toBe('movie')
    expect(noAnchor?.kind === 'media' && noAnchor.anchorId).toBeUndefined()
  })
  it('媒体 source 顺序、过滤非法协议与标题/循环/静音', () => {
    const media = flatten(
      compile('<video title="片段" loop muted poster="/cover.png" src="javascript:bad"><source src="/one.mp4"><source src="/two.mp4"></video>').nodes
    ).find((node) => node.kind === 'media')
    expect(media?.kind === 'media' && media.sources).toEqual(['/one.mp4', '/two.mp4'])
    expect(media?.kind === 'media' && media.loop).toBe(true)
    expect(media?.kind === 'media' && media.muted).toBe(true)
    expect(media?.kind === 'media' && media.alt).toBe('片段')
    expect(media?.kind === 'media' && media.poster).toBe('/cover.png')
  })
  it('编辑器正式导出样本保留段落、链接和编辑器元数据过滤', () => {
    for (const fixture of Object.values(editorFixtures)) {
      const result = compile(fixture.html)
      expect(result).not.toBeNull()
      expect(JSON.stringify(result)).not.toMatch(/data-language|data-list|data-href|contenteditable|target|noopener/)
    }
    const quill = compile(editorFixtures.quill.html, { enableAnchor: true })
    // 任务清单所在 ul 不含交互节点，走原生路径；标记以文本写入原生节点。
    expect(JSON.stringify(compile(editorFixtures.quill.html).nodes)).toContain('☑')
    expect(flatten(quill.nodes).some((node) => node.kind === 'static')).toBe(true)
    expect(getPlainText(parseHtml(editorFixtures.quill.html))).toContain('const trip = "weekend";')
    const tiny = compile(editorFixtures.tinyMCE.html, { baseUrl: 'https://example.test/' })
    expect(tiny.images).toEqual(['https://example.test/static/icon/app.png'])
  })
  it('语义标签、编号和空段落的最小高度保留', () => {
    const tree = compile(expandedTagsContent)
    const native = JSON.stringify(tree.nodes)
    // mark / small 在原生路径转换为 span，ins 保留；排版语义仍在内联样式里。
    expect(native).toContain('background-color:yellow')
    expect(native).toContain('font-size:0.8em')
    expect(native).toContain('text-decoration:underline')
    expect(compile('<p></p>').nodes[0].kind).toBe('static')
    expect(JSON.stringify(compile('<p></p>').nodes)).toContain('min-height:1em;')
    expect(compileRichText(parseHtml('<ol start="3" type="A"><li>项<a href="/x">链接</a></li></ol>'), { theme }).nodes.length).toBeGreaterThan(0)
  })
  it('display:none 保持隐藏；宽表格拆分静态片段；内容 class 不透传宿主', () => {
    const interactive = compile('<table style="display:none"><tr><td><a href="/x">隐藏</a></td></tr></table>').nodes[0] as RichTextTableNode
    expect(interactive.kind).toBe('table')
    expect(interactive.table.style).toContain('display:none')
    const staticHidden = compile('<table style="display:none"><tr><td>隐藏</td></tr></table>').nodes[0]
    expect(JSON.stringify(staticHidden)).toContain('display:none')
    const split = compile('<p>a</p><table style="width:560px"><tr><td>x</td></tr></table><p>b</p>').nodes
    expect(split.map((node) => node.kind)).toEqual(['static', 'static', 'static'])
    expect(split[1].kind === 'static' && split[1].scrollWidth).toBe(560)
    expect(JSON.stringify(compile('<p class="external">A</p>'))).not.toContain('external')
  })
  it('任务清单标记只注入一次，父列表不重复', () => {
    const tree = compile('<ul><li data-list="checked">已备<a href="/x">链接</a></li><li data-list="unchecked">未备</li></ul>')
    const markers = flatten(tree.nodes)
      .filter((node) => node.kind === 'run')
      .flatMap((node) => (node.kind === 'run' ? node.segments.map((segment) => segment.text) : []))
      .filter((text) => text.includes('☑') || text.includes('☐'))
    expect(markers).toEqual(['☑\u00a0', '☐\u00a0'])
  })
  it('内容样式里的主题变量还原成具体值，未知变量保留 fallback', () => {
    const result = compile('<p style="color:var(--wot-success-main)">A</p><p><a href="/x">B</a></p>', {
      classStyles: { note: 'color:var(--wot-text-secondary)' }
    })
    const text = JSON.stringify(result)
    expect(text).not.toContain('var(--wot-success-main)')
    expect(text).toContain('#12B886FF')
    expect(text).not.toContain('var(--wot-primary-6)')
  })
})
