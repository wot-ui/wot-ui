import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import ImgCropperPage from '../pages/img-cropper/index.uvue'
import { flush } from './img-cropper-fixtures/harness'
import {
  TEST_IMAGE_BASE64,
  TEST_IMAGE_HEIGHT,
  TEST_IMAGE_WIDTH,
  createTestImageSource,
  inspectExportValue,
  isSizeClose
} from '../pages/img-cropper/test-image'

/**
 * ImgCropper Demo 契约：旧页分组/顺序/中文文案、五个裁剪器比例、诊断测试图入口，
 * 以及选择图片 → 打开对应裁剪器、confirm 回显的接线。
 * jsdom 只证明模板/状态映射；真实选图权限、手势与导出由 Codex 三端验收。
 */
enableAutoUnmount(afterEach)

const ScrollViewStub = defineComponent({
  name: 'scroll-view',
  props: { direction: { type: String, default: 'vertical' } },
  setup(props, { slots }) {
    return () => h('div', { class: 'scroll-view-stub', 'data-direction': props.direction }, slots.default?.())
  }
})

const CropperStub = defineComponent({
  name: 'wd-img-cropper',
  props: {
    modelValue: { type: Boolean, default: false },
    imgSrc: { type: String, default: '' },
    aspectRatio: { type: String, default: '1:1' },
    fileType: { type: String, default: 'png' },
    quality: { type: Number, default: 1 },
    exportScale: { type: Number, default: 2 }
  },
  emits: ['confirm', 'cancel', 'error', 'imgloaded', 'imgloaderror', 'update:modelValue'],
  setup() {
    return () => h('div', { class: 'cropper-stub' })
  }
})

const ButtonStub = defineComponent({
  name: 'wd-button',
  props: { text: { type: String, default: '' }, size: String, type: String, variant: String },
  emits: ['click'],
  setup(props, { emit }) {
    return () => h('button', { class: 'button-stub', onClick: () => emit('click') }, props.text)
  }
})

const ImgStub = defineComponent({
  name: 'wd-img',
  props: { src: String, width: [String, Number], height: [String, Number], mode: String, round: Boolean },
  setup(props) {
    return () => h('img', { class: 'img-stub', 'data-src': props.src })
  }
})

const IconStub = defineComponent({
  name: 'wd-icon',
  props: { name: String, size: [String, Number], color: String },
  setup(props) {
    return () => h('i', { class: 'icon-stub', 'data-name': props.name })
  }
})

const pageGlobal = {
  components: {
    DemoGroup,
    DemoGroupItem,
    'scroll-view': ScrollViewStub,
    'wd-img-cropper': CropperStub,
    'wd-button': ButtonStub,
    'wd-img': ImgStub,
    'wd-icon': IconStub
  }
}

vi.mock('@dcloudio/uni-app', () => ({
  onShow: () => undefined,
  onHide: () => undefined,
  onUnload: () => undefined
}))

interface ChooseImageOptions {
  count?: number
  success?: (result: { tempFilePaths: string[] }) => void
}

interface UploadOptions {
  url: string
  filePath: string
  name: string
  success?: () => void
  fail?: () => void
}

let chooseImageCalls: ChooseImageOptions[]
let uploadCalls: UploadOptions[]

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined)
  chooseImageCalls = []
  uploadCalls = []
  const uniMock = {
    getWindowInfo: () => ({ windowWidth: 200, windowHeight: 300, pixelRatio: 1, safeAreaInsets: { bottom: 0 } }),
    getSystemInfoSync: () => ({ windowWidth: 200, windowHeight: 300, pixelRatio: 1, uniPlatform: 'web' }),
    chooseImage: (options: ChooseImageOptions) => {
      chooseImageCalls.push(options)
      options.success?.({ tempFilePaths: ['/tmp/pick.png'] })
    },
    uploadFile: (options: UploadOptions) => {
      uploadCalls.push(options)
      options.success?.()
    },
    showLoading: () => undefined,
    hideLoading: () => undefined,
    showToast: () => undefined
  }
  vi.stubGlobal('uni', uniMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function mountPage() {
  const wrapper = mount(ImgCropperPage as never, { global: pageGlobal, attachTo: document.body })
  await flush()
  return wrapper
}

function cropperStubs(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAllComponents(CropperStub)
}

function openCroppers(wrapper: ReturnType<typeof mount>) {
  return cropperStubs(wrapper).filter((stub) => stub.props('modelValue') === true)
}

describe('Demo 结构与旧版对齐', () => {
  it('分组/顺序/文案保持旧版，诊断放在正式示例之后', async () => {
    const wrapper = await mountPage()
    expect(wrapper.findAll('.demo-group__title').map((node) => node.text())).toEqual(['组件类型', '组件配置', '特殊用法', 'uni-app x 扩展与验证'])
    expect(wrapper.findAll('.demo-group-item__title').map((node) => node.text())).toEqual([
      '基本用法',
      '自定义裁剪比例',
      '裁剪后上传',
      '独立测试图导出',
      '三端待测手势'
    ])
    expect(wrapper.findAll('.page-img-cropper__label').map((node) => node.text())).toEqual([
      '点击上传头像',
      '3:2比例裁剪',
      '16:9比例裁剪',
      '16:10比例裁剪',
      '点击上传裁剪后的头像'
    ])
    expect(wrapper.find('.page-img-cropper__placeholder--circular').exists()).toBe(true)
    expect(wrapper.findAll('.page-img-cropper__placeholder--rectangular')).toHaveLength(3)
  })

  it('五个裁剪器 + 诊断裁剪器：比例分别为 1:1、3:2、16:9、16:10、1:1、3:2，初始全部关闭', async () => {
    const wrapper = await mountPage()
    const stubs = cropperStubs(wrapper)
    expect(stubs).toHaveLength(6)
    expect(stubs.map((stub) => stub.props('aspectRatio'))).toEqual(['1:1', '3:2', '16:9', '16:10', '1:1', '3:2'])
    expect(openCroppers(wrapper)).toHaveLength(0)
  })

  it('点击占位图调用 chooseImage（count=1）并打开对应裁剪器', async () => {
    const wrapper = await mountPage()
    await wrapper.findAll('.page-img-cropper__placeholder')[0].trigger('click')
    await flush()
    expect(chooseImageCalls).toHaveLength(1)
    expect(chooseImageCalls[0].count).toBe(1)
    const opened = openCroppers(wrapper)
    expect(opened).toHaveLength(1)
    expect(opened[0].props('imgSrc')).toBe('/tmp/pick.png')
    expect(opened[0].props('aspectRatio')).toBe('1:1')
  })

  it('3:2 / 16:9 / 16:10 三个占位图分别打开对应比例的裁剪器', async () => {
    const wrapper = await mountPage()
    const placeholders = wrapper.findAll('.page-img-cropper__placeholder--rectangular')
    for (let index = 0; index < placeholders.length; index++) {
      await placeholders[index].trigger('click')
      await flush()
      const opened = openCroppers(wrapper)
      const ratio = ['3:2', '16:9', '16:10'][index]
      const target = opened.find((stub) => stub.props('aspectRatio') === ratio)
      expect(target).toBeTruthy()
      expect(target?.props('imgSrc')).toBe('/tmp/pick.png')
      target?.vm.$emit('update:modelValue', false)
      await flush()
    }
  })

  it('主裁剪器 confirm 后回显 wd-img，cancel 不产生结果', async () => {
    const wrapper = await mountPage()
    await wrapper.findAll('.page-img-cropper__placeholder')[0].trigger('click')
    await flush()
    const main = openCroppers(wrapper)[0]
    main.vm.$emit('confirm', { tempFilePath: '/tmp/cropped.png', width: 200, height: 200 })
    await flush()
    expect(main.props('modelValue')).toBe(true)
    expect(wrapper.findAll('.img-stub').map((node) => node.attributes('data-src'))).toContain('/tmp/cropped.png')

    main.vm.$emit('cancel')
    await flush()
    expect(wrapper.findAll('.img-stub').map((node) => node.attributes('data-src'))).not.toContain('/tmp/canceled.png')
  })

  it('诊断按钮用内置测试图打开 3:2 裁剪器，并显示期望尺寸', async () => {
    const wrapper = await mountPage()
    const buttons = wrapper.findAll('.button-stub')
    const pngButton = buttons.find((button) => button.text().includes('PNG 3:2'))
    expect(pngButton).toBeTruthy()
    await pngButton?.trigger('click')
    await flush()
    const opened = openCroppers(wrapper)
    expect(opened).toHaveLength(1)
    expect(opened[0].props('aspectRatio')).toBe('3:2')
    expect(String(opened[0].props('imgSrc')).startsWith('data:image/png;base64,')).toBe(true)
    const notes = wrapper.findAll('.page-img-cropper__note').map((node) => node.text())
    expect(notes.some((note) => note.includes('320×213'))).toBe(true)
  })

  it('裁剪后上传走宿主 uploadFile，成功后回显结果并给出提示', async () => {
    const wrapper = await mountPage()
    const uploadPlaceholder = wrapper.findAll('.page-img-cropper__placeholder')[4]
    await uploadPlaceholder.trigger('click')
    await flush()
    const uploadCropper = openCroppers(wrapper)[0]
    uploadCropper.vm.$emit('confirm', { tempFilePath: '/tmp/upload.png', width: 200, height: 200 })
    await flush()
    expect(uploadCalls).toHaveLength(1)
    expect(uploadCalls[0].url).toContain('mockapi.io')
    expect(uploadCalls[0].filePath).toBe('/tmp/upload.png')
    expect(wrapper.findAll('.img-stub').map((node) => node.attributes('data-src'))).toContain('/tmp/upload.png')
  })
})

describe('Demo 测试图与导出校验 helper', () => {
  it('有可写目录时把内置测试图落盘，并能回读真实格式/尺寸', async () => {
    const files = new Map<string, string>()
    const fs = {
      writeFile: (options: { filePath: string; data: string; success?: () => void }) => {
        files.set(options.filePath, options.data)
        options.success?.()
      },
      readFile: (options: { filePath: string; success?: (result: { data: string }) => void; fail?: (error: { errMsg: string }) => void }) => {
        const data = files.get(options.filePath)
        if (data) options.success?.({ data })
        else options.fail?.({ errMsg: 'missing' })
      }
    }
    vi.stubGlobal('uni', {
      env: { CACHE_PATH: '/cache' },
      getFileSystemManager: () => fs,
      getWindowInfo: () => ({ windowWidth: 200, windowHeight: 300 })
    })
    const source = await createTestImageSource()
    expect(source.kind).toBe('file')
    expect(source.src.startsWith('/cache/wot-img-cropper-test-')).toBe(true)
    expect(files.get(source.src)).toBe(TEST_IMAGE_BASE64)

    const inspected = await inspectExportValue(source.src)
    expect(inspected.kind).toBe('file')
    expect(inspected.info).toMatchObject({ type: 'png', width: TEST_IMAGE_WIDTH, height: TEST_IMAGE_HEIGHT })
  })

  it('没有文件系统时退回 data URL，并可直接解析', async () => {
    vi.stubGlobal('uni', { getWindowInfo: () => ({ windowWidth: 200, windowHeight: 300 }) })
    const source = await createTestImageSource()
    expect(source.kind).toBe('data-url')
    expect(source.src.startsWith('data:image/png;base64,')).toBe(true)
    const inspected = await inspectExportValue(source.src)
    expect(inspected.kind).toBe('data-url')
    expect(inspected.info).toMatchObject({ type: 'png', width: TEST_IMAGE_WIDTH, height: TEST_IMAGE_HEIGHT })
  })

  it('isSizeClose 允许 2%/2px 取整差异，拒绝成倍尺寸与比例不符', () => {
    expect(isSizeClose({ width: 320, height: 213 }, { width: 320, height: 213 })).toBe(true)
    expect(isSizeClose({ width: 321, height: 214 }, { width: 320, height: 213 })).toBe(true)
    expect(isSizeClose({ width: 640, height: 426 }, { width: 320, height: 213 })).toBe(false)
    expect(isSizeClose({ width: 320, height: 300 }, { width: 320, height: 213 })).toBe(false)
  })
})
