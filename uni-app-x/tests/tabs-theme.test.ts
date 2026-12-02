import { afterEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdTab from '../uni_modules/wot-ui-x/components/wd-tab/wd-tab.vue'
import WdTabs from '../uni_modules/wot-ui-x/components/wd-tabs/wd-tabs.vue'

vi.mock('@dcloudio/uni-app', () => ({ onShow: vi.fn(), onHide: vi.fn(), onResize: vi.fn() }))
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.unstubAllGlobals()
})

it('Provider 的 22 个 Tabs 具体值到达导航、图标和地图的对应节点，撤销覆盖恢复默认', async () => {
  vi.stubGlobal('uni', { getWindowInfo: () => ({ windowWidth: 400, windowHeight: 800, windowTop: 0 }) })
  const themeVars = {
    tabsNavStickyWidth: '85%',
    tabsDuration: '0.6s',
    tabsMapModalBg: '#112233',
    tabsMapArrowSize: '22px',
    tabsMapArrowColor: '#123456',
    tabsMapBtnWidth: '51px',
    tabsMapBtnHeight: '53px',
    tabsMapBtnBeforeBg: '#224466',
    tabsMapColor: '#223344',
    tabsMapHeaderFontSize: '19px',
    tabsMapHeaderLineHeight: '29px',
    tabsMapHeaderPadding: '7px 13px',
    tabsMapNavBtnGap: '6px',
    tabsMapNavBtnDisabledOpacity: '0.25',
    tabsMapNavBtnBg: '#334455',
    tabsMapNavBtnColor: '#445566',
    tabsMapNavBtnRadius: '9px',
    tabsMapNavBtnFontSize: '17px',
    tabsMapNavBtnLineHeight: '21px',
    tabsMapNavBtnPadding: '5px 11px',
    tabsMapBodyPadding: '12px 18px',
    tabsMapBodyBg: '#556677'
  }
  const wrapper = mount(WdConfigProvider, {
    props: { themeVars },
    slots: {
      default: () =>
        h(WdTabs, { modelValue: 0, mapNum: 1, sticky: true }, () =>
          [0, 1, 2, 3].map((name) => h(WdTab, { key: name, name, title: String(name), disabled: name === 1 }))
        )
    },
    global: { components: { WdIcon }, stubs: { 'scroll-view': { template: '<div><slot /></div>' } } }
  })
  const tabs = wrapper.getComponent(WdTabs)
  await vi.waitFor(() => expect(tabs.find('.wd-tabs__map-btn').exists()).toBe(true))
  const style = (selector: string) => (tabs.get('.wd-tabs__' + selector).element as HTMLElement).style
  expect(style('header').width).toBe('85%')
  expect(style('map-arrow').transitionDuration).toBe('0.6s')
  expect(style('map-btn').width).toBe('51px')
  expect(style('map-btn').height).toBe('53px')
  expect(style('map-fade').backgroundColor).toBe('rgb(34, 68, 102)')
  expect(tabs.find('.wd-tabs__map-fade--gradient').exists()).toBe(false)
  const glyph = () => (tabs.get('.wd-tabs__map-arrow .wd-icon__glyph').element as HTMLElement).style
  expect(glyph().fontSize).toBe('22px')
  expect(glyph().color).toBe('rgb(18, 52, 86)')

  await tabs.get('.wd-tabs__map-btn').trigger('click')
  expect(style('mask').backgroundColor).toBe('rgb(17, 34, 51)')
  expect(style('map-title').color).toBe('rgb(34, 51, 68)')
  expect(style('map-title').fontSize).toBe('19px')
  expect(style('map-title').lineHeight).toBe('29px')
  expect(style('map-header').padding).toBe('7px 13px')
  expect(style('map-body').padding).toBe('12px 18px')
  expect(style('map-body').backgroundColor).toBe('rgb(85, 102, 119)')
  expect(style('map-row--spaced').marginTop).toBe('6px')
  expect(style('map-cell--spaced').marginRight).toBe('6px')
  const choice = style('map-nav-item--disabled')
  expect(choice.opacity).toBe('0.25')
  expect(choice.backgroundColor).toBe('rgb(51, 68, 85)')
  expect(choice.borderRadius).toBe('9px')
  expect(choice.padding).toBe('5px 11px')
  const label = style('map-nav-item--disabled .wd-tabs__map-nav-btn')
  expect(label.color).toBe('rgb(68, 85, 102)')
  expect(label.fontSize).toBe('17px')
  expect(label.lineHeight).toBe('21px')

  await wrapper.setProps({ themeVars: {} })
  await nextTick()
  expect(style('map-arrow').transitionDuration).toBe('0.3s')
  expect(glyph().fontSize).toBe('16px')
  await tabs.get('.wd-tabs__map-btn').trigger('click')
  expect(tabs.find('.wd-tabs__map-fade--gradient').exists()).toBe(true)
  expect(style('map-fade').backgroundColor).toBe('')

  await wrapper.setProps({ themeVars: { tabsNavStickyWidth: '50vw', tabsMapBtnBeforeBg: 'linear-gradient(270deg, #123456 0%, #abcdef 100%)' } })
  const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
  if (platform === 'app' || platform === 'app-harmony') {
    expect(style('header').width).toBe('200px')
    expect(style('map-fade').backgroundImage).toBe('linear-gradient(to left, #123456, #abcdef)')
  } else {
    expect(style('header').width).toBe('50vw')
    expect(style('map-fade').backgroundImage).toBe('linear-gradient(270deg, #123456 0%, #abcdef 100%)')
  }
})
