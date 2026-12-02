import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { cardTheme } from '../uni_modules/wot-ui-x/components/wd-card/theme.generated'
import { switchTheme } from '../uni_modules/wot-ui-x/components/wd-switch/theme.generated'
import { popupTheme } from '../uni_modules/wot-ui-x/components/wd-popup/theme.generated'
import { useComponentTheme } from '../uni_modules/wot-ui-x/styles/theme-role'

const uses = JSON.parse(readFileSync(path.resolve(__dirname, '../uni_modules/wot-ui-x/styles/generated/theme-uses.generated.json'), 'utf8')) as {
  version: number
  uses: Array<{
    owner: string
    role: string
    consumer: string
    selector: string
    targets: string[]
    legacyBackground?: boolean
    concreteOnly?: true
    unaccepted?: boolean
  }>
}

describe('组件主题 role facade', () => {
  it('use/class/style 共享生成的 role 元数据与回退语义', () => {
    const values: Record<string, string> = {}
    const Probe = defineComponent({
      setup() {
        const card = useComponentTheme(cardTheme)
        const toggle = useComponentTheme(switchTheme)
        values.bgValue = card.use('bg').value
        values.bgClass = card.class('bg').value
        values.actionClass = toggle.class('color-action-bg').value
        values.actionStyle = toggle.style('color-action-bg').value['background-color']
        return () => h('span')
      }
    })
    const wrapper = mount(WdConfigProvider, { slots: { default: () => h(Probe) } })
    try {
      expect(values.bgValue).not.toBe('')
      expect(values.bgClass).toBe('')
      expect(values.actionClass).toBe('wd-switch__action--bg')
      expect(values.actionStyle).not.toBe('')
    } finally {
      wrapper.unmount()
    }
  })

  it('未知 role 明确失败', () => {
    const Probe = defineComponent({
      setup() {
        const card = useComponentTheme(cardTheme)
        expect(() => card.use('missing' as never)).toThrow('未知组件主题 role')
        return () => h('span')
      }
    })
    mount(Probe)
  })

  it('theme-uses 索引冻结稳定 consumer、物理 selector 与已知目标', () => {
    expect(uses.version).toBe(1)
    expect(uses.uses).toHaveLength(1398)
    expect(uses.uses.filter((use) => use.owner === 'wd-tabs' && use.concreteOnly)).toHaveLength(21)
    const keys = uses.uses.map((use) => `${use.owner}|${use.role}`)
    expect(new Set(keys).size).toBe(keys.length)
    for (const use of uses.uses) {
      expect(use.consumer).toMatch(/^[a-z0-9-]+\./)
      expect(use.selector.startsWith(`.${use.owner}`)).toBe(true)
      expect(use.targets.every((target) => ['web-vdom', 'web-vapor', 'ios-vapor', 'android-vapor'].includes(target))).toBe(true)
      if (use.legacyBackground) expect(use.targets).toEqual([])
      if (use.concreteOnly) expect(use.targets).toEqual([])
    }
    expect(uses.uses.find((use) => use.owner === 'wd-switch' && use.role === 'color-active-bg')).toMatchObject({
      consumer: 'switch.inner',
      selector: '.wd-switch__inner--active-bg',
      legacyBackground: true
    })
    expect(popupTheme['radius-top-left'].property).toBe('border-top-left-radius')
  })
})
