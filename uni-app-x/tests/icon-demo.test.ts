import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DevIconPage from '../pages/icon/index.uvue'

const STORAGE_KEY = 'wot-ui-icon-copy-full-code'
const isWeb = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'h5'

const notifyMock = vi.fn()

vi.mock('../uni_modules/wot-ui-x', async () => {
  const actual = await vi.importActual<typeof import('../uni_modules/wot-ui-x')>('../uni_modules/wot-ui-x')
  return {
    ...actual,
    useNotify: () => ({ showNotify: notifyMock })
  }
})

enableAutoUnmount(afterEach)

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const wdIconStub = defineComponent({
  name: 'wd-icon',
  props: ['name', 'size', 'color'],
  setup: (props) => () => h('span', { class: 'wd-icon-stub', 'data-name': props.name })
})

const wdNotifyStub = defineComponent({
  name: 'wd-notify',
  setup: () => () => h('div', { class: 'wd-notify-stub' })
})

async function flush() {
  await nextTick()
  await Promise.resolve()
  await nextTick()
}

describe('X Icon Demo (pages) copy mode (#340)', () => {
  let storage = new Map<string, string>()
  let uniMock: Record<string, any>

  beforeEach(() => {
    notifyMock.mockReset()
    storage = new Map()
    window.localStorage.clear()
    uniMock = {
      getStorageSync: vi.fn((key: string) => storage.get(key) ?? ''),
      setStorageSync: vi.fn((key: string, value: string) => {
        storage.set(key, value)
      }),
      setClipboardData: vi.fn(({ success }) => success?.({}))
    }
    vi.stubGlobal('uni', uniMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  function mountPage() {
    return mount(DevIconPage, {
      global: {
        components: {
          'scroll-view': scrollViewStub,
          'wd-icon': wdIconStub,
          'wd-notify': wdNotifyStub
        }
      }
    })
  }

  if (isWeb) {
    it('默认仅复制图标名，切换开关后复制完整语句并回显实际内容', async () => {
      const wrapper = mountPage()
      await flush()

      const toggle = wrapper.get('[role="checkbox"]')
      expect(toggle.attributes('aria-checked')).toBe('false')
      expect(wrapper.get('.icon-page__copy-label').text()).toBe('复制完整用法')
      expect(wrapper.get('.icon-page__copy-hint').text()).toBe('仅复制图标名')

      const item = wrapper.get('[role="button"][aria-label="arrow-down"]')
      await item.trigger('click')
      expect(uniMock.setClipboardData).toHaveBeenCalledTimes(1)
      expect(uniMock.setClipboardData.mock.calls[0][0].data).toBe('arrow-down')
      expect(notifyMock).toHaveBeenLastCalledWith({
        type: 'success',
        duration: 1500,
        message: '复制成功 arrow-down'
      })

      await toggle.trigger('click')
      expect(toggle.attributes('aria-checked')).toBe('true')
      expect(wrapper.get('.icon-page__copy-hint').text()).toBe('<wd-icon ... />')
      expect(uniMock.setStorageSync).toHaveBeenCalledWith(STORAGE_KEY, 'true')

      await item.trigger('click')
      const expected = '<wd-icon name="arrow-down" size="24px"></wd-icon>'
      expect(uniMock.setClipboardData.mock.calls[1][0].data).toBe(expected)
      expect(notifyMock).toHaveBeenLastCalledWith({
        type: 'success',
        duration: 1500,
        message: `复制成功 ${expected}`
      })
    })

    it('搜索过滤后点击及键盘 Enter/Space 均按当前模式复制', async () => {
      const wrapper = mountPage()
      await flush()

      const input = wrapper.get('.icon-page__input')
      await input.trigger('input', { detail: { value: 'arrow-left' } })
      await flush()
      const items = wrapper.findAll('[role="button"]')
      expect(items).toHaveLength(1)
      expect(items[0].attributes('aria-label')).toBe('arrow-left')

      await items[0].trigger('keydown', { key: 'Enter' })
      expect(uniMock.setClipboardData.mock.calls[0][0].data).toBe('arrow-left')

      const toggle = wrapper.get('[role="checkbox"]')
      await toggle.trigger('keydown', { key: ' ' })
      expect(toggle.attributes('aria-checked')).toBe('true')

      await items[0].trigger('keydown', { key: ' ' })
      expect(uniMock.setClipboardData.mock.calls[1][0].data).toBe('<wd-icon name="arrow-left" size="24px"></wd-icon>')
    })

    it('剪贴板 fail、异常或缺失时提示失败且不伪报成功', async () => {
      uniMock.setClipboardData = vi.fn(({ fail }) => fail?.({ errMsg: 'denied' }))
      const wrapper = mountPage()
      await flush()

      const item = wrapper.get('[role="button"][aria-label="arrow-down"]')
      notifyMock.mockClear()
      await item.trigger('click')
      expect(notifyMock).toHaveBeenCalledTimes(1)
      expect(notifyMock).toHaveBeenCalledWith({
        type: 'danger',
        duration: 1500,
        message: '复制失败，请重试'
      })
      expect(notifyMock.mock.calls.some(([arg]) => arg?.type === 'success')).toBe(false)

      notifyMock.mockClear()
      uniMock.setClipboardData = vi.fn(() => {
        throw new Error('boom')
      })
      await item.trigger('click')
      expect(notifyMock).toHaveBeenCalledTimes(1)
      expect(notifyMock).toHaveBeenCalledWith({
        type: 'danger',
        duration: 1500,
        message: '复制失败，请重试'
      })
      expect(notifyMock.mock.calls.some(([arg]) => arg?.type === 'success')).toBe(false)

      notifyMock.mockClear()
      uniMock.setClipboardData = undefined
      await item.trigger('click')
      expect(notifyMock).toHaveBeenCalledTimes(1)
      expect(notifyMock).toHaveBeenCalledWith({
        type: 'danger',
        duration: 1500,
        message: '复制失败，请重试'
      })
      expect(notifyMock.mock.calls.some(([arg]) => arg?.type === 'success')).toBe(false)
    })

    it('模式持久化在重挂载后生效，脏值或存储抛错时安全回退', async () => {
      storage.set(STORAGE_KEY, 'true')
      let wrapper = mountPage()
      await flush()
      expect(wrapper.get('[role="checkbox"]').attributes('aria-checked')).toBe('true')
      wrapper.unmount()

      for (const invalidValue of ['invalid', '1', '{"full":true}', '']) {
        storage.set(STORAGE_KEY, invalidValue)
        wrapper = mountPage()
        await flush()
        expect(wrapper.get('[role="checkbox"]').attributes('aria-checked')).toBe('false')
        wrapper.unmount()
      }

      uniMock.getStorageSync = vi.fn(() => {
        throw new Error('storage blocked')
      })
      uniMock.setStorageSync = vi.fn(() => {
        throw new Error('quota exceeded')
      })
      wrapper = mountPage()
      await flush()
      const toggle = wrapper.get('[role="checkbox"]')
      expect(toggle.attributes('aria-checked')).toBe('false')
      await toggle.trigger('click')
      expect(toggle.attributes('aria-checked')).toBe('true')
    })
  } else {
    it('非 WEB 平台不渲染复制模式工具栏且点击不触发剪贴板', async () => {
      const wrapper = mountPage()
      await flush()

      expect(wrapper.find('[role="checkbox"]').exists()).toBe(false)
      await wrapper.get('[role="button"][aria-label="arrow-down"]').trigger('click')
      expect(uniMock.setClipboardData).not.toHaveBeenCalled()
      expect(notifyMock).not.toHaveBeenCalled()
    })
  }
})

describe('X Icon Demo 双目录一致性', () => {
  it('docs-demo 与 pages 的 icon 页仅保留既定主题差异', () => {
    const normalize = (source: string) =>
      source
        .replace(/import \{ useGlobalConfig \} from '\.\.\/\.\.\/uni_modules\/wot-ui-x\/composables\/use-global-config'/, '__THEME_IMPORT__')
        .replace(/import \{ resolveTheme \} from '\.\.\/\.\.\/uni_modules\/wot-ui-x\/styles\/theme'/, '__THEME_IMPORT__')
        .replace(
          /const \{ tokens \} = useGlobalConfig\(\)\nconst secondaryColor = computed\(\(\) => tokens\.value\['text-secondary'\]\)/,
          '__SECONDARY__'
        )
        .replace(/const secondaryColor = resolveTheme\(\)\['text-secondary'\]/, '__SECONDARY__')
        .replace(/@use '\.\.\/\.\.\/demo-theme\.scss' as \*/, '__STYLE_IMPORT__')
        .replace(/@use '\.\.\/\.\.\/uni_modules\/wot-ui-x\/styles\/generated\/variable\.scss' as \*/, '__STYLE_IMPORT__')
        .replace(/\$filled-oppo/g, '__SURFACE__')
        .replace(/\$text-white/g, '__SURFACE__')

    const docsDemo = readFileSync(resolve(__dirname, '../docs-demo/pages/icon/index.uvue'), 'utf8')
    const devPage = readFileSync(resolve(__dirname, '../pages/icon/index.uvue'), 'utf8')
    expect(normalize(docsDemo)).toBe(normalize(devPage))
  })
})
