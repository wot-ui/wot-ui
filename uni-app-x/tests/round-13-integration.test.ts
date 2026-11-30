import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import Provider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import Sheet from '../uni_modules/wot-ui-x/components/wd-action-sheet/wd-action-sheet.vue'
import Curtain from '../uni_modules/wot-ui-x/components/wd-curtain/wd-curtain.vue'
import Sort from '../uni_modules/wot-ui-x/components/wd-sort-button/wd-sort-button.vue'
import { tokenDefinitions } from '../uni_modules/wot-ui-x/styles/generated/tokens.generated'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)
vi.mock('@dcloudio/uni-app', () => ({ onShow: () => {}, onHide: () => {} }))
const flush = async () => {
  for (let i = 0; i < 10; i++) await nextTick()
}

describe('第十三轮主题集成（浏览器 Vue 契约）', () => {
  it('61 个旧组件令牌和递归依赖解析为最终值', () => {
    const keys: string[] = []
    for (const name of ['action-sheet', 'curtain', 'sort-button']) {
      const source = readFileSync(path.resolve(__dirname, '../../uni-app/src/uni_modules/wot-ui/components/wd-' + name + '/index.scss'), 'utf8')
      keys.push(...Array.from(source.matchAll(/\$([\w-]+):\s*var\(/g), (m) => m[1]))
    }
    expect(keys).toHaveLength(61)
    for (const theme of [resolveTheme(), resolveTheme('dark')]) {
      for (const key of keys) {
        expect(tokenDefinitions).toHaveProperty(key)
        expect(theme[key as keyof typeof theme]).not.toMatch(/\$|var\(/)
      }
    }
  })

  it('组件级覆盖真实影响渲染，复合 padding 与图标 margin 不丢值', async () => {
    const wrapper = mount(Provider, {
      props: {
        themeVars: {
          actionSheetActionPadding: '3px 5px 7px 9px',
          actionSheetPanelWidth: '110px',
          actionSheetPanelImgSpacing: '2px 3px 4px 5px',
          actionSheetTitleBg: '#123456',
          curtainContentCloseSize: '40px',
          curtainContentCloseColor: '#ff0000',
          curtainContentRadius: '12px',
          sortButtonHeight: '60px',
          sortButtonLineWidth: '35px',
          sortButtonLineColor: '#00ff00'
        }
      },
      slots: {
        default: () => [
          h(Sheet, { modelValue: true, title: '主题', actions: [{ name: '选项' }], panels: [{ icon: 'user', title: '面板' }], duration: 0 }),
          h(Curtain, { modelValue: true, src: '/x.png', width: 100, closePosition: 'top' }),
          h(Sort, { title: '价格', modelValue: 1, line: true })
        ]
      }
    })
    await flush()
    const style = (s: string) => (wrapper.get(s).element as HTMLElement).style
    expect(style('.wd-action-sheet__action').padding).toBe('3px 5px 7px 9px')
    expect(style('.wd-action-sheet__panel').width).toBe('110px')
    expect(style('.wd-action-sheet__panel-img').margin).toBe('2px 3px 4px 5px')
    expect(style('.wd-action-sheet__title').backgroundColor).toBe('rgb(18, 52, 86)')
    expect(style('.wd-curtain__close .wd-icon__glyph').fontSize).toBe('40px')
    expect(style('.wd-curtain__close .wd-icon__glyph').color).toBe('rgb(255, 0, 0)')
    expect(style('.wd-curtain__image').borderRadius).toBe('12px')
    expect(style('.wd-sort-button').height).toBe('60px')
    expect(style('.wd-sort-button__line').width).toBe('35px')
    expect(style('.wd-sort-button__line').backgroundColor).toBe('rgb(0, 255, 0)')
  })
})
