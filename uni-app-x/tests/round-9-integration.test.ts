import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdSwitch from '../uni_modules/wot-ui-x/components/wd-switch/wd-switch.vue'
import WdRate from '../uni_modules/wot-ui-x/components/wd-rate/wd-rate.vue'
import WdInputNumber from '../uni_modules/wot-ui-x/components/wd-input-number/wd-input-number.vue'
import { resolveSwitchLength } from '../uni_modules/wot-ui-x/components/wd-switch/style-length'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { createNumberRules, toNumber } from '../uni_modules/wot-ui-x/components/wd-input-number/number-value'

enableAutoUnmount(afterEach)

describe('第九轮主题与数值回归', () => {
  it('Switch em/calc 使用实例 size，依赖覆盖重新求值，拒绝非法表达式', () => {
    const theme = resolveTheme('light', { switchTopBottomPadding: '3px', switchSizeActionHeight: '0.75em' })
    expect(resolveSwitchLength(theme['switch-size-inner-height'], 40, 0)).toBe(36)
    expect(resolveSwitchLength(theme['switch-size-inner-min-width'], 40, 0)).toBe(78)
    expect(resolveSwitchLength('calc(1em / 0)', 40, 7)).toBe(7)
    expect(resolveSwitchLength('var(--bad)', 40, 7)).toBe(7)
    expect(resolveSwitchLength('0px', 40, 7)).toBe(0)
  })

  it('组件级覆盖实际进入 Switch/Rate/InputNumber 节点，撤销后恢复主题', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: {
        themeVars: {
          switchSize: '40px',
          switchSizeActionWidth: '0.75em',
          switchSizeActionHeight: '0.5em',
          switchSizeIcon: '0.25em',
          switchSizeActionIcon: '0.3em',
          switchColorActiveBg: '#123456',
          switchTransitionDuration: '0.1s',
          rateActiveColor: '#654321',
          rateSize: '30px',
          rateItemSpace: '10px',
          inputNumberInputWidth: '80px',
          inputNumberInputPadding: '2px 10px',
          inputNumberIconWeight: '4px'
        }
      },
      slots: {
        default: () => [
          h(WdSwitch, { modelValue: true, activeIcon: 'check', activeActionIcon: 'check' }),
          h(WdRate, { modelValue: 2 }),
          h(WdInputNumber, { modelValue: 2 })
        ]
      }
    })
    await nextTick()
    const action = wrapper.get('.wd-switch__action').element as HTMLElement
    expect(action.style.width).toBe('30px')
    expect(action.style.height).toBe('20px')
    expect((wrapper.get('.wd-switch__inner').element as HTMLElement).style.height).toBe('24px')
    expectThemeBackground(
      (wrapper.get('.wd-switch__inner').element as HTMLElement).style.backgroundColor,
      'switch-color-active-bg',
      'rgb(18, 52, 86)'
    )
    expect((wrapper.get('.wd-rate__item').element as HTMLElement).style.width).toBe('30px')
    expect((wrapper.get('.wd-rate__item').element as HTMLElement).style.marginRight).toBe('10px')
    expect((wrapper.get('input').element as HTMLElement).style.width).toBe('80px')
    expect((wrapper.get('.wd-input-number__inner').element as HTMLElement).style.paddingLeft).toBe('10px')
    expect((wrapper.get('.wd-input-number__line-h').element as HTMLElement).style.height).toBe('2px')
    await wrapper.setProps({ theme: 'dark', themeVars: {} })
    expect(action.style.width).toBe('26px')
    expect((wrapper.get('input').element as HTMLElement).style.width).toBe('36px')
    expect((wrapper.get('.wd-rate__item').element as HTMLElement).style.width).toBe('24px')
  })

  it('大有限数值的精度缩放不溢出成 Infinity', () => {
    const rules = createNumberRules({ min: 0, max: 1e308, precision: 2 })
    expect(toNumber(1e308, rules)).toBe(1e308)
  })
})
