import { defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { explicitStyleEntries, useExplicitStyle } from '../uni_modules/wot-ui-x/styles/use-explicit-style'

describe('App 显式样式重放的逻辑契约（不代表原生绘制）', () => {
  it('保留简写与长写顺序，不重放局部变量或无关属性', () => {
    expect(
      explicitStyleEntries('--wot-button-height-medium:40px;padding:2px 8px;padding-left:3px;height:48px;display:flex;', [
        'height',
        'padding',
        'padding-left'
      ])
    ).toEqual([
      ['padding', '2px 8px'],
      ['padding-left', '3px'],
      ['height', '48px']
    ])
    expect(
      explicitStyleEntries('height:48px!important;padding:1px;padding-left:3px;height:52px;padding:2px;', ['height', 'padding', 'padding-left'])
    ).toEqual([
      ['height', '48px'],
      ['padding-left', '3px'],
      ['padding', '2px']
    ])
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'app')('只应用最新渲染的声明，撤销及卸载不补写过期内容', async () => {
    const element = ref<unknown>(null)
    const style = ref('height:48px;')
    const revision = ref(0)
    const setProperty = vi.fn()
    const Host = defineComponent({
      setup() {
        useExplicitStyle(element, style, revision, ['height'])
        return () => h('view')
      }
    })
    const wrapper = mount(Host)
    element.value = { style: { setProperty, getPropertyValue: () => '1px' } }
    await nextTick()
    style.value = 'height:52px;'
    revision.value++
    await nextTick()
    await nextTick()
    expect(setProperty.mock.calls.slice(-2)).toEqual([
      ['height', '52px'],
      ['border-width', '1px']
    ])
    setProperty.mockClear()
    style.value = 'height:56px;'
    await nextTick()
    style.value = ''
    await nextTick()
    await nextTick()
    expect(setProperty).not.toHaveBeenCalled()
    style.value = 'height:60px;'
    await nextTick()
    wrapper.unmount()
    await nextTick()
    expect(setProperty).not.toHaveBeenCalled()
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'app')('空或无关样式不求值 revision，后来提供竞争属性仍能重放和撤销', async () => {
    const element = ref<unknown>({ style: { setProperty: vi.fn(), getPropertyValue: () => '' } })
    const style = ref('')
    const themeVersion = ref(0)
    const revision = vi.fn(() => themeVersion.value)
    const setProperty = (element.value as { style: { setProperty: ReturnType<typeof vi.fn> } }).style.setProperty
    const wrapper = mount(
      defineComponent({
        setup() {
          useExplicitStyle(element, style, revision, ['height'])
          return () => h('view')
        }
      })
    )
    try {
      expect(revision).not.toHaveBeenCalled()
      style.value = 'opacity:0.8;--wot-button-height-medium:40px;'
      themeVersion.value++
      await nextTick()
      expect(revision).not.toHaveBeenCalled()
      expect(setProperty).not.toHaveBeenCalled()
      style.value = 'height:48px;'
      await nextTick()
      await nextTick()
      expect(setProperty).toHaveBeenLastCalledWith('height', '48px')
      setProperty.mockClear()
      themeVersion.value++
      await nextTick()
      await nextTick()
      expect(setProperty).toHaveBeenLastCalledWith('height', '48px')
      style.value = ''
      await nextTick()
      setProperty.mockClear()
      revision.mockClear()
      themeVersion.value++
      await nextTick()
      expect(revision).not.toHaveBeenCalled()
      expect(setProperty).not.toHaveBeenCalled()
    } finally {
      wrapper.unmount()
    }
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'app')('刷新边框时保留业务的整体简写和单边长写', async () => {
    const surface = document.createElement('view')
    surface.style.borderWidth = '1px'
    const element = ref<unknown>(surface)
    const style = ref('height:48px;border:2px dashed #123456;border-left-width:4px;border-radius:3px;')
    const revision = ref(0)
    const Host = defineComponent({
      setup() {
        useExplicitStyle(element, style, revision, ['height', 'border', 'border-left-width', 'border-radius'])
        return () => h('view')
      }
    })
    const wrapper = mount(Host)
    try {
      await nextTick()
      expect(surface.style.height).toBe('48px')
      expect(surface.style.borderTopWidth).toBe('2px')
      expect(surface.style.borderLeftWidth).toBe('4px')
      expect(surface.style.borderStyle).toBe('dashed')
      expect(surface.style.borderRadius).toBe('3px')
      surface.style.height = '32px'
      revision.value++
      await nextTick()
      await nextTick()
      expect(surface.style.height).toBe('48px')
      expect(surface.style.borderLeftWidth).toBe('4px')
    } finally {
      wrapper.unmount()
    }
  })
})
