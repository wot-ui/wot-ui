import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import WdLoading from '../uni_modules/wot-ui-x/components/wd-loading/wd-loading.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
})

describe('Loading 行为契约（不验证原生动画帧）', () => {
  it('默认圆形、28px、纵向；没有文案不创建文本节点', async () => {
    const wrapper = mount(WdLoading)
    expect(wrapper.find('loading').exists()).toBe(true)
    expect(wrapper.get<HTMLElement>('.wd-loading__spinner').element.style.width).toBe('28px')
    // 方向由 SCSS 修饰类承担。
    expect(wrapper.classes()).toContain('wd-loading')
    expect(wrapper.classes()).not.toContain('wd-loading--horizontal')
    expect(wrapper.element.style.flexDirection).toBe('')
    expect(wrapper.find('text').exists()).toBe(false)
    await wrapper.setProps({ size: '50px', color: '#123456', text: '加载中', direction: 'horizontal' })
    expect(wrapper.get<HTMLElement>('.wd-loading__spinner').element.style.width).toBe('50px')
    expect(wrapper.get<HTMLElement>('loading').element.style.borderColor).toBe('rgb(18, 52, 86)')
    expect(wrapper.get('text').text()).toBe('加载中')
    expect(wrapper.get('text').element.style.color).toBe('rgb(18, 52, 86)')
    expect(wrapper.get('text').element.style.marginTop).toBe('0px')
    expect(wrapper.classes()).toContain('wd-loading--horizontal')
    expect(wrapper.get<HTMLElement>('.wd-loading__text').classes()).toContain('wd-loading__text--spacing-left')
    expect(wrapper.get<HTMLElement>('text').element.style.marginLeft).toBe('6px')
    await wrapper.setProps({ size: 0, text: '', direction: 'vertical' })
    expect(wrapper.get<HTMLElement>('.wd-loading__spinner').element.style.width).toBe('0px')
    expect(wrapper.find('text').exists()).toBe(false)
  })
  it('切换四种形态时卸载旧指示器，文本插槽优先', async () => {
    const wrapper = mount(WdLoading, { props: { text: 'fallback' }, slots: { default: '插槽文案' } })
    expect(wrapper.get('text').text()).toBe('插槽文案')
    await wrapper.setProps({ type: 'spinner' })
    expect(wrapper.find('loading').exists()).toBe(false)
    expect(wrapper.findAll('.wd-loading__bar')).toHaveLength(12)
    await wrapper.setProps({ type: 'dots' })
    expect(wrapper.find('.wd-loading__rotor').exists()).toBe(false)
    expect(wrapper.findAll('.wd-loading__dot')).toHaveLength(3)
    await wrapper.setProps({ type: 'wave' })
    expect(wrapper.findAll('.wd-loading__dot')).toHaveLength(0)
    expect(wrapper.findAll('.wd-loading__wave-bar')).toHaveLength(4)
  })
  it('嵌套主题随父级更新，显式颜色优先，尺寸和动画时长可覆盖', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { primary6: '#123456', loadingSize: '36px', loadingSpinnerAnimationDuration: '1.2s' } },
      slots: { default: () => h(WdConfigProvider, {}, { default: () => [h(WdLoading, { type: 'dots' }), h(WdLoading, { color: '#ffffff' })] }) }
    })
    const [inherited, explicit] = wrapper.findAllComponents(WdLoading)
    expect(inherited.get<HTMLElement>('.wd-loading__spinner').element.style.width).toBe('36px')
    expect(inherited.get<HTMLElement>('.wd-loading__dot').element.style.backgroundColor).toBe('rgb(18, 52, 86)')
    expect(inherited.findAll<HTMLElement>('.wd-loading__dot')[1].element.style.animationDelay).toBe('400ms')
    await wrapper.setProps({ themeVars: { primary6: '#abcdef', loadingSpinnerAnimationDuration: '600ms' } })
    expect(inherited.get<HTMLElement>('.wd-loading__dot').element.style.backgroundColor).toBe('rgb(171, 205, 239)')
    expect(inherited.findAll<HTMLElement>('.wd-loading__dot')[1].element.style.animationDelay).toBe('200ms')
    expect(explicit.get<HTMLElement>('loading').element.style.borderColor).toBe('rgb(255, 255, 255)')
  })
  it('外部类和根样式绑定到约定节点', () => {
    const wrapper = mount(WdLoading, { props: { customClass: 'outer', customSpinnerClass: 'indicator', customStyle: 'margin-right:12px;' } })
    expect(wrapper.classes()).toContain('outer')
    expect(wrapper.get('.wd-loading__spinner').classes()).toContain('indicator')
    expect(wrapper.element.style.marginRight).toBe('12px')
  })
  it('反复 v-if 挂载卸载不残留指示器或 JS 动画定时器', async () => {
    vi.useFakeTimers()
    const visible = ref(true)
    const wrapper = mount(defineComponent({ setup: () => () => visible.value ? h(WdLoading, { type: 'wave' }) : null }))
    for (let index = 0; index < 3; index++) {
      visible.value = false
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent(WdLoading).exists()).toBe(false)
      visible.value = true
      await wrapper.vm.$nextTick()
      expect(wrapper.findAll('.wd-loading__wave-bar')).toHaveLength(4)
    }
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
