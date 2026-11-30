import { expectBoxSides, expectThemeBackground } from './theme-pilot/platform'
import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick, ref } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdProgress from '../uni_modules/wot-ui-x/components/wd-progress/wd-progress.vue'
import WdGrid from '../uni_modules/wot-ui-x/components/wd-grid/wd-grid.vue'
import WdGridItem from '../uni_modules/wot-ui-x/components/wd-grid-item/wd-grid-item.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import { resolveTheme, type ConfigProviderThemeVars } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)
const css = (element: Element) => (element as HTMLElement).style

describe('第五轮公共集成', () => {
  it('Progress 的尺寸、轨道、文字和圆角实际消费组件级覆盖', async () => {
    const vars = ref<ConfigProviderThemeVars>({
      progressBg: '#123456',
      progressColor: '#234567',
      progressBarHeight: '9px',
      progressHeight: '28px',
      progressLabelColor: '#345678',
      progressLabelWidth: '45px',
      progressLabelMarginLeft: '11px',
      progressLabelFontSize: '19px',
      progressLabelLineHeight: '23px',
      progressRadius: '7px'
    })
    const wrapper = mount(() => h(WdConfigProvider, { themeVars: vars.value }, () => h(WdProgress)))
    const progress = wrapper.findComponent(WdProgress)
    expect(css(progress.element).height).toBe('28px')
    expect(css(progress.get('.wd-progress__outer').element).height).toBe('9px')
    expectThemeBackground(css(progress.get('.wd-progress__outer').element).backgroundColor, 'progress-bg', 'rgb(18, 52, 86)')
    expect(css(progress.get('.wd-progress__inner').element).backgroundColor).toBe('rgb(35, 69, 103)')
    expect(css(progress.get('.wd-progress__inner').element).borderRadius).toBe('7px')
    const label = css(progress.get('.wd-progress__label').element)
    expect([label.color, label.width, label.marginLeft, label.fontSize, label.lineHeight]).toEqual([
      'rgb(52, 86, 120)',
      '45px',
      '11px',
      '19px',
      '23px'
    ])
    vars.value = { progressBg: '#abcdef', progressHeight: '30px' }
    await nextTick()
    expect(css(progress.element).height).toBe('30px')
    expectThemeBackground(css(progress.get('.wd-progress__outer').element).backgroundColor, 'progress-bg', 'rgb(171, 205, 239)')
  })

  it('Progress 三种状态、内部文字、零态和图标分别消费覆盖', () => {
    const wrapper = mount(WdConfigProvider, {
      props: {
        themeVars: {
          progressDangerColor: '#112233',
          progressSuccessColor: '#223344',
          progressWarningColor: '#334455',
          progressInnerLabelColor: '#445566',
          progressInnerZeroBg: '#556677',
          progressInnerZeroColor: '#667788',
          progressInnerPadding: '2px 13px',
          progressIconSize: '25px'
        }
      },
      slots: {
        default: () => [
          ...(['danger', 'success', 'warning'] as const).map((status) => h(WdProgress, { status, hideText: true, percentage: 50 })),
          h(WdProgress, { percentage: 50, percentPosition: { type: 'inner' } }),
          h(WdProgress, { percentPosition: { type: 'inner' } })
        ]
      }
    })
    const items = wrapper.findAllComponents(WdProgress)
    items.slice(0, 3).forEach((item, i) => {
      expect(item.findComponent(WdIcon).props('color')).toBe(['#112233', '#223344', '#334455'][i])
      expect(item.findComponent(WdIcon).props('size')).toBe('25px')
      expect(css(item.get('.wd-progress__inner').element).backgroundColor).toBe(['rgb(17, 34, 51)', 'rgb(34, 51, 68)', 'rgb(51, 68, 85)'][i])
    })
    expect(css(items[3].get('.wd-progress__label').element).color).toBe('rgb(68, 85, 102)')
    expectBoxSides(css(items[3].get('.wd-progress__label').element), 'padding', ['2px', '13px', '2px', '13px'])
    expect(css(items[4].get('.wd-progress__inner').element).backgroundColor).toBe('rgb(85, 102, 119)')
    expect(css(items[4].get('.wd-progress__label').element).color).toBe('rgb(102, 119, 136)')
  })

  it('GridItem 的11项覆盖影响实际内容、图标、边框和按下状态', async () => {
    const clickable = ref(true)
    const hoverClass = ref('')
    const wrapper = mount(WdConfigProvider, {
      props: {
        themeVars: {
          gridItemFontSize: '21px',
          gridItemLineHeight: '29px',
          gridItemBg: '#123456',
          gridItemPadding: '10px 14px',
          gridItemHoverBg: '#234567',
          gridItemIconSize: '41px',
          gridItemIconColor: '#345678',
          gridItemBorderWidth: '3px',
          gridItemBorderColor: '#456789',
          gridItemTextColor: '#56789a',
          gridItemTextSpacing: '12px'
        }
      },
      slots: {
        default: () =>
          h(WdGrid, { clickable: clickable.value, hoverClass: hoverClass.value, border: true, gutter: 10 }, () =>
            h(WdGridItem, { icon: 'image', text: '测试' })
          )
      }
    })
    const item = wrapper.findComponent(WdGridItem)
    const content = () => css(item.get('.wd-grid-item__content').element)
    expectBoxSides(content(), 'padding', ['10px', '14px', '10px', '14px'])
    expectThemeBackground(content().backgroundColor, 'grid-item-bg', 'rgb(18, 52, 86)')
    expect([content().borderWidth, content().borderColor]).toEqual(['3px', 'rgb(69, 103, 137)'])
    const text = css(item.get('.wd-grid-item__text').element)
    expect([text.fontSize, text.lineHeight, text.color, text.marginTop]).toEqual(['21px', '29px', 'rgb(86, 120, 154)', '12px'])
    expect(item.findComponent(WdIcon).props('size')).toBe('41px')
    expect(item.findComponent(WdIcon).props('color')).toBe('#345678')
    await item.trigger('touchstart')
    expectThemeBackground(content().backgroundColor, 'grid-item-hover-bg', 'rgb(35, 69, 103)')
    clickable.value = false
    await nextTick()
    expectThemeBackground(content().backgroundColor, 'grid-item-bg', 'rgb(18, 52, 86)')
    clickable.value = true
    hoverClass.value = 'custom-hover'
    await nextTick()
    await item.trigger('touchstart')
    expectThemeBackground(content().backgroundColor, 'grid-item-bg', 'rgb(18, 52, 86)')
    expect(item.get('.wd-grid-item__content').attributes('hover-class')).toBe('custom-hover')
  })

  it('嵌套 Provider 保留父级基础派生、子级覆盖及实时主题变化', async () => {
    const color = ref('#123456')
    const dark = ref(false)
    const wrapper = mount(() =>
      h(WdConfigProvider, { themeVars: { primary6: color.value, gridItemTextColor: color.value } }, () => [
        h(WdProgress),
        h(WdConfigProvider, { theme: dark.value ? 'dark' : 'light', themeVars: { progressColor: '#abcdef' } }, () => [
          h(WdProgress),
          h(WdGrid, { clickable: true }, () => h(WdGridItem, { text: '继承' }))
        ])
      ])
    )
    const progress = wrapper.findAllComponents(WdProgress)
    expect(css(progress[0].get('.wd-progress__inner').element).backgroundColor).toBe('rgb(18, 52, 86)')
    expect(css(progress[1].get('.wd-progress__inner').element).backgroundColor).toBe('rgb(171, 205, 239)')
    color.value = '#654321'
    dark.value = true
    await nextTick()
    expect(css(progress[0].get('.wd-progress__inner').element).backgroundColor).toBe('rgb(101, 67, 33)')
    const item = wrapper.findComponent(WdGridItem)
    expect(css(item.get('.wd-grid-item__text').element).color).toBe('rgb(101, 67, 33)')
    await item.trigger('touchstart')
    const probe = document.createElement('div')
    probe.style.backgroundColor = resolveTheme('dark')['grid-item-hover-bg']
    expectThemeBackground(css(item.get('.wd-grid-item__content').element).backgroundColor, 'grid-item-hover-bg', probe.style.backgroundColor)
    expect(resolveTheme()['grid-item-border-width']).toBe(resolveTheme()['stroke-main'])
  })
})
