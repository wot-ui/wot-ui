import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, effectScope, h, nextTick } from 'vue'
import WdNotify from '../uni_modules/wot-ui-x/components/wd-notify/wd-notify.vue'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { provideNotifyProvider, useNotifyChannel } from '../uni_modules/wot-ui-x/components/wd-notify/context'
import {
  createNotifyState,
  getNotifyDefaultOptions,
  mergeNotifyOptions,
  notifyDefaultState,
  resetNotifyDefaultOptions,
  resolveNotifyDuration,
  setNotifyDefaultOptions
} from '../uni_modules/wot-ui-x/components/wd-notify/options'
import { readNotifyWindowInsets } from '../uni_modules/wot-ui-x/components/wd-notify/window'
import type { NotifyType } from '../uni_modules/wot-ui-x/components/wd-notify/types'

enableAutoUnmount(afterEach)
afterEach(() => {
  resetNotifyDefaultOptions()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function settle() {
  for (let i = 0; i < 8; i++) await nextTick()
}

describe('Notify 配置与生命周期边界', () => {
  it('空配置补齐默认值；每次返回独立状态，不共享活动 visible', () => {
    const first = createNotifyState({})
    expect(first).toEqual(notifyDefaultState)
    first.visible = true
    first.message = '修改副本'
    expect(createNotifyState({})).toEqual(notifyDefaultState)
  })

  it('省略或 null patch 返回副本；undefined 不覆盖，false/0/空串显式覆盖', () => {
    const callback = vi.fn()
    const base = { message: '默认', duration: 3000, closable: true, onClick: callback }
    expect(mergeNotifyOptions(base)).toEqual(base)
    expect(mergeNotifyOptions(base, null)).not.toBe(base)
    expect(mergeNotifyOptions(base, { message: '', duration: 0, closable: false, onClick: undefined })).toEqual({
      message: '',
      duration: 0,
      closable: false,
      onClick: callback
    })
    expect(base).toEqual({ message: '默认', duration: 3000, closable: true, onClick: callback })
    setNotifyDefaultOptions(base)
    getNotifyDefaultOptions().message = '不能改共享模板'
    expect(getNotifyDefaultOptions().message).toBe('默认')
    expect(createNotifyState({ visible: false, zIndex: 0, duration: 0, message: '', rootPortal: false, closable: false })).toMatchObject({
      visible: false,
      zIndex: 0,
      duration: 0,
      message: '',
      rootPortal: false,
      closable: false
    })
  })

  it('非有限 duration 不安排关闭', () => {
    for (const value of [NaN, Infinity, -Infinity]) expect(resolveNotifyDuration(value)).toBe(0)
    expect(resolveNotifyDuration(-1)).toBe(-1)
    expect(resolveNotifyDuration(12)).toBe(12)
  })

  it('窗口 API 缺失、抛错或返回异常偏移时使用零偏移，旧 API 仍可读取', () => {
    vi.stubGlobal('uni', undefined)
    expect(readNotifyWindowInsets()).toEqual({ top: 0, bottom: 0 })
    vi.stubGlobal('uni', {})
    expect(readNotifyWindowInsets()).toEqual({ top: 0, bottom: 0 })
    vi.stubGlobal('uni', {
      getWindowInfo: () => {
        throw new Error('不可用')
      }
    })
    expect(readNotifyWindowInsets()).toEqual({ top: 0, bottom: 0 })
    vi.stubGlobal('uni', { getSystemInfoSync: () => ({ windowTop: 20, windowBottom: 12 }) })
    expect(readNotifyWindowInsets()).toEqual({ top: 20, bottom: 12 })
    vi.stubGlobal('uni', { getWindowInfo: () => ({ windowTop: NaN, windowBottom: -2 }) })
    expect(readNotifyWindowInsets()).toEqual({ top: 0, bottom: 0 })
  })

  it('effectScope 内复用 provider，停止作用域清理 timer，旧句柄不能重建通道', () => {
    vi.useFakeTimers()
    const scope = effectScope()
    const provider = scope.run(() => provideNotifyProvider())!
    expect(scope.run(() => provideNotifyProvider())).toBe(provider)
    provider.close('不存在')
    provider.close('a')
    const channel = provider.ensure('a')
    provider.close('a')
    expect(channel.state.value.visible).toBe(false)
    provider.show('a', { message: '即将关闭', duration: 50 })
    expect(vi.getTimerCount()).toBe(1)
    scope.stop()
    expect(provider.disposed).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
    expect(provider.channels.size).toBe(0)
    provider.dispose()
    provider.show('b', '销毁后调用')
    expect(provider.ensure('b').state.value.visible).toBe(false)
    expect(provider.channels.size).toBe(0)
  })

  it('脱离 setup 可独立创建与主动销毁，未注入通道保持 null', () => {
    const provider = provideNotifyProvider()
    try {
      expect(useNotifyChannel('a').value).toBeNull()
      provider.show('a', { message: '独立通知', duration: 0 })
      expect(provider.ensure('a').state.value.message).toBe('独立通知')
      provider.close('a')
      expect(provider.ensure('a').state.value.visible).toBe(false)
    } finally {
      provider.dispose()
    }
  })

  it('受控模式将 Popup 的显隐请求转发给父级，收到 props 前不擅自改变状态', async () => {
    const wrapper = mount(WdNotify)
    const popup = wrapper.getComponent(WdPopup)
    popup.vm.$emit('update:modelValue', true)
    await settle()
    expect(wrapper.emitted('update:visible')).toEqual([[true]])
    expect(popup.props('modelValue')).toBe(false)
    await wrapper.setProps({ visible: true })
    popup.vm.$emit('update:modelValue', false)
    await settle()
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
    expect(popup.props('modelValue')).toBe(true)
  })

  it('通道模式接收 Popup 显隐并同步 v-model，重复 enter/leave 每请求只回调一次', async () => {
    const opened = vi.fn()
    const closed = vi.fn()
    let provider!: ReturnType<typeof provideNotifyProvider>
    const wrapper = mount(
      defineComponent({
        setup() {
          provider = provideNotifyProvider()
          provider.ensure('a')
          return () => h(WdNotify, { selector: 'a' })
        }
      })
    )
    await settle()
    provider.show('a', { duration: 0, onOpened: opened, onClosed: closed })
    await settle()
    const notify = wrapper.getComponent(WdNotify)
    const popup = wrapper.getComponent(WdPopup)
    popup.vm.$emit('enter')
    popup.vm.$emit('enter')
    expect(opened).toHaveBeenCalledTimes(1)
    popup.vm.$emit('update:modelValue', false)
    await settle()
    expect(provider.ensure('a').state.value.visible).toBe(false)
    popup.vm.$emit('leave')
    popup.vm.$emit('leave')
    expect(closed).toHaveBeenCalledTimes(1)
    popup.vm.$emit('update:modelValue', true)
    await settle()
    expect(provider.ensure('a').state.value.visible).toBe(true)
    expect(notify.emitted('update:visible')).toEqual([[true], [false], [true]])
  })

  it('未知通知类型使用透明背景；非 px 浮动间距回退 12px', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { notifyFloatingMarginVertical: '2rem' } },
      slots: { default: () => h(WdNotify, { visible: true, type: 'unknown' as NotifyType, variant: 'floating' }) }
    })
    await settle()
    expect(wrapper.getComponent(WdPopup).props('customStyle')).toContain('margin-top:12px')
    const plain = mount(WdNotify, { props: { visible: true, type: 'unknown' as NotifyType } })
    await settle()
    expect((plain.get('.wd-notify').element as HTMLElement).style.backgroundColor).toBe('transparent')
  })
})
