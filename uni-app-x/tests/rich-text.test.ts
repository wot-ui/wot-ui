import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, reactive, ref } from 'vue'
import WdRichText from '../uni_modules/wot-ui-x/components/wd-rich-text/wd-rich-text.vue'
import * as richTextParser from '../uni_modules/wot-ui-x/components/wd-rich-text/parser'
import type { RichTextExpose } from '../uni_modules/wot-ui-x/components/wd-rich-text/types'
import { imageContent, inlineContent, staticContent } from '../../tests/fixtures/rich-text'

vi.mock('@dcloudio/uni-app', () => ({ onHide: () => {} }))

/** 组件契约测试：浏览器 Vue + jsdom，只验证 props、事件、清理和编译结果。 */
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const global = { stubs: { 'rich-text': true } }
const expose = (wrapper: ReturnType<typeof mount>) => wrapper.vm as unknown as RichTextExpose
const image = '<img src="/static/icon/app.png" width="80" height="48" alt="Wot UI">'

describe('基础渲染与空状态', () => {
  it('App 根节点使用解析后的字号和行高，原始定制单位不覆盖解析结果', () => {
    const wrapper = mount(WdRichText, {
      global,
      props: { content: '<p><a href="/x">正文</a></p>', customStyle: 'font-size:2em;line-height:2rem;background-color:red;' }
    })
    const style = (wrapper.element as HTMLElement).style
    if (['app', 'app-harmony'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin')) {
      expect(style.fontSize).toBe('28px')
      expect(style.lineHeight).toBe('47.6px')
      expect(wrapper.attributes('style')).not.toContain('rem')
    } else {
      expect(style.fontSize).toBe('2em')
      expect(style.lineHeight).toBe('2rem')
    }
    expect(style.backgroundColor).toBe('red')
  })

  it('只改变展示样式复用解析树，解析配置与内容改变仍重新解析', async () => {
    const parse = vi.spyOn(richTextParser, 'parseHtml')
    const wrapper = mount(WdRichText, { global, props: { content: '<h2>标题</h2><p><a href="/a">正文</a></p>' } })
    await flushPromises()
    expect(parse).toHaveBeenCalledTimes(1)
    await wrapper.setProps({ customStyle: 'color:red;' })
    await wrapper.setProps({ customStyle: 'color:blue;' })
    expect(parse).toHaveBeenCalledTimes(1)
    await wrapper.setProps({ enableAnchor: true })
    expect(parse).toHaveBeenCalledTimes(2)
    expect(expose(wrapper).getText()).toContain('正文')
    expect(expose(wrapper).getHeadings()).toHaveLength(1)
    await wrapper.setProps({ baseUrl: 'https://example.com' })
    expect(parse).toHaveBeenCalledTimes(3)
    await wrapper.setProps({ content: '<p>更新</p>' })
    expect(parse).toHaveBeenCalledTimes(4)
    expect(expose(wrapper).getText()).toBe('更新')
  })
  it('解析失败后恢复上一份内容时不会遗留空纯文本', async () => {
    const content = '<p>有效内容</p>'
    const wrapper = mount(WdRichText, { global, props: { content } })
    await wrapper.setProps({ content: 'a'.repeat(200001) })
    expect(expose(wrapper).getText()).toBe('')
    await wrapper.setProps({ customStyle: 'color:red;' })
    expect(expose(wrapper).getText()).toBe('')
    await wrapper.setProps({ content })
    expect(expose(wrapper).getText()).toBe('有效内容')
  })
  it('默认空内容显示默认插槽，customClass/customStyle 透传', () => {
    const wrapper = mount(WdRichText, {
      global,
      props: { customClass: 'article', customStyle: 'background-color:red;' },
      slots: { default: '暂无内容' }
    })
    expect(wrapper.text()).toBe('暂无内容')
    expect(wrapper.classes()).toContain('article')
    expect(wrapper.attributes('style')).toContain('background-color: red')
    expect(wrapper.find('.wd-rich-text__static').exists()).toBe(false)
    expect(expose(wrapper).getText()).toBe('')
  })
  it('静态段落整体交给原生 rich-text，不生成递归渲染实例', () => {
    const wrapper = mount(WdRichText, { global, props: { content: staticContent } })
    expect(wrapper.findAll('.wd-rich-text__static').length).toBe(1)
    expect(wrapper.findAllComponents({ name: 'wot-rich-text-node' }).length).toBe(1)
    expect(expose(wrapper).getText()).toContain('第一段静态文字。')
  })
  it('交互段落展开为文字片段，链接文字与前后文保持同一段', () => {
    const wrapper = mount(WdRichText, { global, props: { content: inlineContent } })
    expect(wrapper.find('.wd-rich-text__p').exists()).toBe(true)
    const links = wrapper.findAll('.wd-rich-text__link-text')
    expect(links.length).toBe(2)
    expect(links[0].text()).toBe('行内链接')
    expect(wrapper.text()).toContain('前文行内链接后文')
  })
  it('换行与实体进入可读文本，图片替代文字参与 getText', () => {
    const wrapper = mount(WdRichText, {
      global,
      props: { content: '<p>第一行<br>第二行<img src="/x" alt="图示"><a href="/x">链接</a></p><script>隐藏</script>' }
    })
    expect(expose(wrapper).getText()).toBe('第一行\n第二行图示链接')
    expect(wrapper.findAll('.wd-rich-text__text').some((node) => (node.element as HTMLElement).textContent === '\n')).toBe(true)
  })
  it('过滤后零节点仍显示插槽并上报成功 load', async () => {
    const wrapper = mount(WdRichText, { global, props: { content: '<script>ignored()</script>' }, slots: { default: '暂无内容' } })
    await flushPromises()
    expect(wrapper.text()).toBe('暂无内容')
    expect(expose(wrapper).getText()).toBe('')
    expect(wrapper.emitted('load')).toEqual([[{ imageCount: 0 }]])
    expect(wrapper.emitted('error')).toBeUndefined()
  })
})

describe('链接与图片事件', () => {
  it('点击链接只发一次事件，内容更新后使用新地址', async () => {
    const wrapper = mount(WdRichText, { global, props: { content: '<p>前文<a href="/detail">链接</a>后文</p>' } })
    await wrapper.find('.wd-rich-text__link-text').trigger('click')
    expect(wrapper.emitted('link-click')).toEqual([[{ href: '/detail' }]])
    await wrapper.setProps({ content: '<p>前文<a href="/updated">新链接</a>后文</p>' })
    await wrapper.find('.wd-rich-text__link-text').trigger('click')
    expect(wrapper.emitted('link-click')?.[1]).toEqual([{ href: '/updated' }])
  })
  it('图片链接只发链接事件；无效链接内图片回退普通预览', async () => {
    const previewImage = vi.fn()
    vi.stubGlobal('uni', { previewImage })
    const linked = mount(WdRichText, { global, props: { content: `<a href="/story">${image}</a>` } })
    await linked.find('.wd-rich-text__image-box').trigger('click')
    expect(linked.emitted('link-click')).toEqual([[{ href: '/story' }]])
    expect(linked.emitted('image-click')).toBeUndefined()
    expect(previewImage).not.toHaveBeenCalled()
    linked.unmount()
    const invalid = mount(WdRichText, { global, props: { content: `<a href="javascript:attack()">${image}</a>` } })
    await invalid.find('.wd-rich-text__image-box').trigger('click')
    expect(invalid.emitted('link-click')).toBeUndefined()
    expect(invalid.emitted('image-click')).toEqual([[{ src: '/static/icon/app.png', index: 0 }]])
    expect(previewImage).toHaveBeenCalledWith({ urls: ['/static/icon/app.png'], current: 0 })
  })
  it('普通图片默认预览，重复 URL 保留索引；关闭预览仍发事件', async () => {
    const previewImage = vi.fn()
    vi.stubGlobal('uni', { previewImage })
    const wrapper = mount(WdRichText, { global, props: { content: imageContent } })
    await wrapper.findAll('.wd-rich-text__image-box')[0].trigger('click')
    expect(previewImage).toHaveBeenLastCalledWith({ urls: ['/static/icon/app.png', '/static/icon/app.png'], current: 0 })
    await wrapper.findAll('.wd-rich-text__image-box')[1].trigger('click')
    expect(wrapper.emitted('link-click')).toEqual([[{ href: '/pages/image-detail' }]])
    await wrapper.setProps({ previewImage: false, content: '<img src="/a.png"><img src="/b.png">' })
    await wrapper.findAll('.wd-rich-text__image-box')[1].trigger('click')
    expect(previewImage).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('image-click')?.at(-1)).toEqual([{ src: '/b.png', index: 1 }])
  })
  it('缩略图与原图分离，data-preview=false 不进入预览列表但保留索引', async () => {
    const previewImage = vi.fn()
    vi.stubGlobal('uni', { previewImage })
    const wrapper = mount(WdRichText, {
      global,
      props: {
        baseUrl: 'https://images.test/articles/',
        content: '<img src="a.jpg" original-src="../full.jpg"><img src="b.jpg" data-preview="false"><img src="c.jpg">'
      }
    })
    expect(wrapper.findAll('.wd-rich-text__image')[0].attributes('src')).toBe('https://images.test/articles/a.jpg')
    await wrapper.findAll('.wd-rich-text__image-box')[0].trigger('click')
    expect(previewImage).toHaveBeenLastCalledWith({ urls: ['https://images.test/full.jpg', 'https://images.test/articles/c.jpg'], current: 0 })
    await wrapper.findAll('.wd-rich-text__image-box')[1].trigger('click')
    expect(wrapper.emitted('image-click')?.at(-1)).toEqual([{ src: 'https://images.test/articles/b.jpg', index: 1 }])
    expect(previewImage).toHaveBeenCalledTimes(1)
  })
  it('Data 图片点击仍发事件，但不交给跨端预览接口', async () => {
    const previewImage = vi.fn()
    vi.stubGlobal('uni', { previewImage })
    const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/WxoAAAAASUVORK5CYII='
    const wrapper = mount(WdRichText, { global, props: { allowDataImage: true, content: `<img src="${pixel}"><img src="/network.png">` } })
    await wrapper.findAll('.wd-rich-text__image-box')[0].trigger('click')
    expect(wrapper.emitted('image-click')?.[0]).toEqual([{ src: pixel, index: 0 }])
    expect(previewImage).not.toHaveBeenCalled()
    await wrapper.findAll('.wd-rich-text__image-box')[1].trigger('click')
    expect(previewImage).toHaveBeenCalledWith({ urls: ['/network.png'], current: 0 })
  })
})

describe('图片状态与占位', () => {
  it('失败只上报一次、显示 alt，失败后不再预览', async () => {
    const previewImage = vi.fn()
    vi.stubGlobal('uni', { previewImage })
    const wrapper = mount(WdRichText, {
      global,
      props: { content: '<img src="/missing.png" width="100" height="60" alt="无法加载">', lazyLoad: true }
    })
    expect(wrapper.find('.wd-rich-text__image').attributes('lazy-load')).toBe('true')
    expect(wrapper.find('.wd-rich-text__image-box').attributes('style')).toContain('width: 100px')
    await wrapper.find('.wd-rich-text__image').trigger('error')
    expect(wrapper.text()).toBe('无法加载')
    expect(wrapper.emitted('error')).toEqual([[{ source: 'image', src: '/missing.png', index: 0 }]])
    expect(wrapper.find('.wd-rich-text__image-box').attributes('style')).toContain('min-height: 48px')
    await wrapper.find('.wd-rich-text__image-box').trigger('click')
    expect(previewImage).not.toHaveBeenCalled()
    expect(wrapper.emitted('image-click')).toBeUndefined()
  })
  it('空 src 立即进入失败状态，占位图失败后退回文字且不重复上报', async () => {
    const wrapper = mount(WdRichText, {
      global,
      props: { content: '<img src="" alt="照片暂不可用">', loadingImage: '/loading.jpg', errorImage: '/error.jpg' }
    })
    await nextTick()
    expect(wrapper.find('.wd-rich-text__image').exists()).toBe(false)
    expect(wrapper.find('.wd-rich-text__image-placeholder').attributes('src')).toBe('/error.jpg')
    expect(wrapper.emitted('error')).toEqual([[{ source: 'image', src: '', index: 0 }]])
    await wrapper.find('.wd-rich-text__image-placeholder').trigger('error')
    expect(wrapper.text()).toBe('照片暂不可用')
    expect(wrapper.emitted('error')).toHaveLength(1)
    await wrapper.setProps({ errorImage: '/another.jpg' })
    expect(wrapper.find('.wd-rich-text__image-placeholder').attributes('src')).toBe('/another.jpg')
  })
  it('加载中占位图不参与 image-load，成功后只上报一次实际尺寸', async () => {
    const wrapper = mount(WdRichText, { global, props: { content: '<img src="/photo.jpg">', loadingImage: '/loading.jpg' } })
    await wrapper.find('.wd-rich-text__image-placeholder').trigger('load')
    expect(wrapper.emitted('image-load')).toBeUndefined()
    const target = wrapper.find('.wd-rich-text__image')
    target.element.dispatchEvent(new CustomEvent('load', { detail: { width: 800, height: 600 } }))
    await nextTick()
    target.element.dispatchEvent(new CustomEvent('load', { detail: { width: 1, height: 1 } }))
    await nextTick()
    expect(wrapper.emitted('image-load')).toEqual([[{ src: '/photo.jpg', index: 0, width: 800, height: 600 }]])
    expect(wrapper.find('.wd-rich-text__image-placeholder').exists()).toBe(false)
  })
  it('内容替换后旧图片节点不再上报迟到事件', async () => {
    const wrapper = mount(WdRichText, { global, props: { content: '<img src="/old.jpg">' } })
    const oldImage = wrapper.find('.wd-rich-text__image')
    await wrapper.setProps({ content: '<p>纯文字</p>' })
    await oldImage.trigger('error')
    oldImage.element.dispatchEvent(new CustomEvent('load', { detail: { width: 1, height: 1 } }))
    await nextTick()
    expect(wrapper.emitted('error')).toBeUndefined()
    expect(wrapper.emitted('image-load')).toBeUndefined()
  })
})

describe('加载状态、样式映射与主题', () => {
  it('初始 load、解析错误与内容更新', async () => {
    const wrapper = mount(WdRichText, { global, props: { content: '<p>旧内容</p>' } })
    await flushPromises()
    expect(wrapper.emitted('load')).toEqual([[{ imageCount: 0 }]])
    await wrapper.setProps({ content: '<span>'.repeat(129) })
    await flushPromises()
    expect(wrapper.emitted('error')?.[0]).toEqual([{ source: 'parse', message: 'HTML nesting exceeds 128 levels', code: 'DEPTH_LIMIT' }])
    expect(expose(wrapper).getText()).toBe('')
    expect(wrapper.find('.wd-rich-text__static').exists()).toBe(false)
    await wrapper.setProps({ content: imageContent })
    await flushPromises()
    expect(wrapper.emitted('load')?.at(-1)).toEqual([{ imageCount: 2 }])
  })
  it('卸载前不补发 load', async () => {
    const wrapper = mount(WdRichText, { global, props: { content: '<p>快速卸载</p>' } })
    wrapper.unmount()
    await flushPromises()
    expect(wrapper.emitted('load')).toBeUndefined()
  })
  it('样式对象重建但内容等价时不重新 load，图片状态不重置', async () => {
    const version = ref(0)
    const onLoad = vi.fn()
    const parent = defineComponent({
      setup: () => () =>
        h(WdRichText, {
          content: '<p><img src="/photo.png"></p>',
          tagStyle: version.value % 2 ? { p: 'line-height:2', img: 'width:60px' } : { img: 'width:60px', p: 'line-height:2' },
          classStyles: { note: 'color:red' },
          onLoad
        })
    })
    const wrapper = mount(parent, { global })
    await flushPromises()
    const imageNode = wrapper.find('.wd-rich-text__image')
    imageNode.element.dispatchEvent(new CustomEvent('load', { detail: { width: 10, height: 10 } }))
    await nextTick()
    version.value++
    await flushPromises()
    expect(onLoad).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.wd-rich-text__image').element).toBe(imageNode.element)
    expect(wrapper.find('.is-loading').exists()).toBe(false)
  })
  it('样式映射原地增删改会更新内容，每轮只触发一次 load', async () => {
    const tagStyle = reactive<Record<string, string>>({ p: 'white-space:normal' })
    const classStyles = reactive<Record<string, string>>({ note: 'color:red' })
    const wrapper = mount(WdRichText, {
      global,
      props: { content: '<p class="note">A\n  B<a href="/x">链接</a></p>', tagStyle, classStyles }
    })
    await flushPromises()
    tagStyle.p = 'white-space:pre-wrap'
    classStyles.note = 'color:blue'
    await flushPromises()
    expect(expose(wrapper).getText()).toBe('A\n  B链接')
    const segment = wrapper.findAll('.wd-rich-text__text').find((node) => node.text().includes('A'))
    expect(segment?.attributes('style')).toContain('color: blue')
    expect(wrapper.emitted('load')).toHaveLength(2)
    delete tagStyle.p
    delete classStyles.note
    await flushPromises()
    expect(expose(wrapper).getText()).toBe('A B链接')
    expect(wrapper.emitted('load')).toHaveLength(3)
  })
  it('customStyle 组件变量改变字号/行高但不重复 load，链接色可覆盖', async () => {
    const wrapper = mount(WdRichText, { global, props: { content: '<p><a href="/x">链接</a></p>' } })
    await flushPromises()
    const link = () => wrapper.find('.wd-rich-text__link-text')
    expect(link().attributes('style')).toContain('font-size: 14px')
    const loads = wrapper.emitted('load')?.length
    await wrapper.setProps({
      customStyle: '--wot-rich-text-font-size:16px;--wot-rich-text-line-height:1.9;--wot-rich-text-link-color:var(--wot-success-main);'
    })
    await flushPromises()
    expect(link().attributes('style')).toContain('font-size: 16px')
    expect(link().attributes('style')).toContain('line-height: 30.4px')
    expect(link().attributes('style')).toContain('rgb(18, 184, 134)')
    expect(wrapper.emitted('load')).toHaveLength(loads || 0)
    expect(wrapper.attributes('style')).not.toContain('--wot-rich-text-font-size')
  })
  it('selectable 由外层文字节点承接，避免原生嵌套 text 的无效属性', async () => {
    const wrapper = mount(WdRichText, { global, props: { content: '<p>A<a href="/x">B</a></p>', selectable: true } })
    expect(wrapper.classes()).toContain('is-selectable')
    const segments = () => wrapper.findAll('.wd-rich-text__text, .wd-rich-text__link-text')
    expect(segments()).toHaveLength(2)
    expect(segments().every((node) => node.attributes('selectable') === undefined)).toBe(true)
    expect(segments().every((node) => node.element.parentElement?.getAttribute('selectable') === 'true')).toBe(true)
    await wrapper.setProps({ selectable: false })
    expect(segments().every((node) => node.element.parentElement?.getAttribute('selectable') === 'false')).toBe(true)
  })
})

describe('静态表格与交互表格', () => {
  it('静态宽表格走横向 scroll-view，表格本身仍是原生节点', () => {
    const wrapper = mount(WdRichText, { global, props: { content: '<table style="width:560px"><tr><td>A</td></tr></table>' } })
    expect(wrapper.find('scroll-view').exists()).toBe(true)
    expect(wrapper.find('.wd-rich-text__static').attributes('style')).toContain('width: 560px')
  })
  it('交互表格逐行渲染，跨列宽度与跨行占位可见，单元格链接可点击', async () => {
    const wrapper = mount(WdRichText, {
      global,
      props: {
        content:
          '<table><colgroup><col width="20%"><col width="25%"><col width="55%"></colgroup><tr><th>行程</th><th colspan="2">计划</th></tr><tr><td rowspan="2">上午</td><td>09:00</td><td>湖边</td></tr><tr><td>10:00</td><td><a href="/journal/gear">轻徒步</a></td></tr></table>'
      }
    })
    expect(wrapper.findAll('.wd-rich-text__table-row').length).toBe(3)
    expect(wrapper.findAll('.wd-rich-text__table-spacer').length).toBe(1)
    const rows = wrapper.findAll('.wd-rich-text__table-row')
    expect(rows[0].findAll('.wd-rich-text__table-cell')[1].attributes('style')).toContain('width: 80%')
    await wrapper.find('.wd-rich-text__link-text').trigger('click')
    expect(wrapper.emitted('link-click')).toEqual([[{ href: '/journal/gear' }]])
  })
  it('跨行单元格在公开测量后绝对定位覆盖，列宽与高度来自实际矩形', async () => {
    const rects = [
      { top: 0, left: 0, width: 300, height: 80 },
      { top: 0, left: 0, width: 300, height: 40 },
      { top: 40, left: 0, width: 300, height: 40 },
      { top: 0, left: 0, width: 60, height: 40 }
    ]
    const query = {
      in: () => query,
      select: () => ({ boundingClientRect: () => query }),
      exec: (callback?: (result: unknown) => void) => callback?.(rects)
    }
    vi.stubGlobal('uni', { createSelectorQuery: () => query })
    const wrapper = mount(WdRichText, {
      global,
      props: {
        content:
          '<table><colgroup><col width="20%"><col width="25%"><col width="55%"></colgroup><tr><td rowspan="2">上午</td><td>09:00</td><td><a href="/x">湖边</a></td></tr><tr><td>10:00</td><td>草地</td></tr></table>'
      }
    })
    await flushPromises()
    await nextTick()
    const span = wrapper.find('.wd-rich-text__table-cell--span')
    expect(span.exists()).toBe(true)
    expect(span.attributes('style')).toContain('top: 0px')
    expect(span.attributes('style')).toContain('left: 0px')
    expect(span.attributes('style')).toContain('width: 60px')
    expect(span.attributes('style')).toContain('height: 80px')
    expect(wrapper.find('.wd-rich-text__table-row').findAll('.wd-rich-text__table-cell')[0].attributes('style')).toContain('opacity: 0')
  })
  it('表格内图片与链接同时存在时仍可分别触发事件', async () => {
    const previewImage = vi.fn()
    vi.stubGlobal('uni', { previewImage })
    const wrapper = mount(WdRichText, {
      global,
      props: { content: `<table><tr><td>${image}</td><td><a href="/d">链接</a></td></tr></table>` }
    })
    await wrapper.find('.wd-rich-text__image-box').trigger('click')
    await wrapper.find('.wd-rich-text__link-text').trigger('click')
    expect(previewImage).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('link-click')).toEqual([[{ href: '/d' }]])
  })
})

describe('公开方法', () => {
  it('卸载后释放展示目录和纯文本，保留的方法引用不再读取旧内容', async () => {
    const wrapper = mount(WdRichText, { global, props: { content: '<h2 id="intro">旧内容</h2>', enableAnchor: true } })
    const methods = expose(wrapper)
    await flushPromises()
    expect(methods.getText()).toBe('旧内容')
    expect(methods.getHeadings()).toHaveLength(1)
    wrapper.unmount()
    await nextTick()
    expect(methods.getText()).toBe('')
    expect(methods.getHeadings()).toEqual([])
  })

  it('getHeadings 返回副本，未开启锚点时为空', async () => {
    const wrapper = mount(WdRichText, { global, props: { content: '<h2 id="intro">A <em>B</em></h2>' } })
    expect(expose(wrapper).getHeadings()).toEqual([])
    await wrapper.setProps({ enableAnchor: true })
    await flushPromises()
    const headings = expose(wrapper).getHeadings()
    expect(headings).toEqual([{ id: 'intro', level: 2, text: 'A B' }])
    headings[0].text = '修改副本'
    expect(expose(wrapper).getHeadings()[0].text).toBe('A B')
  })
  it('媒体控制对未知 id 与非法进度返回 false', () => {
    const wrapper = mount(WdRichText, { global })
    expect(expose(wrapper).playMedia('')).toBe(false)
    expect(expose(wrapper).playMedia('missing')).toBe(false)
    expect(expose(wrapper).pauseMedia('missing')).toBe(false)
    expect(expose(wrapper).seekMedia('missing', 1)).toBe(false)
    expect(expose(wrapper).pauseMedia()).toBe(false)
  })
})
