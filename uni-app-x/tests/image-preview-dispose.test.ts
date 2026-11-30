import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick, toRaw } from 'vue'
import ImagePreview from '../uni_modules/wot-ui-x/components/wd-image-preview/wd-image-preview.vue'

const captured = vi.hoisted(() => ({ refs: [] as Array<{ value: unknown }>, computedValues: [] as unknown[] }))
vi.mock('@dcloudio/uni-app', () => ({ onHide: vi.fn(), onShow: vi.fn() }))
vi.mock('vue', async (importOriginal) => {
  const vue = await importOriginal<typeof import('vue')>()
  return {
    ...vue,
    ref(value: unknown) {
      const result = vue.ref(value)
      if (vue.getCurrentInstance()?.type.name === 'wd-image-preview') captured.refs.push(result)
      return result
    },
    computed(getter: () => unknown) {
      if (vue.getCurrentInstance()?.type.name !== 'wd-image-preview') return vue.computed(getter)
      const index = captured.computedValues.length
      captured.computedValues.push(undefined)
      return vue.computed(() => {
        const value = getter()
        captured.computedValues[index] = value
        return value
      })
    }
  }
})

afterEach(() => {
  captured.refs.length = 0
  captured.computedValues.length = 0
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('ImagePreview 自有请求与计算缓存清理', () => {
  it('卸载释放请求图片和回调，并刷新已经求值的图片与选项缓存', async () => {
    vi.stubGlobal('uni', { getWindowInfo: () => ({ safeAreaInsets: { bottom: 0 } }) })
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(ImagePreview, { props: { rootPortal: false }, attachTo: document.body })
    const images = ['first.png', 'second.png']
    const onOpen = vi.fn()
    wrapper.vm.open({ images, onOpen })
    for (let index = 0; index < 12; index++) await nextTick()
    const holdsImages = (value: unknown) => {
      if (Array.isArray(value)) return toRaw(value) === images
      if (value && typeof value === 'object' && 'images' in value) return toRaw(value.images) === images
      return false
    }
    const request = captured.refs.find((entry) => holdsImages(entry.value))
    expect(request).toBeDefined()
    expect(captured.computedValues.filter(holdsImages)).toHaveLength(2)
    const closeEvents = wrapper.emitted('close')?.length ?? 0
    wrapper.unmount()
    expect(request?.value).toEqual({})
    expect(captured.computedValues.filter(holdsImages)).toHaveLength(0)
    expect(wrapper.emitted('close')?.length ?? 0).toBe(closeEvents)
  })
})
