import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import ImagePreview from '../uni_modules/wot-ui-x/components/wd-image-preview/wd-image-preview.vue'
import { createPreviewVideoContext } from '../uni_modules/wot-ui-x/components/wd-video-preview/video-context'
import VideoPreview from '../uni_modules/wot-ui-x/components/wd-video-preview/wd-video-preview.vue'
import PreviewGallery from '../uni_modules/wot-ui-x/components/wd-image-preview/preview-gallery.vue'
import Swiper from '../uni_modules/wot-ui-x/components/wd-swiper/wd-swiper.vue'
import { useImagePreview, getImageUrl } from '../uni_modules/wot-ui-x/components/wd-image-preview'
import { useVideoPreview } from '../uni_modules/wot-ui-x/components/wd-video-preview'
import { providePageScrollLock } from '../uni_modules/wot-ui-x/composables/use-page-scroll-lock'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

const hooks = vi.hoisted(() => ({ hide: [] as Array<() => void>, show: [] as Array<() => void> }))
vi.mock('@dcloudio/uni-app', () => ({ onHide: (fn: () => void) => hooks.hide.push(fn), onShow: (fn: () => void) => hooks.show.push(fn) }))
enableAutoUnmount(afterEach)
const settle = async () => {
  for (let i = 0; i < 12; i++) await nextTick()
}
const contexts: Array<{
  pause: ReturnType<typeof vi.fn>
  stop: ReturnType<typeof vi.fn>
  requestFullScreen: ReturnType<typeof vi.fn>
  exitFullScreen: ReturnType<typeof vi.fn>
}> = []
beforeEach(() => {
  hooks.hide = []
  hooks.show = []
  contexts.length = 0
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', {
    createSelectorQuery: () => {
      const query: any = {
        in: () => query,
        select: () => query,
        boundingClientRect: () => query,
        exec: (done: any) => done([{ top: 0, left: 0, width: 300, height: 600 }])
      }
      return query
    },
    createVideoContext: vi.fn(() => {
      const ctx = { pause: vi.fn(), stop: vi.fn(), requestFullScreen: vi.fn(), exitFullScreen: vi.fn() }
      contexts.push(ctx)
      return ctx
    })
  })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
const isWeixin = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin'
// 微信函数属性与原生 bind 事件分离。连字符键让 Vue 适配器保留属性，避免自动充当事件监听器。
function previewCallbackProps(props: Record<string, unknown>) {
  if (!isWeixin) return props
  const { onOpen, onClose, ...rest } = props
  return { ...rest, 'on-open': onOpen, 'on-close': onClose }
}

const image = (props: Record<string, unknown> = {}, slots = {}) =>
  mount(ImagePreview, { props: { rootPortal: false, ...previewCallbackProps(props) }, slots })
const video = (props: Record<string, unknown> = {}) => mount(VideoPreview, { props: { rootPortal: false, ...previewCallbackProps(props) } })
const images = ['one.jpg', 'two.jpg', 'three.jpg']
const isTrack = process.env.WOT_X_TEST_PLATFORM === 'app-harmony' || process.env.WOT_X_TEST_UTS_PLATFORM === 'app-android'
const isApp = ['app', 'app-harmony'].includes(process.env.WOT_X_TEST_PLATFORM || '')
async function changeImage(w: ReturnType<typeof image>, current: number) {
  if (isTrack) w.vm.setActive(current)
  else if (isApp) await w.find('swiper').trigger('change', { detail: { current, source: 'touch' } })
  else w.findComponent(Swiper).vm.$emit('change', { current, source: 'touch' })
}

describe('ImagePreview 组件组合（Vue 适配，不代表原生）', () => {
  it('ref 数组/对象/默认 props，关闭清理，重开重置起点', async () => {
    const w = image({ images, startPosition: 1 })
    expect(w.find('.wd-image-preview').exists()).toBe(false)
    w.vm.open()
    await settle()
    expect(w.text()).toContain('2 / 3')
    w.vm.close()
    await settle()
    expect(w.find('image').exists()).toBe(false)
    w.vm.open(images)
    await settle()
    expect(w.text()).toContain('2 / 3')
    w.vm.open({ images, startPosition: 0 })
    await settle()
    expect(w.text()).toContain('1 / 3')
    expect(w.emitted('open')).toHaveLength(2)
  })
  it.skipIf(!isApp)('App 起始位置、图片顺序与 setActive 同步到原生 swiper', async () => {
    const w = image({ images, startPosition: 1 })
    w.vm.open()
    await settle()
    expect(isTrack ? String(w.findComponent(PreviewGallery).props('current')) : w.find('swiper').attributes('current')).toBe('1')
    expect(w.findAll(isTrack ? '.wd-image-preview__image' : 'swiper-item image').map((item) => item.attributes('src'))).toEqual(images)
    w.vm.setActive(2)
    await settle()
    expect(isTrack ? String(w.findComponent(PreviewGallery).props('current')) : w.find('swiper').attributes('current')).toBe('2')
    await changeImage(w, 0)
    await settle()
    expect(w.text()).toContain('1 / 3')
    expect(w.emitted('change')).toEqual(isTrack ? [[{ index: 2 }], [{ index: 0 }]] : [[{ index: 0 }]])
  })
  it('false 和 0 选项生效，图片点击事件后才关闭', async () => {
    const w = image()
    w.vm.open({ images, showIndex: false, loop: false, closeable: false, closeOnClick: false, zIndex: 0 })
    await settle()
    expect(w.find('.wd-image-preview__close').exists()).toBe(false)
    expect(w.text()).not.toContain('/ 3')
    if (isApp) expect(isTrack ? String(w.findComponent(PreviewGallery).props('loop')) : w.find('swiper').attributes('circular')).toBe('false')
    else expect(w.findComponent(Swiper).props('loop')).toBe(false)
    expect(w.find('.wd-image-preview').attributes('style')).toContain('z-index: 0')
    await w.find('image').trigger('click')
    expect(w.emitted('click')).toEqual([[{ index: 0 }]])
    expect(w.emitted('close')).toBeUndefined()
    w.vm.close()
    await settle()
    w.vm.open(images)
    await settle()
    await w.find('image').trigger('click')
    await settle()
    expect(w.emitted('close')).toHaveLength(2)
  })
  it('越界/空数组/动态缩短/setActive 无效下标都收敛到合法状态', async () => {
    const w = image({ images })
    w.vm.open({ startPosition: 100 })
    await settle()
    expect(w.text()).toContain('3 / 3')
    w.vm.setActive(-1)
    await settle()
    expect(w.text()).toContain('3 / 3')
    w.vm.setActive(1)
    await settle()
    expect(w.text()).toContain('2 / 3')
    w.vm.setActive(1.1)
    await settle()
    expect(w.text()).toContain('2 / 3')
    await w.setProps({ images: ['only.jpg'] })
    await settle()
    if (isApp) expect(isTrack ? String(w.findComponent(PreviewGallery).props('current')) : w.find('swiper').attributes('current')).toBe('0')
    else expect(w.findComponent(Swiper).props('current')).toBe(0)
    w.vm.open([])
    await settle()
    expect(w.findAll('image')).toHaveLength(0)
  })
  it('滑动后派生的点击不关闭，新一次轻触仍可关闭', async () => {
    const w = image()
    w.vm.open(images)
    await settle()
    if (isTrack) {
      const target = w.findAll('image')[0]
      await target.trigger('touchstart', { touches: [{ identifier: 1, clientX: 250, clientY: 100 }] })
      await target.trigger('touchmove', { touches: [{ identifier: 1, clientX: 30, clientY: 100 }] })
      await w.find('.wd-image-preview__native-swiper').trigger('touchend', { touches: [] })
    } else await changeImage(w, 1)
    await settle()
    await w.findAll('image')[1].trigger('click')
    expect(w.emitted('close')).toBeUndefined()
    expect(w.emitted('click')).toBeUndefined()
    expect(w.text()).toContain('2 / 3')
    await w.findAll('image')[1].trigger('touchstart', { touches: [{ clientX: 80, clientY: 80 }] })
    await w.findAll('image')[1].trigger('click')
    expect(w.emitted('close')).toHaveLength(1)
  })
  it('未跨页的拖动也不触发点击关闭，轻微手指抖动仍视为轻触', async () => {
    const w = image()
    w.vm.open(images)
    await settle()
    const target = w.find('image')
    await target.trigger('touchstart', { touches: [{ clientX: 80, clientY: 80 }] })
    await target.trigger('touchmove', { touches: [{ clientX: 95, clientY: 81 }] })
    await target.trigger('click')
    expect(w.emitted('close')).toBeUndefined()
    await target.trigger('touchstart', { touches: [{ clientX: 80, clientY: 80 }] })
    await target.trigger('touchmove', { touches: [{ clientX: 82, clientY: 81 }] })
    await target.trigger('click')
    expect(w.emitted('close')).toHaveLength(1)
  })
  it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'h5')('H5 非循环边界的鼠标拖动不误关，下一次点击正常关闭', async () => {
    const w = image()
    w.vm.open({ images, loop: false, startPosition: 2 })
    await settle()
    const target = w.findAll('image')[2]
    await target.trigger('mousedown', { clientX: 100, clientY: 80 })
    await target.trigger('mousemove', { clientX: 10, clientY: 80, buttons: 1 })
    await target.trigger('click')
    expect(w.emitted('close')).toBeUndefined()
    expect(w.text()).toContain('3 / 3')
    await target.trigger('mousedown', { clientX: 100, clientY: 80 })
    await target.trigger('click')
    expect(w.emitted('close')).toHaveLength(1)
  })
  it('切换与长按各发事件和 option 回调，图片位置与 URL 正确', async () => {
    const onChange = vi.fn()
    const onLongPress = vi.fn()
    const w = image()
    w.vm.open({ images, onChange, onLongPress })
    await settle()
    await changeImage(w, 2)
    await settle()
    expect(w.emitted('change')).toEqual([[{ index: 2 }]])
    expect(onChange).toHaveBeenCalledWith(2)
    await w.findAll('image')[1].trigger('longpress')
    expect(onLongPress).toHaveBeenCalledWith('two.jpg')
    expect(w.emitted('long-press')).toEqual([[{ image: 'two.jpg' }]])
  })
  it('close/indicator/default 插槽保留作用域且可关闭', async () => {
    const w = image(
      {},
      {
        close: ({ close }: any) => h('button', { onClick: close }, '关闭'),
        indicator: ({ current, total }: any) => h('text', `${current}:${total}`),
        default: ({ current, images }: any) => h('text', images[current])
      }
    )
    w.vm.open(images)
    await settle()
    expect(w.text()).toContain('0:3')
    expect(w.text()).toContain('one.jpg')
    await w.find('button').trigger('click')
    await settle()
    expect(w.emitted('close')).toHaveLength(1)
  })
  it('缺宿主不报打开成功；卸载后的 ref 调用无效', async () => {
    const w = image({ rootPortal: true })
    w.vm.open(images)
    await settle()
    expect(w.emitted('open')).toBeUndefined()
    expect(w.emitted('error')).toHaveLength(1)
    const api = w.vm
    w.unmount()
    api.open(images)
    expect(w.emitted('open')).toBeUndefined()
  })
  it('局部主题依赖实时解析，字重不是尺寸值', () => {
    const tokens = resolveTheme('light')
    expect(tokens['image-preview-index-font-weight']).toBe('600')
    expect(resolveTheme('light', { imagePreviewCloseColor: '#123456' })['image-preview-close-color']).toBe('#123456')
    expect(getImageUrl({ value: 'new.jpg' })).toBe('new.jpg')
    expect(getImageUrl({ url: 'old.jpg' })).toBe('old.jpg')
  })
  it('hook selector 与两页面隔离；卸载后 hook 不再写入', async () => {
    let a!: ReturnType<typeof useImagePreview>
    let b!: ReturnType<typeof useImagePreview>
    const Host = defineComponent({
      setup() {
        a = useImagePreview()
        b = useImagePreview('b')
        return () => h('view', [h(ImagePreview, { rootPortal: false }), h(ImagePreview, { rootPortal: false, selector: 'b' })])
      }
    })
    const w = mount(Host)
    const other = image()
    b.previewImage(images)
    await settle()
    expect(w.findAllComponents(ImagePreview)[0].find('image').exists()).toBe(false)
    expect(w.findAllComponents(ImagePreview)[1].findAll('image')).toHaveLength(3)
    expect(other.find('image').exists()).toBe(false)
    b.closeImagePreview()
    a.previewImage({ images, startPosition: 1 })
    await settle()
    expect(w.findAllComponents(ImagePreview)[0].text()).toContain('2 / 3')
    w.unmount()
    a.previewImage(images)
    b.closeImagePreview()
  })
  it('页面隐藏释放锁，恢复不重复 open，关闭仅释放自己的锁', async () => {
    let page!: ReturnType<typeof providePageScrollLock>
    const w = mount(
      defineComponent({
        setup() {
          page = providePageScrollLock()
          return () => h('view', [h(ImagePreview, { rootPortal: false }), h(ImagePreview, { rootPortal: false })])
        }
      })
    )
    const previews = w.findAllComponents(ImagePreview)
    previews.forEach((p) => p.vm.open(images))
    await settle()
    expect(page.locked.value).toBe(true)
    page.setActive(false)
    await settle()
    expect(page.locked.value).toBe(false)
    page.setActive(true)
    await settle()
    expect(previews[0].emitted('open')).toHaveLength(1)
    previews[0].vm.close()
    await settle()
    expect(page.locked.value).toBe(true)
    previews[1].vm.close()
    await settle()
    expect(page.locked.value).toBe(false)
  })
})

describe('VideoPreview 播放器生命周期', () => {
  it('原生上下文关闭时的异步失败转为 error，仍完整释放播放器', async () => {
    const w = video()
    w.vm.open({ url: 'a.mp4' })
    await settle()
    const failure = new Error('native player already detached')
    contexts[0].pause.mockRejectedValue(failure)
    w.vm.close()
    await settle()
    expect(contexts[0].stop).toHaveBeenCalledOnce()
    expect(w.find('video').exists()).toBe(false)
    expect(w.emitted('error')).toEqual([[failure]])
    expect(w.emitted('close')).toHaveLength(1)
  })
  it('就绪后创建独立公开上下文，关闭 pause/stop，换源分配新 id', async () => {
    const w = video()
    w.vm.open({ url: 'a.mp4', poster: 'a.jpg', title: '标题' })
    await settle()
    const firstId = w.find('video').attributes('id')
    expect(w.find('video').attributes('poster')).toBe('a.jpg')
    expect(uni.createVideoContext).toHaveBeenCalledWith(firstId, expect.anything())
    w.vm.open({ url: 'b.mp4' })
    await settle()
    expect(contexts[0].pause).toHaveBeenCalledOnce()
    expect(contexts[0].stop).toHaveBeenCalledOnce()
    expect(w.find('video').attributes('id')).not.toBe(firstId)
    w.vm.close()
    await settle()
    expect(contexts[1].stop).toHaveBeenCalledOnce()
    expect(w.find('video').exists()).toBe(false)
    expect(w.emitted('open')).toHaveLength(1)
    expect(w.emitted('close')).toHaveLength(1)
  })
  it('视频区点击不关闭，背景/关闭按钮有效；左右位置和 fullScreen=false 覆盖', async () => {
    const w = video({ fullScreen: true, closePosition: 'right-top' })
    w.vm.open({ url: 'a.mp4', fullScreen: false })
    await settle()
    expect(w.find('.wd-video-preview__video').attributes('style')).toContain('248px')
    expect(w.find('.wd-video-preview__close').classes()).toContain('wd-video-preview__close--right-top')
    await w.get('video').trigger('click')
    expect(w.emitted('close')).toBeUndefined()
    await w.find('.wd-video-preview__video').trigger('click')
    expect(w.emitted('close')).toBeUndefined()
    await w.find('.wd-video-preview__close').trigger('click')
    await settle()
    expect(w.emitted('close')).toHaveLength(1)
    w.vm.open({ url: 'a.mp4' })
    await settle()
    await w.find('.wd-video-preview').trigger('click')
    await settle()
    expect(w.emitted('close')).toHaveLength(2)
  })
  it('同帧打开关闭、卸载取消 nextTick 上下文创建，空 URL 不创建', async () => {
    const w = video()
    w.vm.open({ url: 'a.mp4' })
    w.vm.close()
    await settle()
    expect(contexts).toHaveLength(0)
    w.vm.open({ url: '' })
    await settle()
    expect(contexts).toHaveLength(0)
    w.vm.open({ url: 'b.mp4' })
    w.unmount()
    await settle()
    expect(contexts).toHaveLength(0)
  })
  it('隐藏暂停、全屏状态退出与卸载清理；不自动播放', async () => {
    const w = video()
    w.vm.open({ url: 'a.mp4', fullScreen: true })
    await settle()
    const app = ['app', 'app-harmony'].includes(process.env.WOT_X_TEST_PLATFORM || '')
    expect(contexts[0].requestFullScreen.mock.calls.length).toBe(app ? 1 : 0)
    await w.find('video').trigger('loadedmetadata')
    expect(contexts[0].requestFullScreen.mock.calls.length).toBe(app ? 2 : 0)
    await w.find('video').trigger('fullscreenchange', { detail: { fullScreen: true } })
    await w.find('video').trigger('loadedmetadata')
    expect(contexts[0].requestFullScreen.mock.calls.length).toBe(app ? 2 : 0)
    hooks.hide.forEach((fn) => fn())
    expect(contexts[0].pause).toHaveBeenCalled()
    expect(contexts[0].exitFullScreen).toHaveBeenCalled()
    hooks.show.forEach((fn) => fn())
    await settle()
    expect(contexts).toHaveLength(2)
    w.vm.open({ url: 'b.mp4' })
    await settle()
    expect(contexts).toHaveLength(3)
    w.unmount()
    expect(contexts.at(-1)!.stop).toHaveBeenCalled()
  })
  it('hook 多实例回调分别触发，关闭保留此次 callback，重开不沿用上次数据', async () => {
    let preview!: ReturnType<typeof useVideoPreview>
    const opened = vi.fn()
    const closed = vi.fn()
    const w = mount(
      defineComponent({
        setup() {
          preview = useVideoPreview('sub')
          return () => h('view', [h(VideoPreview, { rootPortal: false }), h(VideoPreview, { rootPortal: false, selector: 'sub' })])
        }
      })
    )
    preview.previewVideo({ url: 'a.mp4', onOpen: opened, onClose: closed })
    await settle()
    expect(w.findAllComponents(VideoPreview)[0].find('video').exists()).toBe(false)
    expect(opened).toHaveBeenCalledOnce()
    preview.closeVideoPreview()
    await settle()
    expect(closed).toHaveBeenCalledOnce()
    preview.previewVideo({ url: 'b.mp4' })
    await settle()
    expect(w.find('video').attributes('poster')).toBe('')
    w.unmount()
    preview.previewVideo({ url: 'late.mp4' })
  })
})

describe('VideoPreview 打开回调回归', () => {
  it('同一个 open 回调作为监听器和请求选项时只执行一次', async () => {
    const listener = vi.fn()
    const w = video({ onOpen: listener })
    w.vm.open({ url: 'preview.mp4', onOpen: listener })
    await settle()
    expect(listener).toHaveBeenCalledOnce()
    expect(w.emitted('open')).toHaveLength(1)
  })

  it('open 监听器重入时仍调用本次开启的选项回调', async () => {
    const previous = vi.fn()
    const next = vi.fn()
    const listener = vi.fn(() => w.vm.open({ url: 'next.mp4', onOpen: next }))
    const w = video({ onOpen: listener })
    w.vm.open({ url: 'previous.mp4', onOpen: previous })
    await settle()
    expect(listener).toHaveBeenCalledOnce()
    expect(previous).toHaveBeenCalledOnce()
    expect(next).not.toHaveBeenCalled()
  })

  it('独立 open 闭包各调用一次并保留监听器优先顺序', async () => {
    const order: string[] = []
    const createCallback = (label: string) =>
      function notify() {
        order.push(label)
      }
    const listener = createCallback('listener')
    const callback = createCallback('option')
    expect(listener).not.toBe(callback)
    expect(listener.toString()).toBe(callback.toString())
    const w = video({ onOpen: listener })
    w.vm.open({ url: 'preview.mp4', onOpen: callback })
    await settle()
    expect(order).toEqual(['listener', 'option'])
  })
})

describe.each(['image', 'video'] as const)('%s preview 关闭回调回归', (kind) => {
  const create = (onClose: () => void) => (kind === 'image' ? image({ onClose }) : video({ onClose }))
  const input = { images, url: 'preview.mp4' }

  it('监听器每次关闭只触发一次，连续关闭无效，重开仍能关闭', async () => {
    const listener = vi.fn()
    const w = create(listener)
    w.vm.open(input)
    await settle()
    w.vm.close()
    w.vm.close()
    await settle()
    expect(listener).toHaveBeenCalledOnce()
    expect(w.emitted('close')).toHaveLength(1)
    w.vm.open(input)
    await settle()
    w.vm.close()
    await settle()
    expect(listener).toHaveBeenCalledTimes(2)
    expect(w.emitted('close')).toHaveLength(2)
  })

  it('独立请求回调与监听器各调用一次，下次请求不沿用旧回调', async () => {
    const listener = vi.fn()
    const callback = vi.fn()
    const w = create(listener)
    w.vm.open({ ...input, onClose: callback })
    await settle()
    w.vm.close()
    await settle()
    expect(listener).toHaveBeenCalledOnce()
    expect(callback).toHaveBeenCalledOnce()
    w.vm.open(input)
    await settle()
    w.vm.close()
    await settle()
    expect(listener).toHaveBeenCalledTimes(2)
    expect(callback).toHaveBeenCalledOnce()
  })

  it('请求与监听器使用同一函数时只调用一次', async () => {
    const listener = vi.fn()
    const w = create(listener)
    w.vm.open({ ...input, onClose: listener })
    await settle()
    w.vm.close()
    await settle()
    expect(listener).toHaveBeenCalledOnce()
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('同名且源码相同的独立闭包各调用一次，不能按函数内容去重', async () => {
    const order: string[] = []
    const createCallback = (label: string) =>
      function notify() {
        order.push(label)
      }
    const listener = createCallback('listener')
    const callback = createCallback('option')
    expect(listener).not.toBe(callback)
    expect(listener.name).toBe(callback.name)
    expect(listener.toString()).toBe(callback.toString())
    const w = create(listener)
    w.vm.open({ ...input, onClose: callback })
    await settle()
    w.vm.close()
    await settle()
    expect(order).toEqual(['listener', 'option'])
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('监听器重开预览时仍调用本次关闭的请求回调', async () => {
    const previous = vi.fn()
    const next = vi.fn()
    const listener = vi.fn(() => {
      if (listener.mock.calls.length === 1) w.vm.open({ ...input, onClose: next })
    })
    const w = create(listener)
    w.vm.open({ ...input, onClose: previous })
    await settle()
    w.vm.close()
    await settle()
    expect(previous).toHaveBeenCalledOnce()
    expect(next).not.toHaveBeenCalled()
  })
})

describe('callback 与宿主错误契约', () => {
  it('open 监听器重入时仍调用本次开启的选项回调', async () => {
    const previous = vi.fn()
    const next = vi.fn()
    const listener = vi.fn(() => w.vm.open({ images, onOpen: next }))
    const w = image({ onOpen: listener })
    w.vm.open({ images, onOpen: previous })
    await settle()
    expect(listener).toHaveBeenCalledOnce()
    expect(previous).toHaveBeenCalledOnce()
    expect(next).not.toHaveBeenCalled()
  })

  it('open 与 close 监听器各调用一次，独立选项回调保留顺序', async () => {
    const onOpen = vi.fn()
    const onClose = vi.fn()
    const w = image({ onOpen, onClose })
    w.vm.open(images)
    await settle()
    expect(onOpen).toHaveBeenCalledOnce()
    w.vm.close()
    await settle()
    expect(onClose).toHaveBeenCalledOnce()
    const order: string[] = []
    await w.setProps({ [isWeixin ? 'on-open' : 'onOpen']: () => order.push('listener') })
    w.vm.open({ images, onOpen: () => order.push('option') })
    await settle()
    expect(order).toEqual(['listener', 'option'])
  })
  it('旧 video 原生错误不假装成功，当前播放源错误可观察', async () => {
    const w = video()
    w.vm.open({ url: 'broken.mp4' })
    await settle()
    await w.find('video').trigger('error', { detail: { errMsg: 'unsupported codec' } })
    expect(w.emitted('error')).toHaveLength(1)
    w.vm.close()
    await settle()
    expect(w.emitted('close')).toHaveLength(1)
  })
})

describe('VideoPreview 原生公开实例降级', () => {
  it('查询为空时接受显式传入的完整播放器引用，保留方法 this', () => {
    vi.mocked(uni.createVideoContext).mockReturnValue(undefined as never)
    const player = { pause: vi.fn(), stop: vi.fn(), requestFullScreen: vi.fn(), exitFullScreen: vi.fn() }
    const context = createPreviewVideoContext('video', {}, player)
    expect(context).toBe(player)
    context!.requestFullScreen({ direction: 0 })
    expect(player.requestFullScreen.mock.instances[0]).toBe(player)
    expect(createPreviewVideoContext('video', {})).toBeUndefined()
    expect(createPreviewVideoContext('video', {}, { pause: vi.fn() })).toBeUndefined()
  })
  it('正常公开上下文优先，避免误绑定另一个模板节点', () => {
    const player = { pause: vi.fn(), stop: vi.fn(), requestFullScreen: vi.fn(), exitFullScreen: vi.fn() }
    const context = createPreviewVideoContext('video', {}, player)
    expect(context).toBe(contexts[0])
    expect(context).not.toBe(player)
  })
})

describe('懒加载动画路径', () => {
  it.runIf(process.env.WOT_X_TEST_UTS_PLATFORM === 'app-ios')('iOS 提前挂载全部图片，换源释放旧图片身份', async () => {
    const w = image()
    const images = Array.from({ length: 30 }, (_, index) => `${index}.jpg`)
    w.vm.open({ images, startPosition: 29, lazyLoad: true })
    await settle()
    expect(w.findAll('image').map((image) => image.attributes('src'))).toEqual(images)
    w.vm.open({ images: ['replacement.jpg'], lazyLoad: true })
    await settle()
    expect(w.findAll('image').map((image) => image.attributes('src'))).toEqual(['replacement.jpg'])
  })
  it.skipIf(!isTrack)('跨项动画保留途经图片，Android 首次全量挂载', async () => {
    const w = image()
    w.vm.open({ images: Array.from({ length: 30 }, (_, i) => `${i}.jpg`), startPosition: 29, lazyLoad: true, loop: true })
    await settle()
    expect(
      w
        .findAll('image')
        .map((x) => x.attributes('src'))
        .sort()
    ).toEqual(
      process.env.WOT_X_TEST_UTS_PLATFORM === 'app-android'
        ? Array.from({ length: 30 }, (_, index) => `${index}.jpg`).sort()
        : ['0.jpg', '28.jpg', '29.jpg']
    )
    w.vm.setActive(15)
    await settle()
    const loaded = w.findAll('image').map((x) => x.attributes('src'))
    for (let i = 14; i < 30; i++) expect(loaded, `路径 ${i}`).toContain(`${i}.jpg`)
  })
  it('同一个 open 回调作为监听器和请求选项时只执行一次', async () => {
    const listener = vi.fn()
    const w = image({ onOpen: listener })
    w.vm.open({ images, onOpen: listener })
    await settle()
    expect(listener).toHaveBeenCalledOnce()
  })
})

it.skipIf(process.env.WOT_X_TEST_UTS_PLATFORM !== 'app-android')('Android 滑动期间忽略原生误发长按，新的按压仍正常', async () => {
  const onLongPress = vi.fn()
  const wrapper = image()
  wrapper.vm.open({ images, onLongPress })
  await settle()
  const gallery = wrapper.getComponent(PreviewGallery)
  gallery.vm.$emit('touchstart', { touches: [{ clientX: 0, clientY: 0 }] })
  gallery.vm.$emit('touchmove', { touches: [{ clientX: 80, clientY: 0 }] })
  gallery.vm.$emit('image-longpress', images[0])
  expect(wrapper.emitted('long-press')).toBeUndefined()
  expect(onLongPress).not.toHaveBeenCalled()
  gallery.vm.$emit('touchstart', { touches: [{ clientX: 80, clientY: 0 }] })
  gallery.vm.$emit('image-longpress', images[0])
  expect(wrapper.emitted('long-press')).toEqual([[{ image: images[0] }]])
  expect(onLongPress).toHaveBeenCalledTimes(1)
  expect(onLongPress).toHaveBeenCalledWith(images[0])
})
