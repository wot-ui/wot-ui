import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdSwitch from '../uni_modules/wot-ui-x/components/wd-switch/wd-switch.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdLoading from '../uni_modules/wot-ui-x/components/wd-loading/wd-loading.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { createSwitchMeasure, resolveActionOffset, resolveInnerMinWidth } from '../uni_modules/wot-ui-x/components/wd-switch/measure'
import { resolveSwitchLoadingProps } from '../uni_modules/wot-ui-x/components/wd-switch/loading-props'
import { parseSwitchPx, resolveSwitchSize } from '../uni_modules/wot-ui-x/components/wd-switch/style-length'
import type { SwitchLoadingProps, SwitchValue } from '../uni_modules/wot-ui-x/components/wd-switch/types'
import type { LoadingType } from '../uni_modules/wot-ui-x/components/wd-loading/types'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

let innerWidth = 0
let queryFails = false

beforeEach(() => {
  innerWidth = 0
  queryFails = false
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      let selectors: string[] = []
      const query: any = {
        in() {
          return query
        },
        select(selector: string) {
          selectors.push(selector)
          return query
        },
        boundingClientRect() {
          return query
        },
        exec(callback?: (rects: any[]) => void) {
          const current = selectors.slice()
          selectors = []
          if (!callback) return
          if (queryFails) {
            callback([])
            return
          }
          callback(current.map(() => ({ left: 0, top: 0, width: innerWidth, height: 30 })))
        }
      }
      return query
    }
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/** 推进 Vue 的渲染/测量微任务；不依赖真实布局。 */
async function settle(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

/** 挂载并等待首次测量完成，避免不同用例拿到上一帧的几何。 */
async function mountSwitch(props: Record<string, unknown> = {}) {
  const wrapper = mount(WdSwitch, { props })
  await settle()
  return wrapper
}

describe('Switch 值身份与受控语义（jsdom 契约测试，不证明原生渲染）', () => {
  it('默认非激活：严格身份 false，尺寸与排版按 26px 推导', async () => {
    const wrapper = await mountSwitch()
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['wd-switch', 'wd-switch--round', 'is-inactive']))
    expect(wrapper.element.style.fontSize).toBe('26px')
    const inner = wrapper.get<HTMLElement>('.wd-switch__inner')
    expect(inner.element.style.height).toBe('30px')
    expect(inner.element.style.minWidth).toBe('50.8px')
    expect(inner.element.style.paddingLeft).toBe('28px')
    expect(inner.element.style.paddingRight).toBe('8px')
    expect(inner.element.style.backgroundColor).toBe('rgb(229, 230, 235)')
    expect(inner.element.style.borderRadius).toBe('9999px')
    const action = wrapper.get<HTMLElement>('.wd-switch__action')
    expect(action.element.style.width).toBe('26px')
    expect(action.element.style.height).toBe('26px')
    expect(action.element.style.left).toBe('2px')
    // 非激活态始终位于左侧，与测量结果无关。
    expect(action.element.style.transform).toBe('translateX(0px)')
    expect(action.element.style.backgroundColor).toBe('rgb(255, 255, 255)')
    expect(wrapper.find('.wd-switch__inner-text').exists()).toBe(true)
    expect(wrapper.text()).toBe('')
  })

  it('数字 0、字符串 0、布尔 false 是三种不同身份，不能用宽松比较', async () => {
    const numberZero = await mountSwitch({ modelValue: 0, activeValue: 0, inactiveValue: '0' })
    expect(numberZero.classes()).toContain('is-active')
    numberZero.unmount()

    const stringZero = await mountSwitch({ modelValue: '0', activeValue: 0, inactiveValue: '0' })
    expect(stringZero.classes()).toContain('is-inactive')
    stringZero.unmount()

    const booleanFalse = await mountSwitch({ modelValue: false, activeValue: true, inactiveValue: false })
    expect(booleanFalse.classes()).toContain('is-inactive')
    booleanFalse.unmount()

    const booleanTrue = await mountSwitch({ modelValue: true, activeValue: 1, inactiveValue: false })
    expect(booleanTrue.classes()).toContain('is-inactive')
  })

  it('自定义字符串值：点击发出目标值，父级不回写则不自行翻转', async () => {
    const wrapper = await mountSwitch({ modelValue: '上班', activeValue: '上班', inactiveValue: '下班' })
    expect(wrapper.classes()).toContain('is-active')
    await wrapper.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([['下班']])
    expect(wrapper.emitted('change')).toEqual([[{ value: '下班' }]])
    expect(wrapper.classes()).toContain('is-active')
  })

  it('受控回写后进入激活态，事件顺序固定为 update:modelValue → change', async () => {
    const events: string[] = []
    const state = ref<SwitchValue>(false)
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(WdSwitch, {
            modelValue: state.value,
            'onUpdate:modelValue': (value: SwitchValue) => {
              events.push(`update:${value}`)
              state.value = value
            },
            onChange: (payload: { value: SwitchValue }) => events.push(`change:${payload.value}`)
          })
      })
    )
    await settle()
    await wrapper.get('.wd-switch').trigger('click')
    expect(events).toEqual(['update:true', 'change:true'])
    expect(wrapper.get('.wd-switch').classes()).toContain('is-active')
  })

  it('初始值非法时在挂载前校正：先 update 再 change，值为 inactiveValue', async () => {
    const events: string[] = []
    mount(
      defineComponent({
        setup: () => () =>
          h(WdSwitch, {
            modelValue: 'unknown',
            activeValue: 'on',
            inactiveValue: 'off',
            'onUpdate:modelValue': (value: SwitchValue) => events.push(`update:${value}`),
            onChange: (payload: { value: SwitchValue }) => events.push(`change:${payload.value}`)
          })
      })
    )
    expect(events).toEqual(['update:off', 'change:off'])
  })

  it('非法初值只校正一次，后续外部赋值不再补发事件', async () => {
    const wrapper = await mountSwitch({ modelValue: 'unknown', activeValue: 'on', inactiveValue: 'off' })
    expect(wrapper.emitted('update:modelValue')).toEqual([['off']])
    expect(wrapper.emitted('change')).toEqual([[{ value: 'off' }]])

    await wrapper.setProps({ modelValue: 'still-unknown' })
    await settle()
    expect(wrapper.emitted('update:modelValue')).toEqual([['off']])
    expect(wrapper.emitted('change')).toEqual([[{ value: 'off' }]])
  })

  it('初始值合法时不发任何事件', async () => {
    const wrapper = await mountSwitch({ modelValue: 'on', activeValue: 'on', inactiveValue: 'off' })
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
  })
})

describe('Switch 交互拦截与异步失效', () => {
  it('disabled / loading 阻止新的点击，loading 同时优先显示加载指示器', async () => {
    const disabled = await mountSwitch({ disabled: true })
    await disabled.trigger('click')
    expect(disabled.emitted('update:modelValue')).toBeUndefined()
    expect(disabled.element.style.opacity).toBe('0.4')
    disabled.unmount()

    const loading = await mountSwitch({ loading: true })
    await loading.trigger('click')
    expect(loading.emitted('update:modelValue')).toBeUndefined()
    expect(loading.element.style.opacity).toBe('0.75')
    loading.unmount()

    const both = await mountSwitch({ disabled: true, loading: true })
    // 旧版两条同名规则里 loading 在后，实际生效的是 0.75。
    expect(both.element.style.opacity).toBe('0.75')
  })

  it('beforeChange 同步真值通过、假值拒绝、同步抛错拒绝', async () => {
    const passed = await mountSwitch({ beforeChange: (value: boolean) => value === true })
    await passed.trigger('click')
    expect(passed.emitted('update:modelValue')).toEqual([[true]])
    passed.unmount()

    const rejected = await mountSwitch({ beforeChange: () => false })
    await rejected.trigger('click')
    expect(rejected.emitted('update:modelValue')).toBeUndefined()
    rejected.unmount()

    const thrown = await mountSwitch({
      beforeChange: () => {
        throw new Error('boom')
      }
    })
    await thrown.trigger('click')
    expect(thrown.emitted('update:modelValue')).toBeUndefined()
  })

  it('beforeChange 异步 resolve false / reject 都不切换', async () => {
    const resolvedFalse = await mountSwitch({ beforeChange: () => Promise.resolve(false) })
    await resolvedFalse.trigger('click')
    await settle()
    expect(resolvedFalse.emitted('update:modelValue')).toBeUndefined()
    resolvedFalse.unmount()

    const rejected = await mountSwitch({ beforeChange: () => Promise.reject(new Error('no')) })
    await rejected.trigger('click')
    await settle()
    expect(rejected.emitted('update:modelValue')).toBeUndefined()
  })

  it('新的请求让旧请求失效，只有最新请求提交一次事件', async () => {
    const resolvers: Array<(value: boolean) => void> = []
    const wrapper = await mountSwitch({
      beforeChange: () =>
        new Promise<boolean>((resolve) => {
          resolvers.push(resolve)
        })
    })
    await wrapper.trigger('click')
    await wrapper.trigger('click')
    expect(resolvers).toHaveLength(2)

    resolvers[1](true)
    await settle()
    expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
    expect(wrapper.emitted('change')).toEqual([[{ value: true }]])

    resolvers[0](true)
    await settle()
    expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
  })

  it('外部 model / activeValue / inactiveValue 变化让在途请求失效', async () => {
    const cases: Array<Record<string, unknown>> = [{ modelValue: true }, { activeValue: false }, { inactiveValue: true }]
    for (const nextProps of cases) {
      let resolvePending: ((value: boolean) => void) | undefined
      const wrapper = await mountSwitch({
        modelValue: false,
        beforeChange: () =>
          new Promise<boolean>((resolve) => {
            resolvePending = resolve
          })
      })
      await wrapper.trigger('click')
      await wrapper.setProps(nextProps)
      resolvePending!(true)
      await settle()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      wrapper.unmount()
    }
  })

  it('卸载后晚到的 beforeChange 结果不再提交', async () => {
    let resolvePending: ((value: boolean) => void) | undefined
    const wrapper = await mountSwitch({
      beforeChange: () =>
        new Promise<boolean>((resolve) => {
          resolvePending = resolve
        })
    })
    await wrapper.trigger('click')
    wrapper.unmount()
    resolvePending!(true)
    await settle()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('等待期间 disabled 作废请求；loading 仍只禁止新动作', async () => {
    for (const blocked of ['disabled', 'loading']) {
      let resolvePending: ((value: boolean) => void) | undefined
      const wrapper = await mountSwitch({
        beforeChange: () =>
          new Promise<boolean>((resolve) => {
            resolvePending = resolve
          })
      })
      await wrapper.trigger('click')
      await wrapper.setProps({ [blocked]: true })
      await wrapper.trigger('click')
      resolvePending!(true)
      await settle()
      expect(wrapper.emitted('update:modelValue')).toEqual(blocked === 'disabled' ? undefined : [[true]])
      expect(wrapper.emitted('change')).toEqual(blocked === 'disabled' ? undefined : [[{ value: true }]])
      wrapper.unmount()
    }
  })

  it('同一个 thenable 多次 settle 只提交一次', async () => {
    let resolvePending: ((value: boolean) => void) | undefined
    let rejectPending: ((reason: unknown) => void) | undefined
    const thenable = {
      then(onFulfilled: (value: boolean) => void, onRejected: (reason: unknown) => void) {
        resolvePending = onFulfilled
        rejectPending = onRejected
      }
    }
    const wrapper = await mountSwitch({ beforeChange: (() => thenable) as any })
    await wrapper.trigger('click')
    resolvePending!(true)
    rejectPending!(new Error('late'))
    resolvePending!(true)
    await settle()
    expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
  })
})

describe('Switch 加载配置、图标与样式', () => {
  it('loadingProps 不修改调用者对象，过滤 undefined 并保留显式 false/0/空串', async () => {
    // inheritColor 是旧 Loading 字段，故意作为未声明的额外字段传入，验证不会被透传。
    const loadingProps: SwitchLoadingProps & { inheritColor: boolean } = {
      type: undefined,
      color: '#123456',
      size: 0,
      text: '',
      direction: 'horizontal',
      customSpinnerClass: 'outer',
      inheritColor: true
    }
    const snapshot = { ...loadingProps }
    const wrapper = await mountSwitch({ loading: true, loadingProps })
    expect(loadingProps).toEqual(snapshot)

    const loading = wrapper.findComponent(WdLoading)
    expect(loading.props('type')).toBe('spinner')
    expect(loading.props('color')).toBe('#123456')
    expect(loading.props('size')).toBe(0)
    expect(loading.props('text')).toBe('')
    expect(loading.props('direction')).toBe('horizontal')
    expect(loading.props('customSpinnerClass')).toBe('outer wd-switch__action-loading')
    // 旧 Loading 的 inheritColor 在 x 未迁移，不能被当作已生效的兼容字段透传。
    expect(loading.attributes('inheritcolor')).toBeUndefined()
  })

  it('未提供 loadingProps 时：spinner、内部类、尺寸随开关 0.5 倍', async () => {
    const wrapper = await mountSwitch({ loading: true })
    let loading = wrapper.findComponent(WdLoading)
    expect(loading.props('type')).toBe('spinner')
    expect(loading.props('size')).toBe('13px')
    expect(loading.props('customSpinnerClass')).toBe('wd-switch__action-loading')

    await wrapper.setProps({ size: 48 })
    await settle()
    loading = wrapper.findComponent(WdLoading)
    expect(loading.props('size')).toBe('24px')
  })

  it('resolveSwitchLoadingProps 是纯函数，空配置只补默认值', () => {
    // type 为空串是故意非法输入：验证空串被保留而不是回落到默认 spinner。
    const source = { size: undefined, text: '', type: '' as LoadingType, customSpinnerClass: '' }
    expect(resolveSwitchLoadingProps(source, '10px')).toMatchObject({
      size: '10px',
      text: '',
      type: '',
      customSpinnerClass: 'wd-switch__action-loading'
    })
    expect(source).toEqual({ size: undefined, text: '', type: '', customSpinnerClass: '' })
    expect(resolveSwitchLoadingProps(undefined, '10px')).toMatchObject({
      type: 'spinner',
      size: '10px',
      customSpinnerClass: 'wd-switch__action-loading'
    })
  })

  it('图标优先于文本，loading 优先于动作图标', async () => {
    const innerIcon = await mountSwitch({ modelValue: true, activeText: '上班', activeIcon: 'check' })
    expect(innerIcon.find('.wd-switch__inner-text').exists()).toBe(false)
    const inner = innerIcon.find('.wd-switch__inner-icon')
    expect(inner.exists()).toBe(true)
    expect(inner.findComponent(WdIcon).props('name')).toBe('check')
    expect(inner.findComponent(WdIcon).props('size')).toBe('13px')
    expect(inner.findComponent(WdIcon).props('color')).toBe('#FFFFFFFF')
    innerIcon.unmount()

    const inactive = await mountSwitch({ inactiveText: '下班', inactiveIcon: 'close' })
    expect(inactive.findComponent(WdIcon).props('color')).toBe('#868A9CFF')
    inactive.unmount()

    const actionIcon = await mountSwitch({ modelValue: true, activeActionIcon: 'check' })
    const action = actionIcon.find('.wd-switch__action-icon')
    expect(action.findComponent(WdIcon).props('name')).toBe('check')
    expect(action.findComponent(WdIcon).props('color')).toBe('#1C64FDFF')
    actionIcon.unmount()

    const loadingWithIcon = await mountSwitch({ loading: true, activeActionIcon: 'check' })
    expect(loadingWithIcon.findComponent(WdLoading).exists()).toBe(true)
    expect(loadingWithIcon.find('.wd-switch__action-icon').exists()).toBe(false)
  })

  it('文案随状态切换颜色、间距与字号', async () => {
    const wrapper = await mountSwitch({ activeText: '上班', inactiveText: '下班' })
    const text = wrapper.get<HTMLElement>('.wd-switch__inner-text')
    expect(text.text()).toBe('下班')
    expect(text.element.style.fontSize).toBe('14px')
    expect(text.element.style.color).toBe('rgb(134, 138, 156)')
    expect(text.element.style.marginLeft).toBe('4px')
    expect(text.element.style.marginRight).toBe('0px')

    await wrapper.setProps({ modelValue: true })
    await settle()
    expect(text.text()).toBe('上班')
    expect(text.element.style.color).toBe('rgb(255, 255, 255)')
    expect(text.element.style.marginLeft).toBe('0px')
    expect(text.element.style.marginRight).toBe('4px')
    expectThemeBackground(wrapper.get<HTMLElement>('.wd-switch__inner').element.style.backgroundColor, 'switch-color-active-bg', 'rgb(28, 100, 253)')
    expect(wrapper.get<HTMLElement>('.wd-switch__inner').element.style.paddingLeft).toBe('8px')
    expect(wrapper.get<HTMLElement>('.wd-switch__inner').element.style.paddingRight).toBe('28px')
  })

  it('自定义颜色覆盖主题色，active 与 inactive 各自生效', async () => {
    const wrapper = await mountSwitch({ modelValue: true, activeColor: '#12B886', inactiveColor: '#F14646' })
    const inner = wrapper.get<HTMLElement>('.wd-switch__inner')
    expect(inner.element.style.backgroundColor).toBe('rgb(18, 184, 134)')
    await wrapper.setProps({ modelValue: false })
    await settle()
    expect(inner.element.style.backgroundColor).toBe('rgb(241, 70, 70)')
  })

  it('四尺寸的根字号、内层高度、最小宽度、操作块与图标都是具体 px', async () => {
    for (const size of [24, 32, 40, 48]) {
      const wrapper = await mountSwitch({ size, modelValue: true, activeIcon: 'check' })
      const action = wrapper.get<HTMLElement>('.wd-switch__action')
      expect(wrapper.element.style.fontSize).toBe(`${size}px`)
      expect(wrapper.get<HTMLElement>('.wd-switch__inner').element.style.height).toBe(`${size + 4}px`)
      expect(wrapper.get<HTMLElement>('.wd-switch__inner').element.style.minWidth).toBe(`${size * 1.8 + 4}px`)
      expect(action.element.style.width).toBe(`${size}px`)
      expect(action.element.style.height).toBe(`${size}px`)
      expect(wrapper.findComponent(WdIcon).props('size')).toBe(`${size * 0.5}px`)
      wrapper.unmount()
    }
  })

  it('shape 决定内层与操作块圆角', async () => {
    const round = await mountSwitch({ shape: 'round' })
    expect(round.get<HTMLElement>('.wd-switch__inner').element.style.borderRadius).toBe('9999px')
    expect(round.get<HTMLElement>('.wd-switch__action').element.style.borderRadius).toBe('9999px')
    expect(round.classes()).toContain('wd-switch--round')
    round.unmount()

    const square = await mountSwitch({ shape: 'square' })
    expect(square.get<HTMLElement>('.wd-switch__inner').element.style.borderRadius).toBe('4px')
    expect(square.get<HTMLElement>('.wd-switch__action').element.style.borderRadius).toBe('2px')
    expect(square.classes()).toContain('wd-switch--square')
    square.unmount()

    // 旧版只有 square 覆盖基础全圆角，非法 shape 与 round 表现一致。
    const invalidShape = await mountSwitch({ shape: 'triangle' as any })
    expect(invalidShape.get<HTMLElement>('.wd-switch__inner').element.style.borderRadius).toBe('9999px')
    expect(invalidShape.get<HTMLElement>('.wd-switch__action').element.style.borderRadius).toBe('9999px')
    expect(invalidShape.classes()).toContain('wd-switch--triangle')
  })

  it('外部类与根样式绑定到约定节点', async () => {
    const wrapper = await mountSwitch({ customClass: 'outer', customStyle: 'margin-right:12px;' })
    expect(wrapper.classes()).toContain('outer')
    expect(wrapper.element.style.marginRight).toBe('12px')
  })

  it('主题覆盖基础语义键后，开关颜色与禁用透明度跟随变化', async () => {
    const modelValue = ref(false)
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { primary6: '#123456', filledStrong: '#ABCDEF', opacityDisabled: '0.5' } },
      slots: { default: () => h(WdSwitch, { modelValue: modelValue.value, disabled: true }) }
    })
    await settle()
    expect(wrapper.get<HTMLElement>('.wd-switch__inner').element.style.backgroundColor).toBe('rgb(171, 205, 239)')
    expect(wrapper.get<HTMLElement>('.wd-switch').element.style.opacity).toBe('0.5')

    await wrapper.setProps({ themeVars: { primary6: '#123456', filledStrong: '#FEDCBA', opacityDisabled: '0.5' } })
    await settle()
    expect(wrapper.get<HTMLElement>('.wd-switch__inner').element.style.backgroundColor).toBe('rgb(254, 220, 186)')

    // 激活态背景跟随 primary-6，而不是写死初始值。
    await wrapper.setProps({ themeVars: { primary6: '#654321', filledStrong: '#FEDCBA', opacityDisabled: '0.5' } })
    modelValue.value = true
    await settle()
    expectThemeBackground(wrapper.get<HTMLElement>('.wd-switch__inner').element.style.backgroundColor, 'switch-color-active-bg', 'rgb(101, 67, 33)')
  })
})

describe('Switch 尺寸换算、令牌与测量 helper', () => {
  it('组件令牌映射到现有基础/语义键，并带局部默认值', () => {
    const tokens = resolveTheme()
    expect(tokens).toMatchObject({
      'switch-color-action-bg': '#FFFFFFFF',
      'switch-color-action-icon': '#1C64FDFF',
      'switch-color-active-bg': '#1C64FDFF',
      'switch-color-inner-active-text': '#FFFFFFFF',
      'switch-color-inner-inactive-text': '#868A9CFF',
      'switch-color-active-icon': '#FFFFFFFF',
      'switch-color-inactive-bg': '#E5E6EBFF',
      'switch-color-inactive-icon': '#868A9CFF',
      'switch-left-right-padding': '8px',
      'switch-top-bottom-padding': '2px',
      'switch-size': '26px',
      'switch-inner-font-size': '14px',
      'switch-radius': '4px',
      'switch-radius-full': '9999px',
      'switch-radius-action': '2px',
      'switch-radius-action-full': '9999px',
      'switch-spacing': '4px',
      'switch-disabled': '0.4'
    })
  })

  it('size 解析：数字与 px 字符串换算，0 与非 px 单位回落到主题默认值', () => {
    expect(parseSwitchPx(26)).toBe(26)
    expect(parseSwitchPx('26')).toBe(26)
    expect(parseSwitchPx('26px')).toBe(26)
    expect(parseSwitchPx('2rem')).toBeNull()
    expect(parseSwitchPx('0')).toBeNull()
    expect(parseSwitchPx(Number.NaN)).toBeNull()
    expect(resolveSwitchSize(undefined, 26)).toEqual({ fontSize: '26px', px: 26 })
    expect(resolveSwitchSize(32, 26)).toEqual({ fontSize: '32px', px: 32 })
    expect(resolveSwitchSize('20', 26)).toEqual({ fontSize: '20px', px: 20 })
    expect(resolveSwitchSize(0, 26)).toEqual({ fontSize: '26px', px: 26 })
    expect(resolveSwitchSize('2rem', 26)).toEqual({ fontSize: '26px', px: 26 })
  })

  it('resolveActionOffset 对非法与负值归零，minWidth 按 1.8em 推导', () => {
    expect(resolveActionOffset({ innerWidth: 128, actionSize: 26, padding: 2 })).toBe(98)
    expect(resolveActionOffset({ innerWidth: 10, actionSize: 26, padding: 2 })).toBe(0)
    expect(resolveActionOffset({ innerWidth: Number.NaN, actionSize: 26, padding: 2 })).toBe(0)
    expect(resolveInnerMinWidth(26, 2)).toBeCloseTo(50.8, 5)
    expect(resolveInnerMinWidth(48, 2)).toBeCloseTo(90.4, 5)
    expect(resolveInnerMinWidth(Number.NaN, 2)).toBe(0)
  })

  it('测量后操作块位移改为具体 px，首次放置不带动画，后续变化才过渡', async () => {
    innerWidth = 128
    const wrapper = await mountSwitch({ activeText: '上班', inactiveText: '下班' })
    const action = wrapper.get<HTMLElement>('.wd-switch__action')
    expect(action.element.style.transform).toBe('translateX(0px)')
    expect(action.element.style.transitionDuration).toBe('0s')

    innerWidth = 160
    await wrapper.setProps({ modelValue: true })
    await settle()
    expect(action.element.style.transform).toBe('translateX(130px)')
    expect(action.element.style.transitionDuration).toBe('0.3s')
    await wrapper.setProps({ modelValue: false })
    await settle()
    expect(action.element.style.transform).toBe('translateX(0px)')
  })

  it('测量失败时保留最小宽度兜底，不写 NaN', async () => {
    queryFails = true
    const wrapper = await mountSwitch({ activeText: '上班' })
    const action = wrapper.get<HTMLElement>('.wd-switch__action')
    expect(action.element.style.transform).toBe('translateX(0px)')
    expect(action.element.style.transform).not.toContain('NaN')
  })

  it('createSwitchMeasure 只提交最新请求，超时/取消/卸载不提交', async () => {
    vi.useFakeTimers()
    const commits: Array<[number | null, boolean]> = []
    const readers: Array<(rect: { left: number; top: number; width: number; height: number } | null) => void> = []
    const controller = createSwitchMeasure(
      (id, done) => {
        readers.push(done)
      },
      (geometry, animate) => commits.push([geometry ? geometry.innerWidth : null, animate]),
      'inner',
      200
    )

    const first = controller.update()
    const second = controller.update()
    expect(readers).toHaveLength(2)
    readers[0]({ left: 0, top: 0, width: 100, height: 30 })
    await expect(first).resolves.toBeNull()
    expect(commits).toEqual([])

    readers[1]({ left: 0, top: 0, width: 120, height: 30 })
    await expect(second).resolves.toEqual({ innerWidth: 120 })
    expect(commits).toEqual([[120, false]])

    const third = controller.update()
    readers[2]({ left: 0, top: 0, width: 140, height: 30 })
    await expect(third).resolves.toEqual({ innerWidth: 140 })
    expect(commits[1]).toEqual([140, true])

    const timedOut = controller.update()
    await vi.advanceTimersByTimeAsync(200)
    await expect(timedOut).resolves.toBeNull()
    expect(commits[2]).toEqual([null, false])

    const invalid = controller.update()
    readers[4]({ left: 0, top: 0, width: 0, height: 0 })
    await expect(invalid).resolves.toBeNull()
    expect(commits[3]).toEqual([null, false])

    const cancelled = controller.update()
    controller.cancel()
    await expect(cancelled).resolves.toBeNull()
    expect(commits).toHaveLength(4)

    controller.dispose()
    await expect(controller.update()).resolves.toBeNull()
    expect(commits).toHaveLength(4)
  })
})
