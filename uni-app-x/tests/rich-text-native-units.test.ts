import { describe, expect, it } from 'vitest'
import { parseHtml } from '../uni_modules/wot-ui-x/components/wd-rich-text/parser'
import { compileRichText } from '../uni_modules/wot-ui-x/components/wd-rich-text/transform'
import { resolveRichTextTheme } from '../uni_modules/wot-ui-x/components/wd-rich-text/local-tokens'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import type { RichTextBlockNode } from '../uni_modules/wot-ui-x/components/wd-rich-text/types'

const isApp = ['app', 'app-harmony'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin')
const theme = resolveRichTextTheme(resolveTheme(), 'font-size:20px;')
const compile = (html: string) => compileRichText(parseHtml(html), { theme })

describe('RichText 自渲染节点单位', () => {
  it('标题字号基于父级，边距基于标题自身字号；HTML 静态片段保留原样', () => {
    const block = compile('<h3><a href="/x">标题</a></h3>').nodes[0] as RichTextBlockNode
    expect(block.style).toContain(isApp ? 'font-size:23.4px;' : 'font-size:1.17em;')
    expect(block.style).toContain(isApp ? 'margin:0 0 14.04px;' : 'margin:0 0 0.6em;')
    expect(JSON.stringify(compile('<h3>静态标题</h3>').nodes)).toContain('margin:0 0 0.6em;')
  })

  it('Quill 链接段落的缩进随当前字号变化，百分比尺寸保留', () => {
    const block = compile('<p class="ql-indent-2" style="font-size:150%;width:80%"><a href="/x">缩进</a></p>').nodes[0] as RichTextBlockNode
    expect(block.style).toContain(isApp ? 'padding-left:180px;' : 'padding-left:6em;')
    expect(block.style).toContain('width:80%;')
  })

  it('App 丢弃无基准的 rem 行高，沿用父级排版；Web 保留原值', () => {
    const block = compile('<p style="line-height:2rem;margin:1rem"><a href="/x">正文</a></p>').nodes[0] as RichTextBlockNode
    if (isApp) {
      expect(JSON.stringify(block)).not.toMatch(/\drem\b/)
      expect(JSON.stringify(block)).toContain('line-height:34px;')
      expect(resolveRichTextTheme(resolveTheme(), 'line-height:2rem;').lineHeight).toBe('23.8px')
    } else {
      expect(block.style).toContain('line-height:2rem;')
    }
  })
})
