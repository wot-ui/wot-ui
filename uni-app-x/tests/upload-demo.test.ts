import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import UploadPage from '../pages/upload/index.uvue'
import WdForm from '../uni_modules/wot-ui-x/components/wd-form/wd-form.vue'
import WdFormItem from '../uni_modules/wot-ui-x/components/wd-form-item/wd-form-item.vue'
import WdUpload from '../uni_modules/wot-ui-x/components/wd-upload/wd-upload.vue'

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[], unload: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onUnload: (callback: () => void) => pageHooks.unload.push(callback)
}))

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const pageGlobal = { components: { DemoGroup, DemoGroupItem, 'scroll-view': scrollViewStub } }

async function flush(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

let native: Record<string, ReturnType<typeof vi.fn<any[], any>>>

beforeEach(() => {
  native = {
    chooseImage: vi.fn((options: any) => options.success?.({ tempFiles: [] })),
    chooseMedia: vi.fn((options: any) => options.success?.({ tempFiles: [] })),
    chooseVideo: vi.fn((options: any) => options.success?.({ tempFilePath: '', size: 0 })),
    chooseFile: vi.fn((options: any) => options.success?.({ tempFiles: [] })),
    chooseMessageFile: vi.fn((options: any) => options.success?.({ tempFiles: [] })),
    uploadFile: vi.fn(() => ({ abort: vi.fn(), onProgressUpdate: vi.fn() })),
    previewImage: vi.fn(),
    previewMedia: vi.fn(),
    openDocument: vi.fn(),
    getSystemInfoSync: vi.fn(() => ({ windowWidth: 390, windowHeight: 800, safeArea: { bottom: 800 } })),
    createSelectorQuery: vi.fn(() => {
      const query: any = {
        in: () => query,
        select: () => query,
        boundingClientRect: (callback: (rect: unknown) => void) => {
          callback({ width: 390, height: 800 })
          return query
        },
        exec: () => {}
      }
      return query
    })
  }
  vi.stubGlobal('uni', native)
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  pageHooks.unload.length = 0
})

function mountPage() {
  return mount(UploadPage, { global: pageGlobal })
}

describe('Upload 正式 Demo 页面（jsdom 仅验证结构与交互逻辑，不代表原生渲染）', () => {
  const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'

  it('保留旧版分组与示例顺序，Form 禁用继承放在末尾扩展组', async () => {
    const wrapper = mountPage()
    await flush()
    expect(wrapper.findAll('.demo-group__title').map((item) => item.text())).toEqual([
      '组件类型',
      '组件状态',
      '组件变体',
      '组件样式',
      '特殊样式',
      'uni-app x 扩展与验证'
    ])
    const items = wrapper.findAll('.demo-group-item__title').map((item) => item.text())
    expect(items.slice(0, 2)).toEqual(['基本用法', '上传视频'])
    const disabledIndex = items.indexOf('禁用')
    expect(disabledIndex).toBeGreaterThan(0)
    expect(items[disabledIndex + 1]).toBe('手动触发上传')
    expect(items.slice(-3)).toEqual(['Form 禁用继承', '本地接收端与中止上传', '尚未迁移的能力'])
    const extensions = wrapper.findAll('.demo-group').at(-1)!
    expect(extensions.findComponent(WdForm).exists()).toBe(true)
  })

  it('旧初始文件列表保持：基本用法为 panda，多选保留原图', async () => {
    const wrapper = mountPage()
    await flush()
    const uploads = wrapper.findAllComponents(WdUpload)
    expect(uploads[0].props('fileList')).toEqual([{ url: 'https://wot-ui.cn/assets/panda.jpg' }])
    expect(uploads[0].props('accept')).toBe('image')
    expect(uploads[0].props('imageMode')).toBe('aspectFill')
    const multiple = uploads.find((item) => item.props('multiple') === true && item.props('fileList')?.length === 1)
    expect(multiple?.props('fileList')).toEqual([
      {
        url: 'https://img12.360buyimg.com//n0/jfs/t1/29118/6/4823/55969/5c35c16bE7c262192/c9fdecec4b419355.jpg'
      }
    ])
  })

  it('Form 禁用继承真实生效，FormItem 显式 false 覆盖并恢复选择入口', async () => {
    const wrapper = mountPage()
    await flush()
    const form = wrapper.findComponent(WdForm)
    expect(form.exists()).toBe(true)
    expect(form.props('disabled')).toBe(true)
    expect(form.props('model')).toEqual({ inherit: '', override: '' })
    const formItems = wrapper.findAllComponents(WdFormItem)
    expect(formItems).toHaveLength(2)
    expect(formItems.map((item) => item.props('title'))).toEqual(['继承 Form 禁用', '显式 false 覆盖'])
    expect(formItems.map((item) => item.props('disabled'))).toEqual([undefined, false])

    const uploads = form.findAllComponents(WdUpload)
    expect(uploads).toHaveLength(2)
    expect(uploads[0].find('.wd-upload__evoke--disabled').exists()).toBe(true)
    expect(uploads[1].find('.wd-upload__evoke--disabled').exists()).toBe(false)

    const chooseApi = platform === 'mp-weixin' ? native.chooseMedia : native.chooseImage
    await uploads[0].get('.wd-upload__evoke').trigger('click')
    await flush()
    expect(chooseApi).not.toHaveBeenCalled()

    await uploads[1].get('.wd-upload__evoke').trigger('click')
    await flush()
    expect(chooseApi).toHaveBeenCalledTimes(1)
  })

  it('显式 disabled 示例仍由组件自身禁用，不依赖 Form', async () => {
    const wrapper = mountPage()
    await flush()
    const explicit = wrapper.findAllComponents(WdUpload).find((item) => item.props('disabled') === true)
    expect(explicit).toBeTruthy()
    expect(explicit!.find('.wd-upload__evoke--disabled').exists()).toBe(true)
  })

  it('PrivacyPopup 未迁移不伪造，页面明确说明其旧工程来源', async () => {
    const wrapper = mountPage()
    await flush()
    expect(wrapper.find('.wd-privacy-popup').exists()).toBe(false)
    const text = wrapper.text()
    expect(text).toContain('PrivacyPopup')
    expect(text).toContain('src/components/wd-privacy-popup')
    expect(text).not.toContain('Form 禁用继承、PrivacyPopup 授权组合待依赖迁移')
    expect(text).toContain('http://127.0.0.1:18720/upload')
  })
})
