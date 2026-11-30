import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import RichTextPage from '../pages/rich-text/index.uvue'
import {
  articleTagStyle,
  createRichTextDemoContent,
  invitationStyles,
  invitationTagStyle,
  journalStyles,
  mediaItems
} from '../pages/rich-text/content'
import { resolveRichTextTheme } from '../uni_modules/wot-ui-x/components/wd-rich-text/local-tokens'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { compileRichText } from '../uni_modules/wot-ui-x/components/wd-rich-text/transform'
import { parseHtml } from '../uni_modules/wot-ui-x/components/wd-rich-text/parser'

/** 正式 Demo 结构与内容契约；jsdom 不替代 HBuilder V / H5 / 微信的实际渲染与滚动验收。 */
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.unstubAllGlobals()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  pageHooks.hide.length = 0
  pageHooks.back.length = 0
  pageHooks.unload.length = 0
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const pageHooks = vi.hoisted(() => ({
  hide: [] as (() => void)[],
  back: [] as (() => boolean | void)[],
  unload: [] as (() => void)[]
}))
vi.mock('@dcloudio/uni-app', () => ({
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onBackPress: (callback: () => boolean | void) => pageHooks.back.push(callback),
  onUnload: (callback: () => void) => pageHooks.unload.push(callback)
}))

const ScrollViewStub = defineComponent({
  name: 'scroll-view',
  props: { direction: { type: String, default: 'vertical' } },
  setup(props, { slots }) {
    return () => h('div', { class: 'scroll-view-stub', 'data-direction': props.direction }, slots.default?.())
  }
})

const assets = { cover: '/pages/rich-text/assets/journal-lake.jpg', placeholder: '/pages/rich-text/assets/icon-app.png' }
const content = createRichTextDemoContent(assets)

function nativeText(nodes: unknown): string {
  if (!Array.isArray(nodes)) return typeof nodes === 'string' ? nodes : ''
  return nodes
    .map((node) => {
      if (!node || typeof node !== 'object') return ''
      const item = node as { type?: string; text?: string; children?: unknown[] }
      return item.type === 'text' ? item.text || '' : nativeText(item.children)
    })
    .join('')
}

const RichTextStub = defineComponent({
  name: 'RichTextView',
  props: { nodes: { type: [String, Array], default: '' } },
  setup(props) {
    return () => h('div', { class: 'rich-text-stub' }, nativeText(props.nodes))
  }
})

function mountPage() {
  return mount(RichTextPage, {
    global: {
      components: { DemoGroup, DemoGroupItem, 'scroll-view': ScrollViewStub },
      stubs: { 'rich-text': RichTextStub }
    }
  })
}

function clickButton(wrapper: ReturnType<typeof mount>, label: string) {
  const button = wrapper.findAll('button').find((node) => node.text() === label)
  if (!button) throw new Error(`button not found: ${label}`)
  return button.trigger('click')
}

describe('Demo 内容数据映射', () => {
  it('14 条正式示例的数据、图片、链接和表格保留', () => {
    expect(content.articleContent).toContain('周末出走')
    expect(content.articleContent).toContain('山野手记')
    expect(content.articleContent).toContain(assets.cover)
    expect(content.articleContent).toContain('href="/journal/gear"')
    expect(content.articleContent).toContain('class="journal-quote"')
    expect(content.noticeContent).toContain('周末来信')
    expect(content.updatedNoticeContent).toContain('计划已更新')
    expect(content.failedImageContent).toContain('<img src=""')
    expect(content.previewContent).toContain('original-src="https://images.unsplash.com/')
    expect(content.linkContent).toContain('/journal/share')
    expect(content.customImageContent).toContain('<a href="/journal/story">')
    expect(content.invitationContent).toContain('YOU ARE INVITED')
    expect(content.themeContent).toContain('山野里的晚安')
    expect(content.listContent).toContain('<ul>')
    expect(content.tableContent).toContain('width:560px')
    expect(content.mergedTableContent).toContain('rowspan="2"')
    expect(content.mergedTableContent).toContain('colspan="2"')
    expect(content.editorSamples.map((sample) => sample.name)).toEqual(['Quill', 'wangEditor', 'TinyMCE'])
    expect(content.editorSamples[0].content).toContain('ql-align-center')
    expect(content.editorSamples[2].content).toContain('WeekendJournal_AWalkByTheLake')
    expect(content.videoContent).toContain('id="trip-video"')
    expect(content.audioContent).toContain('id="reading-audio"')
    expect(content.mediaArticle).toContain('01 / 留住路上的片刻')
    expect(mediaItems).toEqual([
      { id: 'trip-video', title: '旅途片段' },
      { id: 'reading-audio', title: '阅读时光' }
    ])
  })
  it('全部正式示例编译后不残留 CSS 变量或未解析值', () => {
    const samples: Array<{ html: string; tagStyle?: Record<string, string>; classStyles?: Record<string, string> }> = [
      { html: content.articleContent, tagStyle: articleTagStyle, classStyles: journalStyles },
      { html: content.noticeContent },
      { html: content.updatedNoticeContent },
      { html: content.failedImageContent },
      { html: content.previewContent, classStyles: journalStyles },
      { html: content.linkContent },
      { html: content.customImageContent },
      { html: content.invitationContent, tagStyle: invitationTagStyle, classStyles: invitationStyles },
      { html: content.themeContent },
      { html: content.listContent },
      { html: content.tableContent },
      { html: content.mergedTableContent },
      ...content.editorSamples.map((sample) => ({ html: sample.content })),
      { html: content.mediaArticle },
      { html: content.createLongArticle(), tagStyle: articleTagStyle, classStyles: journalStyles }
    ]
    for (const theme of [resolveTheme('light'), resolveTheme('dark')]) {
      const resolved = resolveRichTextTheme(theme)
      for (const sample of samples) {
        const tree = compileRichText(parseHtml(sample.html, sample), { theme: resolved, enableAnchor: true })
        const text = JSON.stringify(tree)
        expect(text).not.toContain('var(--wot-')
        expect(text).not.toContain('undefined')
      }
    }
  })
  it('样式映射与旧版逐项一致，长文按需生成六章与回到首章链接', () => {
    expect(articleTagStyle).toEqual({ p: 'line-height:1.95;margin:0 0 16px;', th: 'text-align:left;', td: 'font-size:13px;' })
    expect(invitationTagStyle).toEqual({ p: 'text-align:center;line-height:1.9;', h2: 'text-align:center;' })
    expect(Object.keys(journalStyles)).toEqual([
      'journal-kicker',
      'journal-title',
      'journal-deck',
      'journal-caption',
      'journal-heading',
      'journal-quote',
      'journal-note',
      'journal-highlight'
    ])
    expect(Object.keys(invitationStyles)).toEqual(['invitation-label', 'invitation-title', 'invitation-note'])
    const long = content.createLongArticle()
    for (let index = 1; index <= 6; index++) expect(long).toContain(`id="chapter-${index}"`)
    expect(long).toContain('href="#chapter-1"')
    expect(long).toContain('THE FULL STORY / 完整手记')
  })
})

describe('Demo 页面结构', () => {
  it('分组、示例顺序与旧版一致，诊断固定在正式示例之后', () => {
    const wrapper = mountPage()
    const groups = wrapper.findAll('.demo-group__title').map((node) => node.text())
    expect(groups).toEqual(['组件类型', '组件状态', '组件变体', '组件样式', '布局能力', '内容形态', 'uni-app x 扩展与验证'])
    const items = wrapper.findAll('.demo-group-item__title').map((node) => node.text())
    expect(items.slice(0, 14)).toEqual([
      '基础图文 · 周末出走',
      '内容更新与空状态',
      '图片加载失败与占位',
      '图片预览',
      '链接点击',
      '图片链接',
      '标签与 class 样式 · 一封邀请函',
      '主题与文字样式',
      '有序与嵌套列表',
      '宽表格横向滚动',
      '列宽与合并单元格',
      '编辑器内容',
      '音视频 · 有声旅行手记',
      '长文章 · 完整旅行手记'
    ])
    expect(items[14]).toBe('公开能力与锚点实测')
  })
  it('基础图文保留文本、图片、链接与主题覆盖', () => {
    const wrapper = mountPage()
    const article = wrapper.find('.page-rich-text__article')
    expect(article.text()).toContain('周末出走')
    expect(article.text()).toContain('走慢一点')
    expect(article.findAll('.wd-rich-text__image-box').length).toBe(1)
    expect(article.findAll('.wd-rich-text__link-text').length).toBe(1)
    const rich = wrapper.findAllComponents({ name: 'wd-rich-text' }).find((node) => node.props('content') === content.articleContent)
    expect(rich?.props('tagStyle')).toEqual(articleTagStyle)
    expect(rich?.props('classStyles')).toEqual(journalStyles)
    expect(rich?.props('customStyle')).toContain('--wot-rich-text-link-color')
    expect(rich?.props('selectable')).toBe(true)
  })
  it('内容更新、清空与恢复使用同一实例并展示空态插槽', async () => {
    const wrapper = mountPage()
    const dynamic = () => wrapper.find('.page-rich-text__dynamic')
    expect(dynamic().text()).toContain('周末来信')
    await clickButton(wrapper, '更新来信')
    await nextTick()
    expect(dynamic().text()).toContain('计划已更新')
    await clickButton(wrapper, '清空内容')
    await nextTick()
    expect(dynamic().text()).toContain('还没有新的来信，去看看窗外吧。')
    await clickButton(wrapper, '恢复来信')
    await nextTick()
    expect(dynamic().text()).toContain('周末来信')
  })
  it('图片失败、预览与图片链接示例保留占位和反馈', async () => {
    const wrapper = mountPage()
    await flushPromises()
    const failed = wrapper.findAll('.wd-rich-text__image-box.is-error')
    expect(failed.length).toBeGreaterThanOrEqual(1)
    const preview = wrapper.findAllComponents({ name: 'wd-rich-text' }).find((node) => node.props('loadingImage'))
    expect(preview?.props('lazyLoad')).toBe(true)
    const imageLinkRich = wrapper.findAllComponents({ name: 'wd-rich-text' }).find((node) => node.props('content') === content.customImageContent)
    await imageLinkRich!.find('.wd-rich-text__image-box').trigger('click')
    expect(wrapper.text()).toContain('你打开了「山野手记」的阅读入口。')
  })
  it('链接、邀请与提示反馈由真实事件驱动', async () => {
    const wrapper = mountPage()
    const linkRich = wrapper.findAllComponents({ name: 'wd-rich-text' }).find((node) => node.props('content') === content.linkContent)
    await linkRich!.findAll('.wd-rich-text__link-text')[0].trigger('click')
    expect(wrapper.text()).toContain('清单已打开：带上饮水和轻外套，轻装出发。')
    const invitation = wrapper.findAllComponents({ name: 'wd-rich-text' }).find((node) => node.props('tagStyle') === invitationTagStyle)
    expect(invitation?.props('classStyles')).toEqual(invitationStyles)
  })
  it('主题切换改用 config-provider 主题，字号行高变量生效', async () => {
    const wrapper = mountPage()
    const provider = wrapper.findAllComponents({ name: 'wd-config-provider' })
    expect(provider.length).toBeGreaterThanOrEqual(1)
    expect(provider[0].props('theme')).toBe('light')
    await clickButton(wrapper, '切换深色')
    await nextTick()
    expect(wrapper.findComponent({ name: 'wd-config-provider' }).props('theme')).toBe('dark')
    const themeRich = wrapper.findAllComponents({ name: 'wd-rich-text' }).find((node) => (node.props('customStyle') || '').includes('font-size:16px'))
    expect(themeRich).toBeTruthy()
    expect(wrapper.text()).toContain('切换浅色')
  })
  it('编辑器示例单块切换并保留反馈', async () => {
    const wrapper = mountPage()
    const editor = () => wrapper.find('.page-rich-text__editor-content')
    expect(editor().text()).toContain('给周末，一点留白')
    await clickButton(wrapper, 'wangEditor')
    await nextTick()
    expect(editor().text()).toContain('一份轻装出行提案')
    expect(editor().text()).not.toContain('给周末，一点留白')
    await clickButton(wrapper, 'TinyMCE')
    await nextTick()
    expect(editor().text()).toContain('WeekendJournal_AWalkByTheLake')
    const link = editor().findAll('.wd-rich-text__link-text')[0]
    await link.trigger('click')
    expect(wrapper.text()).toContain('清单已备好，下一站，去见山。')
  })
  it('宽表格横向滚动与合并单元格链接可交互', async () => {
    const wrapper = mountPage()
    const tableCell = wrapper.findAllComponents({ name: 'wd-rich-text' }).find((node) => node.props('content') === content.mergedTableContent)
    expect(tableCell?.findAll('.wd-rich-text__table-row').length).toBe(4)
    await tableCell!.find('.wd-rich-text__link-text').trigger('click')
    expect(wrapper.text()).toContain('轻徒步准备：舒适的鞋、饮水和一件外套。')
  })
})

describe('Demo 音视频与长文', () => {
  function installMediaUni() {
    const videoContext = { play: vi.fn(), pause: vi.fn(), seek: vi.fn() }
    const audio = {
      src: '',
      currentTime: 0,
      duration: 12,
      play: vi.fn(),
      pause: vi.fn(),
      stop: vi.fn(),
      destroy: vi.fn(),
      seek: vi.fn(),
      onPlay: vi.fn(),
      onPause: vi.fn(),
      onEnded: vi.fn(),
      onTimeUpdate: vi.fn(),
      onError: vi.fn(),
      offPlay: vi.fn(),
      offPause: vi.fn(),
      offEnded: vi.fn(),
      offTimeUpdate: vi.fn(),
      offError: vi.fn()
    }
    const query: Record<string, unknown> = {
      in: () => query,
      select: () => ({
        boundingClientRect: (callback?: (rect: unknown) => void) => {
          callback?.({ top: 320, left: 0, width: 300, height: 100 })
          return query
        }
      }),
      selectViewport: () => ({
        scrollOffset: (callback?: (offset: unknown) => void) => {
          callback?.({ scrollTop: 120 })
          return query
        }
      }),
      exec: () => {}
    }
    const pageScrollTo = vi.fn((options: { success?: () => void }) => options.success?.())
    vi.stubGlobal('uni', {
      createVideoContext: vi.fn(() => videoContext),
      createInnerAudioContext: vi.fn(() => audio),
      createSelectorQuery: () => query,
      previewImage: vi.fn(),
      pageScrollTo
    })
    return { videoContext, audio, pageScrollTo }
  }

  it('音视频示例渲染两段媒体，选择片段只定位不播放', async () => {
    const { pageScrollTo, videoContext } = installMediaUni()
    const wrapper = mountPage()
    await flushPromises()
    const media = wrapper.find('.page-rich-text__media')
    expect(media.findAll('.wd-rich-text__media').length).toBe(2)
    expect(media.findAll('video').length).toBe(1)
    expect(media.find('.wd-rich-text__audio-control').text()).toContain('▶ 阅读时，听一段轻音乐')
    await clickButton(wrapper, '旅途片段')
    await flushPromises()
    expect(pageScrollTo).toHaveBeenCalled()
    expect(videoContext.play).not.toHaveBeenCalled()
    expect(media.find('.page-rich-text__media-controls').text()).toContain('旅途片段 · 待播放 · 0 / 0 秒')
  })
  it('外部按钮发送播放/暂停/跳转指令，并展示平台事件状态', async () => {
    const { videoContext } = installMediaUni()
    const wrapper = mountPage()
    await flushPromises()
    const media = wrapper.find('.page-rich-text__media')
    await clickButton(wrapper, '播放片段')
    expect(videoContext.play).toHaveBeenCalledOnce()
    await media.find('video').trigger('play')
    await nextTick()
    expect(media.find('.page-rich-text__media-controls').text()).toContain('旅途片段 · 播放中')
    await clickButton(wrapper, '暂停片段')
    expect(videoContext.pause).toHaveBeenCalled()
    await media.find('video').trigger('pause')
    await nextTick()
    expect(media.find('.page-rich-text__media-controls').text()).toContain('旅途片段 · 已暂停')
    await clickButton(wrapper, '跳至 5 秒')
    expect(wrapper.text()).toContain('已请求跳转至 5 秒，以实际播放进度为准。')
  })
  it('页面隐藏、返回和卸载时都会暂停富文本音频', async () => {
    const { audio } = installMediaUni()
    const wrapper = mountPage()
    await flushPromises()

    pageHooks.hide.forEach((callback) => callback())
    expect(audio.pause).toHaveBeenCalled()

    audio.pause.mockClear()
    const backResults = pageHooks.back.map((callback) => callback())
    expect(backResults).toContain(false)
    expect(audio.pause).toHaveBeenCalled()

    audio.pause.mockClear()
    pageHooks.unload.forEach((callback) => callback())
    expect(audio.pause).toHaveBeenCalled()
    await wrapper.unmount()
  })
  it('长文按需展开、目录来自 load 事件、章节与回到首章都按 offset 定位', async () => {
    const { pageScrollTo } = installMediaUni()
    const wrapper = mountPage()
    await flushPromises()
    expect(wrapper.find('.page-rich-text__long').exists()).toBe(false)
    await clickButton(wrapper, '展开完整手记')
    await flushPromises()
    expect(wrapper.find('.page-rich-text__long').exists()).toBe(true)
    const directory = wrapper.find('.page-rich-text__directory')
    expect(directory.findAll('button').map((node) => node.text())).toEqual([
      '01 / 晨光',
      '02 / 入林',
      '03 / 见湖',
      '04 / 午后',
      '05 / 拾光',
      '06 / 归途'
    ])
    await clickButton(wrapper, '03 / 见湖')
    await flushPromises()
    expect(pageScrollTo).toHaveBeenCalled()
    const long = wrapper.find('.page-rich-text__long')
    await long.findAll('.wd-rich-text__link-text')[0].trigger('click')
    await flushPromises()
    expect(pageScrollTo.mock.calls.length).toBeGreaterThanOrEqual(2)
    await clickButton(wrapper, '收起手记，回到开头')
    await flushPromises()
    expect(wrapper.find('.page-rich-text__long').exists()).toBe(false)
  })
  it('平台诊断显示能力探测并给出未展开长文时的明确提示', async () => {
    installMediaUni()
    const wrapper = mountPage()
    await flushPromises()
    expect(wrapper.text()).toContain('能力探测：图片预览 可用')
    await clickButton(wrapper, '测量媒体锚点')
    await flushPromises()
    expect(wrapper.text()).toContain('媒体锚点 trip-video')
    await clickButton(wrapper, '测量长文首章锚点')
    await flushPromises()
    expect(wrapper.text()).toContain('长文章尚未展开或目录为空')
  })
})
