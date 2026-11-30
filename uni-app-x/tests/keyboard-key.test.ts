import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdKey from '../uni_modules/wot-ui-x/components/wd-keyboard/key/wd-key.vue'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.restoreAllMocks()
})

type KeyWrapper = ReturnType<typeof mount>

function keyElement(wrapper: KeyWrapper) {
  return wrapper.get('.wd-key-wrapper')
}

async function start(wrapper: KeyWrapper, x = 100, y = 100) {
  await keyElement(wrapper).trigger('touchstart', { touches: [{ pageX: x, pageY: y }] })
}

async function move(wrapper: KeyWrapper, x: number, y: number) {
  await keyElement(wrapper).trigger('touchmove', { touches: [{ pageX: x, pageY: y }] })
}

async function end(wrapper: KeyWrapper) {
  await keyElement(wrapper).trigger('touchend')
}

describe('内部 Key 文案颜色', () => {
  it('依次读取按键颜色、生成的正文颜色和局部默认值', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { keyboardColor: '#123456', textMain: '#654321' } },
      slots: { default: () => h(WdKey, { text: 1 }) }
    })
    const color = () => wrapper.get<HTMLElement>('.wd-keyboard__key-text').element.style.color

    expect(color()).toBe('rgb(18, 52, 86)')
    await wrapper.setProps({ themeVars: { keyboardColor: '', textMain: '#654321' } })
    expect(color()).toBe('rgb(101, 67, 33)')
    await wrapper.setProps({ themeVars: { keyboardColor: '', textMain: '' } })
    expect(color()).toBe('rgb(29, 31, 41)')
  })
})

describe('内部 Key 触摸契约（jsdom 逻辑，不代表 Vapor 手势）', () => {
  it('touchstart → touchend 只派发一次 press，载荷保持 text/type', async () => {
    const wrapper = mount(WdKey, { props: { text: 7, type: '' } })
    await start(wrapper)
    expect(wrapper.find('.wd-key').classes()).toContain('wd-key--active')
    await end(wrapper)
    expect(wrapper.emitted('press')).toEqual([[7, '']])
    expect(wrapper.find('.wd-key').classes()).not.toContain('wd-key--active')
  })

  it('移动即取消（含旧版等幅对角 direction 为空的情况）', async () => {
    const wrapper = mount(WdKey, { props: { text: 1, type: '' } })
    await start(wrapper, 100, 100)
    // 等幅对角：旧 useTouch 的 direction 为 ''，这里也必须取消。
    await move(wrapper, 106, 106)
    await end(wrapper)
    expect(wrapper.emitted('press')).toBeUndefined()
  })

  it('未离开按键的 touchmove 不取消，touchend 仍只派发一次', async () => {
    const wrapper = mount(WdKey, { props: { text: 2, type: '' } })
    await start(wrapper, 100, 100)
    await move(wrapper, 100, 100)
    await end(wrapper)
    await end(wrapper)
    expect(wrapper.emitted('press')).toEqual([[2, '']])
  })

  it('重复 touchend 与未开始的 touchend 都不重复派发', async () => {
    const wrapper = mount(WdKey, { props: { text: 3, type: 'extra' } })
    await end(wrapper)
    expect(wrapper.emitted('press')).toBeUndefined()
    await start(wrapper)
    await end(wrapper)
    await end(wrapper)
    expect(wrapper.emitted('press')).toEqual([[3, 'extra']])
  })

  it('touchcancel 清理激活态，不再派发', async () => {
    const wrapper = mount(WdKey, { props: { text: 4, type: '' } })
    await start(wrapper)
    await keyElement(wrapper).trigger('touchcancel')
    expect(wrapper.find('.wd-key').classes()).not.toContain('wd-key--active')
    await end(wrapper)
    expect(wrapper.emitted('press')).toBeUndefined()
  })

  it('卸载时清理触摸状态；卸载后的 end 不再派发', async () => {
    const wrapper = mount(WdKey, { props: { text: 5, type: '' } })
    await start(wrapper)
    wrapper.unmount()
    await end(wrapper)
    expect(wrapper.emitted('press')).toBeUndefined()
  })

  it('触摸后的合成 click 不会二次派发', async () => {
    const wrapper = mount(WdKey, { props: { text: 6, type: '' } })
    await start(wrapper)
    await end(wrapper)
    await keyElement(wrapper).trigger('click')
    await nextTick()
    expect(wrapper.emitted('press')).toHaveLength(1)
  })

  it('loading 只影响展示，不禁用按键', async () => {
    const wrapper = mount(WdKey, { props: { type: 'close', text: '完成', loading: true } })
    expect(wrapper.find('.wd-loading').exists()).toBe(true)
    await start(wrapper)
    await end(wrapper)
    expect(wrapper.emitted('press')).toEqual([['完成', 'close']])
  })

  it('删除键空文案显示 del 图标；额外键空文案显示 keyboard 图标', () => {
    const del = mount(WdKey, { props: { type: 'delete', text: '' } })
    expect(del.find('.wd-icon').exists()).toBe(true)
    const extra = mount(WdKey, { props: { type: 'extra', text: '' } })
    expect(extra.find('.wd-icon').exists()).toBe(true)
  })

  it('wider/large/isCar 影响宽度与定位样式', () => {
    const normal = mount(WdKey, { props: { text: 1 } })
    expect((normal.get('.wd-key-wrapper').element as HTMLElement).style.width).toBe('33.3333%')
    const wider = mount(WdKey, { props: { text: 0, wider: true } })
    expect((wider.get('.wd-key-wrapper').element as HTMLElement).style.width).toBe('66.6667%')
    const car = mount(WdKey, { props: { text: 'A', isCar: true, wider: true } })
    expect((car.get('.wd-key-wrapper').element as HTMLElement).style.width).toBe('20%')
    const large = mount(WdKey, { props: { type: 'close', text: '完成', large: true } })
    expect((large.get('.wd-key-wrapper').element as HTMLElement).style.width).toBe('100%')
    expect((large.get('.wd-key').element as HTMLElement).style.position).toBe('absolute')
  })
})
