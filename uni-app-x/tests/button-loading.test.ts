import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdLoading from '../uni_modules/wot-ui-x/components/wd-loading/wd-loading.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { defineComponent, h, ref } from 'vue'

enableAutoUnmount(afterEach)

describe('Button loadingProps 与真实 Loading 组合', () => {
  it('不传配置保留原生加载；自定义形态可动态切换，加载期间仍阻止原生点击', async () => {
    const wrapper = mount(WdButton, { props: { text: '提交', loading: true, icon: 'add' } })
    expect(wrapper.findComponent(WdLoading).exists()).toBe(false)
    expect(wrapper.find('loading').exists()).toBe(true)
    await wrapper.setProps({ loadingProps: { type: 'dots', size: 24, color: '#ff0000', customSpinnerClass: 'custom-spinner' } })
    const indicator = wrapper.getComponent(WdLoading)
    expect(indicator.findAll('.wd-loading__dot')).toHaveLength(3)
    expect(indicator.get('.wd-loading__spinner').attributes('style')).toContain('width: 24px')
    expect(indicator.get('.wd-loading__spinner').classes()).toContain('custom-spinner')
    expect(indicator.get('.wd-loading__dot').attributes('style')).toContain('rgb(255, 0, 0)')
    expect(wrapper.get('button').element.children).toHaveLength(0)
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('click')).toBeUndefined()
    await wrapper.setProps({ loadingProps: { type: 'wave' } })
    expect(wrapper.findAll('.wd-loading__wave-bar')).toHaveLength(4)
    await wrapper.setProps({ loading: false })
    expect(wrapper.findComponent(WdLoading).exists()).toBe(false)
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })

  it('默认值跟随按钮主题；显式颜色和零尺寸保留，配置对象不被修改', async () => {
    const theme = ref({ buttonLoadingSize: '23px', buttonMainColor: '#123456' })
    const config = Object.freeze({ size: undefined, color: undefined })
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            WdConfigProvider,
            { themeVars: theme.value },
            {
              default: () => h(WdButton, { loading: true, loadingProps: config })
            }
          )
      })
    )
    const button = wrapper.getComponent(WdButton)
    const indicator = button.getComponent(WdLoading)
    expect(indicator.props('size')).toBe('23px')
    expect(indicator.props('color')).toBe('#123456')
    theme.value = { buttonLoadingSize: '29px', buttonMainColor: '#654321' }
    await wrapper.vm.$nextTick()
    expect(indicator.props('size')).toBe('29px')
    expect(indicator.props('color')).toBe('#654321')
    expect(config).toEqual({ size: undefined, color: undefined })

    const explicit = mount(WdButton, { props: { loading: true, loadingColor: '#abcdef', loadingProps: { size: 0, color: '#ff0000' } } })
    expect(explicit.getComponent(WdLoading).get('.wd-loading__spinner').attributes('style')).toContain('width: 0px')
    expect(explicit.getComponent(WdLoading).props('color')).toBe('#ff0000')
    await explicit.setProps({ loadingProps: {} })
    expect(explicit.getComponent(WdLoading).props('color')).toBe('#abcdef')
    await explicit.setProps({ loadingProps: undefined })
    expect(explicit.findComponent(WdLoading).exists()).toBe(false)
    expect(explicit.find('loading').exists()).toBe(true)
  })
})
