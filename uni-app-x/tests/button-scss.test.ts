import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { buttonTheme } from '../uni_modules/wot-ui-x/components/wd-button/theme.generated'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import { defineComponent, h, nextTick } from 'vue'
import { provideGlobalConfig } from '../uni_modules/wot-ui-x/composables/use-global-config'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdLoading from '../uni_modules/wot-ui-x/components/wd-loading/wd-loading.vue'
import WdPagination from '../uni_modules/wot-ui-x/components/wd-pagination/wd-pagination.vue'

const enabled = vi.hoisted(() => new Set<string>())
vi.mock('../uni_modules/wot-ui-x/styles/generated/theme-style.generated', () => ({ themeStyleEnabled: enabled }))
afterEach(() => enabled.clear())
function enable(token: string, property: string, text = false) {
  const consumer = text ? 'button.text' : 'button.root'
  const node = text ? 'wd-button__text' : 'wd-button'
  enabled.add([consumer, token, property, '.' + node + '--' + token.slice('button-'.length)].join('|'))
}
function candidate() {
  for (const [token, property] of [
    ['button-primary-bg', 'background-color'],
    ['button-radius-main', 'border-radius'],
    ['button-height-medium', 'height'],
    ['button-padding-medium', 'padding']
  ])
    enable(token, property)
  enable('button-main-color', 'color', true)
  enable('button-font-size-medium', 'font-size', true)
}
describe('Button 普通 Token 的 SCSS 所有权（不代表 jsdom 绘制）', () => {
  function enableButtonRoles() {
    for (const { consumer, token, property, selector } of Object.values(buttonTheme)) enabled.add([consumer, token, property, selector].join('|'))
  }

  it('历史间距变量没有独立的按钮样式落点', () => {
    const tokens = Object.values(buttonTheme).map((role) => role.token)
    expect(tokens).not.toContain('button-loading-spacing')
    expect(tokens).not.toContain('button-spacing-block')
  })

  it.each(['primary', 'success', 'warning', 'danger', 'info'] as const)('%s 六种变体在常态和按下时选择对应的背景、边框和文字色', async (type) => {
    enableButtonRoles()
    vi.useFakeTimers()
    const wrapper = mount(WdButton, { props: { type, text: '保存', icon: 'download' }, global: { stubs: { WotStyleResolver: true } } })
    const variants = [
      ['base', 'bg', false],
      ['plain', 'plain-bg', true],
      ['dashed', 'plain-bg', true],
      ['soft', 'soft-bg', false],
      ['subtle', 'soft-bg', true],
      ['text', 'plain-bg', false]
    ] as const
    try {
      for (const [variant, background, bordered] of variants) {
        await wrapper.setProps({ variant })
        for (const pressed of [false, true]) {
          if (pressed) {
            await wrapper.get('button').trigger('touchstart', { touches: [{}] })
            vi.advanceTimersByTime(30)
            await nextTick()
          }
          const suffix = pressed ? '-active' : ''
          const color = variant === 'base' ? (type === 'info' ? 'info-color' : 'main-color') : type + '-color' + suffix
          const style = (wrapper.element as HTMLElement).style
          expect(wrapper.classes()).toContain('wd-button--' + type + '-' + background + suffix)
          expect(style.backgroundColor).toBe('')
          expect(style.borderWidth).toBe(bordered ? '1px' : '0px')
          expect(style.borderStyle).toBe(variant === 'dashed' ? 'dashed' : 'solid')
          if (bordered) {
            expect(wrapper.classes()).toContain('wd-button--' + type + '-plain-border' + suffix)
            expect(style.borderColor).toBe('')
          }
          const label = wrapper.get('.wd-button__text')
          expect(label.classes()).toContain('wd-button__text--' + color)
          expect((label.element as HTMLElement).style.color).toBe('')
          expect(wrapper.get('.wd-button__appearance').classes()).toContain('wd-button__appearance--' + color)
        }
        await wrapper.trigger('touchcancel')
      }
    } finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  })

  it.each(['mini', 'small', 'medium', 'large'] as const)('%s 带文字与纯图标按钮分别应用尺寸、间距和圆角', async (size) => {
    enableButtonRoles()
    const wrapper = mount(WdButton, { props: { size, text: '保存', icon: 'download', round: true }, global: { stubs: { WotStyleResolver: true } } })
    try {
      const style = (wrapper.element as HTMLElement).style
      expect(wrapper.classes()).toEqual(expect.arrayContaining(['wd-button--height-' + size, 'wd-button--padding-' + size, 'wd-button--radius-full']))
      expect([style.height, style.padding, style.borderRadius]).toEqual(['', '', ''])
      const label = wrapper.get('.wd-button__text')
      expect(label.classes()).toContain('wd-button__text--font-size-' + size)
      expect((label.element as HTMLElement).style.fontSize).toBe('')
      expect(wrapper.get('.wd-button__appearance').classes()).toContain('wd-button__appearance--size-icon-' + size)
      expect(wrapper.get('.wd-button__icon').classes()).toContain('wd-button__icon--spacing-' + size)
      await wrapper.setProps({ iconPlacement: 'end' })
      expect(wrapper.get('.wd-button__icon').classes()).not.toContain('wd-button__icon--spacing-' + size)
      // 后置图标按尺寸精确映射默认左间距：mini/small 为 4px，medium/large 为 6px
      const expectedSpacing = size === 'mini' || size === 'small' ? '4px' : '6px'
      expect((wrapper.get('.wd-button__icon').element as HTMLElement).style.marginLeft).toBe(expectedSpacing)
      expect((wrapper.get('.wd-button__icon').element as HTMLElement).style.marginRight).toBe('')
      await wrapper.setProps({ iconPlacement: 'start' })
      expect(wrapper.get('button').classes()).toContain('wd-button__native--radius-full')
      expect((wrapper.get('button').element as HTMLElement).style.borderRadius).toBe('')
      await wrapper.setProps({ text: '', disabled: true })
      expect(wrapper.classes()).toEqual(expect.arrayContaining(['wd-button--only-icon-padding-' + size, 'wd-button--disabled']))
      expect(wrapper.classes()).not.toContain('wd-button--padding-' + size)
      expect([style.padding, style.opacity]).toEqual(['', ''])
      expect((wrapper.get('.wd-button__icon').element as HTMLElement).style.marginRight).toBe('0px')
      await wrapper.get('button').trigger('click')
      expect(wrapper.emitted('click')).toBeUndefined()
    } finally {
      wrapper.unmount()
    }
  })

  it('显式属性停用竞争类并保留业务值，撤销后恢复纯 SCSS 当前状态', async () => {
    vi.useFakeTimers()
    candidate()
    enable('button-primary-bg-active', 'background-color')
    enable('button-height-small', 'height')
    const wrapper = mount(WdButton, { props: { text: '保存', customStyle: 'height:48px;background-color:#234567;border-radius:3px;' } })
    try {
      expect(wrapper.classes()).not.toContain('wd-button--primary-bg')
      expect(wrapper.classes()).not.toContain('wd-button--height-medium')
      expect(wrapper.classes()).not.toContain('wd-button--radius-main')
      await wrapper.trigger('touchstart', { touches: [{ clientX: 10, clientY: 10 }] })
      vi.advanceTimersByTime(30)
      await nextTick()
      expect(wrapper.classes()).not.toContain('wd-button--primary-bg-active')
      await wrapper.setProps({ size: 'small' })
      expect(wrapper.classes()).not.toContain('wd-button--height-small')
      expect((wrapper.element as HTMLElement).style.backgroundColor).toBe('rgb(35, 69, 103)')
      expect((wrapper.element as HTMLElement).style.height).toBe('48px')
      await wrapper.setProps({ customStyle: '' })
      expect(wrapper.classes()).toContain('wd-button--primary-bg-active')
      expect(wrapper.classes()).toContain('wd-button--height-small')
      expect((wrapper.element as HTMLElement).style.backgroundColor).toBe('')
    } finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  })
  it('图标与加载器接收带版本的最终色和尺寸，原生尺寸让位给 SCSS，显式 loadingProps 继续优先', async () => {
    const Resolver = defineComponent({
      props: ['properties', 'revision'],
      emits: ['resolved'],
      setup: () => () => h('view')
    })
    for (const [consumer, token, property, selector] of [
      ['button.indicator', 'button-main-color', 'color', '.wd-button__appearance--main-color'],
      ['button.icon', 'button-size-icon-medium', 'font-size', '.wd-button__appearance--size-icon-medium'],
      ['button.icon', 'button-spacing-medium', 'margin-right', '.wd-button__icon--spacing-medium'],
      ['button.loading', 'button-loading-size', 'width', '.wd-button__appearance--loading-size'],
      ['button.loading', 'button-loading-size', 'width', '.wd-button__loading-native--loading-size'],
      ['button.loading', 'button-loading-size', 'height', '.wd-button__loading-native--loading-height'],
      ['button.native', 'button-radius-main', 'border-radius', '.wd-button__native--radius-main']
    ])
      enabled.add([consumer, token, property, selector].join('|'))
    const wrapper = mount(WdButton, { props: { text: '保存', icon: 'add' }, global: { stubs: { WotStyleResolver: Resolver } } })
    try {
      const probe = wrapper.getComponent(Resolver)
      probe.vm.$emit('resolved', { color: '#123456', 'font-size': '27px', width: '25px' }, probe.props('revision'))
      await nextTick()
      expect(wrapper.getComponent(WdIcon).props()).toMatchObject({ color: '#123456', size: '27px' })
      expect((wrapper.get('.wd-button__icon').element as HTMLElement).style.marginRight).toBe('')
      expect((wrapper.get('button').element as HTMLElement).style.borderRadius).toBe('')
      await wrapper.setProps({ loading: true })
      const style = (wrapper.get('loading').element as HTMLElement).style
      expect(style.width).toBe('')
      expect(style.height).toBe('')
      expect(style.borderColor).toBe('rgb(18, 52, 86)')
      await wrapper.setProps({ loadingProps: {} })
      expect(wrapper.getComponent(WdLoading).props()).toMatchObject({ color: '#123456', size: '25px' })
      await wrapper.setProps({ loadingProps: { size: 0, color: '#abcdef' } })
      expect(wrapper.getComponent(WdLoading).props()).toMatchObject({ color: '#abcdef', size: 0 })
    } finally {
      wrapper.unmount()
    }
  })
  it('Pagination 的局部按钮配置仅桥接一个物理 CSS 变量，不发布整张主题表', () => {
    enabled.add('button.icon|button-size-icon-small|font-size|.wd-button__appearance--size-icon-small')
    const wrapper = mount(WdPagination, {
      props: { total: 20, modelValue: 1 },
      global: { stubs: { WotStyleResolver: true } }
    })
    try {
      const style = (wrapper.element as HTMLElement).style
      const names = Array.from({ length: style.length }, (_, index) => style.item(index)).filter((name) => name.startsWith('--wot-'))
      expect(names).toEqual(['--wot-button-size-icon-small'])
      expect(style.getPropertyValue('--wot-button-size-icon-small')).not.toBe('')
    } finally {
      wrapper.unmount()
    }
  })
  it('未准入路径的空值保留原未设置行为，不用静态 Sass 补回尺寸和文字色', () => {
    const Host = defineComponent({
      setup() {
        provideGlobalConfig(() => ({ themeVars: { buttonHeightMedium: '', buttonRadiusMain: '', buttonFontSizeMedium: '', buttonMainColor: '' } }))
        return () => h(WdButton, { text: '保存' })
      }
    })
    const wrapper = mount(Host)
    try {
      expect(wrapper.classes()).not.toContain('wd-button--height-medium')
      expect(wrapper.classes()).not.toContain('wd-button--radius-main')
      const text = wrapper.get('.wd-button__text')
      expect(text.classes()).not.toContain('wd-button__text--main-color')
      expect(text.classes()).not.toContain('wd-button__text--font-size-medium')
      expect((wrapper.element as HTMLElement).style.height).toBe('')
      expect((text.element as HTMLElement).style.color).toBe('')
    } finally {
      wrapper.unmount()
    }
  })
  it('精确开关开启后默认内联让位给对应平坦类，未开启的原生落点保留具体值', () => {
    candidate()
    const wrapper = mount(WdButton, { props: { text: '保存' } })
    try {
      const style = (wrapper.element as HTMLElement).style
      expect(wrapper.classes()).toEqual(expect.arrayContaining(['wd-button--primary-bg', 'wd-button--height-medium', 'wd-button--padding-medium']))
      for (const property of ['background-color', 'border-radius', 'height', 'padding']) expect(style.getPropertyValue(property)).toBe('')
      const text = wrapper.get('.wd-button__text')
      expect(text.classes()).toEqual(expect.arrayContaining(['wd-button__text--main-color', 'wd-button__text--font-size-medium']))
      expect((text.element as HTMLElement).style.color).toBe('')
      expect((text.element as HTMLElement).style.fontSize).toBe('')
      expect((wrapper.get('button').element as HTMLElement).style.borderRadius).not.toBe('')
    } finally {
      wrapper.unmount()
    }
  })
  it('显式根样式继续最后合并，撤销后回到 SCSS；切换未准入状态恢复具体值', async () => {
    candidate()
    const wrapper = mount(WdButton, { props: { text: '保存', customStyle: 'height:55px;background-color:#123456;' } })
    try {
      const style = (wrapper.element as HTMLElement).style
      expect(style.height).toBe('55px')
      expect(style.backgroundColor).toBe('rgb(18, 52, 86)')
      await wrapper.setProps({ customStyle: '' })
      expect(style.height).toBe('')
      expect(style.backgroundColor).toBe('')
      await wrapper.setProps({ type: 'danger', size: 'small' })
      expect(wrapper.classes()).toContain('wd-button--danger-bg')
      expect(style.backgroundColor).not.toBe('')
      expect(style.height).not.toBe('')
    } finally {
      wrapper.unmount()
    }
  })
})
