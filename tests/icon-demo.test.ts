import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import zhCN from '@/locale/zh-CN.json'
import enUS from '@/locale/en-US.json'

const STORAGE_KEY = 'wot-ui-icon-copy-full-code'
const isH5 = (process.env.UNI_PLATFORM || 'h5') === 'h5'

const notifyMock = vi.fn()
const localeState = { current: 'zh-CN' as 'zh-CN' | 'en-US' }

vi.mock('@/uni_modules/wot-ui', () => ({
  useNotify: () => ({ showNotify: notifyMock })
}))

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key: string) => {
      const messages = localeState.current === 'en-US' ? enUS : zhCN
      return (messages as Record<string, string>)[key] ?? key
    }
  })
}))

import IconPage from '@/subPages/icon/Index.vue'

enableAutoUnmount(afterEach)

const pageWraperStub = defineComponent({
  name: 'page-wraper',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'page-wraper-stub' }, slots.default?.())
})

const wdSearchStub = defineComponent({
  name: 'wd-search',
  props: ['modelValue', 'placeholder', 'variant', 'cancelTxt', 'hideCancel'],
  emits: ['update:modelValue', 'change', 'clear'],
  setup: (props, { emit }) => {
    return () =>
      h('input', {
        class: 'wd-search-stub',
        value: props.modelValue,
        onInput: (event: Event) => {
          const value = (event.target as HTMLInputElement).value
          emit('update:modelValue', value)
          emit('change', { value })
        }
      })
  }
})

const wdIconStub = defineComponent({
  name: 'wd-icon',
  props: ['name', 'size', 'customClass'],
  setup: (props) => () => h('span', { class: ['wd-icon-stub', props.customClass], 'data-name': props.name })
})

const wdEmptyStub = defineComponent({
  name: 'wd-empty',
  props: ['icon', 'tip', 'customClass'],
  setup: (props) => () => h('div', { class: 'wd-empty-stub' }, props.tip)
})

function mountPage(locale: 'zh-CN' | 'en-US' = 'zh-CN') {
  localeState.current = locale
  return mount(IconPage, {
    global: {
      mocks: {
        $t: (key: string) => {
          const messages = localeState.current === 'en-US' ? enUS : zhCN
          return (messages as Record<string, string>)[key] ?? key
        }
      },
      stubs: {
        'page-wraper': pageWraperStub,
        'wd-search': wdSearchStub,
        'wd-icon': wdIconStub,
        'wd-empty': wdEmptyStub
      }
    }
  })
}

async function flush() {
  await nextTick()
  await Promise.resolve()
  await nextTick()
}

function getUni() {
  return (globalThis as any).uni as Record<string, any>
}

describe('Classic Icon Demo copy mode (#340)', () => {
  beforeEach(() => {
    notifyMock.mockReset()
    window.localStorage.clear()
    const uniApi = getUni()
    uniApi.getStorageSync = vi.fn((key: string) => window.localStorage.getItem(key))
    uniApi.setStorageSync = vi.fn((key: string, value: string) => window.localStorage.setItem(key, value))
    uniApi.setClipboardData = vi.fn(({ success }) => success?.({}))
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  if (isH5) {
    it('默认仅复制图标名（区分大小写），切换开关后复制完整语句，Notify 显示实际内容', async () => {
      const wrapper = mountPage('zh-CN')
      await flush()

      const toggle = wrapper.get('[role="checkbox"]')
      expect(toggle.attributes('aria-checked')).toBe('false')
      expect(wrapper.get('.icon-page__copy-label').text()).toBe(zhCN['fu-zhi-wan-zheng-yong-fa'])
      expect(wrapper.get('.icon-page__copy-hint').text()).toBe(zhCN['jin-fu-zhi-tu-biao-ming'])

      const fireItem = wrapper.get('[role="button"][aria-label="Fire"]')
      await fireItem.trigger('click')
      expect(getUni().setClipboardData).toHaveBeenCalledTimes(1)
      expect(getUni().setClipboardData.mock.calls[0][0].data).toBe('Fire')
      expect(notifyMock).toHaveBeenLastCalledWith({
        type: 'success',
        duration: 1500,
        message: `${zhCN['fu-zhi-cheng-gong']} Fire`
      })

      await toggle.trigger('click')
      expect(toggle.attributes('aria-checked')).toBe('true')
      expect(wrapper.get('.icon-page__copy-hint').text()).toBe('<wd-icon ... />')
      expect(getUni().setStorageSync).toHaveBeenCalledWith(STORAGE_KEY, 'true')

      await fireItem.trigger('click')
      const expected = '<wd-icon name="Fire" size="24px"></wd-icon>'
      expect(getUni().setClipboardData.mock.calls[1][0].data).toBe(expected)
      expect(notifyMock).toHaveBeenLastCalledWith({
        type: 'success',
        duration: 1500,
        message: `${zhCN['fu-zhi-cheng-gong']} ${expected}`
      })
    })

    it('支持英文文案、搜索后点击与键盘 Enter/Space 触发', async () => {
      const wrapper = mountPage('en-US')
      await flush()

      const toggle = wrapper.get('[role="checkbox"]')
      expect(wrapper.get('.icon-page__copy-label').text()).toBe(enUS['fu-zhi-wan-zheng-yong-fa'])
      expect(wrapper.get('.icon-page__copy-hint').text()).toBe(enUS['jin-fu-zhi-tu-biao-ming'])

      await wrapper.get('.wd-search-stub').setValue('arrow-left')
      await flush()
      const items = wrapper.findAll('[role="button"]')
      expect(items).toHaveLength(1)
      expect(items[0].attributes('aria-label')).toBe('arrow-left')

      await items[0].trigger('keydown', { key: 'Enter' })
      expect(getUni().setClipboardData.mock.calls[0][0].data).toBe('arrow-left')

      await toggle.trigger('keydown', { key: ' ' })
      expect(toggle.attributes('aria-checked')).toBe('true')

      await items[0].trigger('keydown', { key: ' ' })
      expect(getUni().setClipboardData.mock.calls[1][0].data).toBe('<wd-icon name="arrow-left" size="24px"></wd-icon>')
    })

    it('剪贴板 fail、异常或 API 缺失时给出失败提示且不伪报成功', async () => {
      const uniApi = getUni()
      uniApi.setClipboardData = vi.fn(({ fail }) => fail?.({ errMsg: 'denied' }))
      const wrapper = mountPage('en-US')
      await flush()

      const item = wrapper.get('[role="button"][aria-label="arrow-down"]')
      notifyMock.mockClear()
      await item.trigger('click')
      expect(notifyMock).toHaveBeenCalledTimes(1)
      expect(notifyMock).toHaveBeenCalledWith({
        type: 'danger',
        duration: 1500,
        message: enUS['fu-zhi-shi-bai']
      })
      expect(notifyMock.mock.calls.some(([arg]) => arg?.type === 'success')).toBe(false)

      notifyMock.mockClear()
      uniApi.setClipboardData = vi.fn(() => {
        throw new Error('boom')
      })
      await item.trigger('click')
      expect(notifyMock).toHaveBeenCalledTimes(1)
      expect(notifyMock).toHaveBeenCalledWith({
        type: 'danger',
        duration: 1500,
        message: enUS['fu-zhi-shi-bai']
      })
      expect(notifyMock.mock.calls.some(([arg]) => arg?.type === 'success')).toBe(false)

      notifyMock.mockClear()
      uniApi.setClipboardData = undefined
      await item.trigger('click')
      expect(notifyMock).toHaveBeenCalledTimes(1)
      expect(notifyMock).toHaveBeenCalledWith({
        type: 'danger',
        duration: 1500,
        message: enUS['fu-zhi-shi-bai']
      })
      expect(notifyMock.mock.calls.some(([arg]) => arg?.type === 'success')).toBe(false)
    })

    it('持久化在重挂载后保留，脏值或存储抛错时安全回退为仅复制图标名', async () => {
      window.localStorage.setItem(STORAGE_KEY, 'true')
      let wrapper = mountPage('zh-CN')
      await flush()
      expect(wrapper.get('[role="checkbox"]').attributes('aria-checked')).toBe('true')
      wrapper.unmount()

      for (const invalidValue of ['invalid', '1', '{"full":true}', '']) {
        window.localStorage.setItem(STORAGE_KEY, invalidValue)
        wrapper = mountPage('zh-CN')
        await flush()
        expect(wrapper.get('[role="checkbox"]').attributes('aria-checked')).toBe('false')
        wrapper.unmount()
      }

      const uniApi = getUni()
      uniApi.getStorageSync = vi.fn(() => {
        throw new Error('storage blocked')
      })
      uniApi.setStorageSync = vi.fn(() => {
        throw new Error('quota exceeded')
      })
      wrapper = mountPage('zh-CN')
      await flush()
      const toggle = wrapper.get('[role="checkbox"]')
      expect(toggle.attributes('aria-checked')).toBe('false')
      await toggle.trigger('click')
      expect(toggle.attributes('aria-checked')).toBe('true')
    })
  } else {
    it('非 H5 平台不渲染复制模式工具栏且点击图标不写剪贴板、不 Notify', async () => {
      const wrapper = mountPage('zh-CN')
      await flush()

      expect(wrapper.find('[role="checkbox"]').exists()).toBe(false)
      await wrapper.get('[role="button"][aria-label="Fire"]').trigger('click')
      expect(getUni().setClipboardData).not.toHaveBeenCalled()
      expect(notifyMock).not.toHaveBeenCalled()
    })
  }
})
