import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { providePageScrollLock } from '../uni_modules/wot-ui-x/composables/use-page-scroll-lock'
import { useToast } from '../uni_modules/wot-ui-x/components/wd-toast'
import { useNotify } from '../uni_modules/wot-ui-x/components/wd-notify'
import WdToast from '../uni_modules/wot-ui-x/components/wd-toast/wd-toast.vue'
import WdNotify from '../uni_modules/wot-ui-x/components/wd-notify/wd-notify.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { tokenDefinitions } from '../uni_modules/wot-ui-x/styles/generated/tokens.generated'

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})
async function flush() {
  for (let i = 0; i < 12; i++) await nextTick()
}

it('Toast 隐藏时停止呈现与回调，墙钟到期后恢复不重放，锁释放', async () => {
  let page!: ReturnType<typeof providePageScrollLock>
  let toast!: ReturnType<typeof useToast>
  const opened = vi.fn(),
    closed = vi.fn()
  const host = mount(
    defineComponent({
      setup() {
        page = providePageScrollLock()
        toast = useToast()
        return () => h(WdToast)
      }
    })
  )
  toast.loading({ msg: '后台到期', duration: 600, opened, closed })
  await flush()
  expect(page.locked.value).toBe(true)
  page.setActive(false)
  await flush()
  expect(host.find('.wd-toast-root').exists()).toBe(false)
  expect(page.locked.value).toBe(false)
  await vi.advanceTimersByTimeAsync(1000)
  page.setActive(true)
  await flush()
  await vi.advanceTimersByTimeAsync(400)
  expect(opened).not.toHaveBeenCalled()
  expect(closed).not.toHaveBeenCalled()
  expect(page.locked.value).toBe(false)
  toast.show({ msg: '新请求', duration: 0, opened })
  await flush()
  await vi.advanceTimersByTimeAsync(400)
  expect(opened).toHaveBeenCalledTimes(1)
})

it('Notify 同通道双消费者和隐藏恢复不会重复服务回调', async () => {
  let page!: ReturnType<typeof providePageScrollLock>
  let notify!: ReturnType<typeof useNotify>
  const opened = vi.fn(),
    closed = vi.fn()
  mount(
    defineComponent({
      setup() {
        page = providePageScrollLock()
        notify = useNotify()
        return () => h('div', [h(WdNotify), h(WdNotify)])
      }
    })
  )
  notify.showNotify({ message: '共享', duration: 0, onOpened: opened, onClosed: closed })
  await flush()
  expect(opened).toHaveBeenCalledTimes(1)
  expect(page.locked.value).toBe(false)
  page.setActive(false)
  await flush()
  page.setActive(true)
  await flush()
  expect(opened).toHaveBeenCalledTimes(1)
  notify.closeNotify()
  await flush()
  expect(closed).toHaveBeenCalledTimes(1)
})

it('69 个有效反馈令牌解析明暗依赖，保留三层 rgba 和显式空值', () => {
  const keys = Object.keys(tokenDefinitions).filter((key) => /^(toast|notify|dialog)-/.test(key))
  expect(keys).toHaveLength(69)
  const light = resolveTheme(),
    dark = resolveTheme('dark')
  for (const key of keys) {
    expect(light[key as keyof typeof light]).not.toMatch(/var\(|\$/)
    expect(dark[key as keyof typeof dark]).not.toMatch(/var\(|\$/)
  }
  expect(light['notify-floating-shadow'].match(/rgba\(/g)).toHaveLength(3)
  expect(resolveTheme('dark', { primary6: '#123456' })['dialog-primary-color']).toBe('#123456')
  expect(resolveTheme('light', { toastBg: '', dialogWidth: '320px' })['toast-bg']).toBe('')
  expect(resolveTheme('light', { dialogWidth: '320px' })['dialog-width']).toBe('320px')
})

it('Toast 与 Notify 实际消费各自组件令牌，局部覆盖不串实例', async () => {
  let toast!: ReturnType<typeof useToast>, notify!: ReturnType<typeof useNotify>
  const host = mount(
    defineComponent({
      setup() {
        toast = useToast()
        notify = useNotify()
        return () =>
          h(
            WdConfigProvider,
            {
              themeVars: {
                toastBg: '#123456',
                toastPadding: '5px 9px',
                toastColor: '#ffffff',
                notifyPadding: '3px 7px',
                notifyFloatingShadow: '0 2px 4px rgba(0,0,0,0.2)',
                notifyFloatingMarginHorizontal: '20px'
              }
            },
            () => [h(WdToast), h(WdNotify)]
          )
      }
    })
  )
  toast.show({ msg: '主题', duration: 0 })
  notify.showNotify({ message: '主题', variant: 'floating', duration: 0 })
  await flush()
  expect((host.get('.wd-toast').element as HTMLElement).style.padding).toBe('5px 9px')
  expect((host.get('.wd-toast').element as HTMLElement).style.backgroundColor).toBe('rgb(18, 52, 86)')
  expect((host.get('.wd-notify').element as HTMLElement).style.marginLeft).toBe('20px')
  expect((host.get('.wd-notify').element as HTMLElement).style.boxShadow).toBe('0 2px 4px rgba(0,0,0,0.2)')
})

it('原生隐私事件只向组件外转发一次（不代表真实授权）', async () => {
  const callback = vi.fn()
  const host = mount(WdButton, { props: { openType: 'agreePrivacyAuthorization', onAgreeprivacyauthorization: callback } })
  await host.get('.wd-button__native').trigger('agreeprivacyauthorization', { detail: { errMsg: 'synthetic event' } })
  expect(callback).toHaveBeenCalledTimes(1)
})
