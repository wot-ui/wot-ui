import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdRate from '../uni_modules/wot-ui-x/components/wd-rate/wd-rate.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import { readRateTouch } from '../uni_modules/wot-ui-x/components/wd-rate/touch'
import {
  parseLinearGradient,
  resolveRateActivePaint,
  resolveRateColor,
  type RateColorResolution
} from '../uni_modules/wot-ui-x/components/wd-rate/paint'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

/** 默认条件分支是 mp-weixin；app 分支由 WOT_X_TEST_PLATFORM 切换，仍只是 jsdom 契约测试。 */
const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
const supportsGradientText = !['app', 'app-harmony'].includes(platform)

const tokens = resolveTheme()
const readToken = (key: string) => (tokens as Record<string, string>)[key]

const SINGLE_GRADIENT = 'linear-gradient(180deg, rgba(255, 238, 0, 1) 0%, rgba(250, 176, 21, 1) 100%)'
const SEGMENT_GRADIENTS = [
  'linear-gradient(180deg, rgba(255, 238, 0, 1) 0%, rgba(250, 176, 21, 1) 100%)',
  'linear-gradient(315deg, rgba(245, 34, 34, 1) 0%, rgba(255, 117, 102, 1) 100%)'
]

let warnSpy: MockInstance

beforeEach(() => {
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  document.body.innerHTML = ''
})

function mountRate(props: Record<string, unknown> = {}) {
  return mount(WdRate, { props })
}

function styleText(node: { attributes: (name: string) => string | undefined }) {
  return (node.attributes('style') || '').replace(/\s+/g, '')
}

function fillCount(wrapper: VueWrapper) {
  return wrapper.findAll('.wd-rate__fill').length
}

function firstFillColor(wrapper: VueWrapper) {
  return wrapper.find('.wd-rate__fill').findComponent(WdIcon).props('color')
}

function baseIconColor(wrapper: VueWrapper) {
  const item = wrapper.findAll('.wd-rate__item').find((item) => !item.find('.wd-rate__fill').exists())!
  return item.findComponent(WdIcon).props('color')
}

async function clickRest(wrapper: VueWrapper, index: number) {
  await wrapper.findAll('.wd-rate__zone--rest')[index].trigger('click')
}

async function clickHalf(wrapper: VueWrapper, index: number) {
  await wrapper.findAll('.wd-rate__zone--half')[index].trigger('click')
}

describe('Rate 点击、半星与清空（与旧 src 行为对齐）', () => {
  it('不同选中图标在整选、半选、清空切换时不混叠轮廓', async () => {
    const wrapper = mountRate({ modelValue: 1, num: 2, allowHalf: true, icon: 'thumb-down-fill', activeIcon: 'thumb-up-fill' })
    const names = () =>
      wrapper
        .findAll('.wd-rate__item')[0]
        .findAllComponents(WdIcon)
        .map((icon: VueWrapper<InstanceType<typeof WdIcon>>) => icon.props('name'))
    expect(names()).toEqual(['thumb-up-fill'])
    expect(wrapper.findAll('.wd-rate__item')[1].findComponent(WdIcon).props('name')).toBe('thumb-down-fill')

    await wrapper.setProps({ modelValue: 0.5 })
    expect(names()).toEqual(['thumb-up-fill', 'thumb-up-fill'])
    expect(
      wrapper
        .findAll('.wd-rate__item')[0]
        .findAllComponents(WdIcon)
        .map((icon: VueWrapper<InstanceType<typeof WdIcon>>) => icon.props('color'))
    ).toEqual(['#C9CBD4FF', '#FAAD14FF'])

    await wrapper.setProps({ modelValue: 0 })
    expect(names()).toEqual(['thumb-down-fill'])
    expect(wrapper.find('.wd-rate__fill').exists()).toBe(false)
  })

  it('点击整星发 update:modelValue 再发 change({ value })，受控时不改父值', async () => {
    const wrapper = mountRate({ modelValue: 2 })
    await clickRest(wrapper, 3)
    expect(wrapper.emitted('update:modelValue')).toEqual([[4]])
    expect(wrapper.emitted('change')).toEqual([[{ value: 4 }]])
    expect(Object.keys(wrapper.emitted()).filter((name) => name === 'update:modelValue' || name === 'change')).toEqual([
      'update:modelValue',
      'change'
    ])
    // 父级没有回写 modelValue：显示仍是 2 颗，组件不自行写值。
    expect(wrapper.props('modelValue')).toBe(2)
    expect(fillCount(wrapper)).toBe(2)
  })

  it('allowHalf 时左半区给半星、右半区给整星', async () => {
    const wrapper = mountRate({ modelValue: 1, allowHalf: true })
    await clickHalf(wrapper, 1)
    expect(wrapper.emitted('update:modelValue')).toEqual([[1.5]])
    await clickRest(wrapper, 1)
    expect(wrapper.emitted('update:modelValue')).toEqual([[1.5], [2]])
  })

  it('clearable 只在重复点击最小值时归零：整星 1、半星 0.5', async () => {
    const full = mountRate({ modelValue: 1, clearable: true })
    await clickRest(full, 0)
    expect(full.emitted('update:modelValue')).toEqual([[0]])

    const half = mountRate({ modelValue: 0.5, clearable: true, allowHalf: true })
    await clickHalf(half, 0)
    expect(half.emitted('update:modelValue')).toEqual([[0]])
  })

  it('clearable 重复点击非最小值不清空，其他值也不受最小值影响', async () => {
    const wrapper = mountRate({ modelValue: 3, clearable: true })
    await clickRest(wrapper, 0)
    expect(wrapper.emitted('update:modelValue')).toEqual([[1]])

    const half = mountRate({ modelValue: 3.5, clearable: true, allowHalf: true })
    await clickHalf(half, 3)
    expect(half.emitted('update:modelValue')).toEqual([[3.5]])
  })

  it('未设置 clearable 时重复点击最小值保持原值', async () => {
    const wrapper = mountRate({ modelValue: 1 })
    await clickRest(wrapper, 0)
    expect(wrapper.emitted('update:modelValue')).toEqual([[1]])
    expect(wrapper.emitted('change')).toEqual([[{ value: 1 }]])
  })

  it('readonly 与 disabled 都不触发点击事件', async () => {
    const readonly = mountRate({ modelValue: 2, allowHalf: true, readonly: true })
    await clickRest(readonly, 4)
    await clickHalf(readonly, 0)
    expect(readonly.emitted('update:modelValue')).toBeFalsy()

    const disabled = mountRate({ modelValue: 2, disabled: true })
    await clickRest(disabled, 4)
    expect(disabled.emitted('update:modelValue')).toBeFalsy()
  })
})

describe('Rate 原生触点读取', () => {
  it('兼容数组触点与非Array的原生TouchList对象', () => {
    expect(readRateTouch({ touches: [{ clientX: 12, clientY: 34 }] })).toEqual({ clientX: 12, clientY: 34 })
    const touchList = Object.assign({ 0: { clientX: 56, clientY: 78 } }, { length: 1 })
    expect(Array.isArray(touchList)).toBe(false)
    expect(readRateTouch({ touches: touchList })).toEqual({ clientX: 56, clientY: 78 })
    expect(readRateTouch({ touches: Object.assign({}, { length: 0 }) })).toBeNull()
    expect(readRateTouch({ touches: Object.assign({ 0: { clientX: Number.NaN, clientY: 1 } }, { length: 1 }) })).toBeNull()
  })
})

describe('Rate 显示计算（陈旧列表、allowHalf 动态与 num 边界）', () => {
  it('allowHalf 变化立即重算，不需要等 num 或 modelValue 再变', async () => {
    const wrapper = mountRate({ modelValue: 2.5 })
    expect(fillCount(wrapper)).toBe(2)

    await wrapper.setProps({ allowHalf: true })
    expect(fillCount(wrapper)).toBe(3)
    expect(styleText(wrapper.findAll('.wd-rate__fill')[2])).toContain('width:50%')

    await wrapper.setProps({ allowHalf: false })
    expect(fillCount(wrapper)).toBe(2)
  })

  it('null / 非数值清空旧列表且不回写父值；恢复数值后重新绘制', async () => {
    const wrapper = mountRate({ modelValue: 3 })
    expect(fillCount(wrapper)).toBe(3)

    await wrapper.setProps({ modelValue: null })
    expect(fillCount(wrapper)).toBe(0)
    // 旧首次渲染时 rateList 为空，null 不绘制星星本身，而不只是不填充。
    expect(wrapper.findAll('.wd-rate__item')).toHaveLength(0)

    await wrapper.setProps({ modelValue: '4' })
    expect(fillCount(wrapper)).toBe(0)
    expect(wrapper.findAll('.wd-rate__item')).toHaveLength(0)
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()

    await wrapper.setProps({ modelValue: 2 })
    expect(fillCount(wrapper)).toBe(2)
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('小数 num 生成 ceil(num) 个星，num<=0 / 非有限值给空列表', async () => {
    const decimal = mountRate({ modelValue: 0, num: 2.5 })
    expect(decimal.findAll('.wd-rate__item')).toHaveLength(3)

    const zero = mountRate({ modelValue: 3, num: 0 })
    expect(zero.findAll('.wd-rate__item')).toHaveLength(0)

    const negative = mountRate({ modelValue: 1, num: -2 })
    expect(negative.findAll('.wd-rate__item')).toHaveLength(0)

    const infinite = mountRate({ modelValue: 1, num: Infinity })
    expect(infinite.findAll('.wd-rate__item')).toHaveLength(0)

    const notANumber = mountRate({ modelValue: 1, num: NaN })
    expect(notANumber.findAll('.wd-rate__item')).toHaveLength(0)
  })

  it('分数超出 num 时全部整星，负分显示空星且不生成半星', async () => {
    const over = mountRate({ modelValue: 6, num: 2 })
    expect(fillCount(over)).toBe(2)
    expect(styleText(over.findAll('.wd-rate__fill')[1])).toContain('width:100%')

    const negative = mountRate({ modelValue: -1, allowHalf: true })
    expect(fillCount(negative)).toBe(0)
    expect(negative.findAll('.wd-rate__item')).toHaveLength(5)
  })
})

describe('Rate 颜色：双段阈值、空数组、令牌与渐变降级', () => {
  it('数组按总分 60% 阈值取前两色，不是逐星配色；缺第 1 项仍用第 0 项', async () => {
    const pair = ['#111111', '#222222']
    const low = mountRate({ modelValue: 3, num: 5, activeColor: pair })
    expect(firstFillColor(low)).toBe('#111111')

    const high = mountRate({ modelValue: 3.5, num: 5, activeColor: pair })
    expect(firstFillColor(high)).toBe('#222222')

    const single = mountRate({ modelValue: 5, num: 5, activeColor: ['#333333'] })
    expect(firstFillColor(single)).toBe('#333333')
  })

  it('空数组回退默认选中色并只告警一次', async () => {
    const wrapper = mountRate({ modelValue: 2, activeColor: [] })
    expect(firstFillColor(wrapper)).toBe('#FAAD14FF')
    const emptyWarnings = warnSpy.mock.calls.filter(([message]) => String(message).includes('空数组'))
    expect(emptyWarnings).toHaveLength(1)

    await wrapper.setProps({ modelValue: 3 })
    expect(warnSpy.mock.calls.filter(([message]) => String(message).includes('空数组'))).toHaveLength(1)
  })

  it('默认未选中色沿用旧 rate-color 解析值 #C9CBD4FF', () => {
    const wrapper = mountRate({ modelValue: 1 })
    expect(baseIconColor(wrapper)).toBe('#C9CBD4FF')
  })

  it('color 支持纯色、主题变量与渐变的纯色降级', () => {
    const solid = mountRate({ modelValue: 1, color: '#00ff00' })
    expect(baseIconColor(solid)).toBe('#00ff00')

    const variable = mountRate({ modelValue: 1, color: 'var(--wot-red-6)' })
    expect(baseIconColor(variable)).toBe('#F14646FF')

    const gradient = mountRate({ modelValue: 1, color: SINGLE_GRADIENT })
    expect(baseIconColor(gradient)).toBe('rgba(255, 238, 0, 1)')
  })

  it('非 App 使用局部 glyph 渐变，App 只使用渐变首个颜色纯色（分平台条件分支）', () => {
    const wrapper = mountRate({ modelValue: 2, activeColor: SINGLE_GRADIENT })
    if (supportsGradientText) {
      const glyphs = wrapper.findAll('.wd-rate__glyph--gradient')
      expect(glyphs).toHaveLength(2)
      expect(styleText(glyphs[0])).toContain('background-image:linear-gradient(180deg')
      expect(wrapper.find('.wd-rate__fill').findComponent(WdIcon).exists()).toBe(false)
    } else {
      expect(wrapper.findAll('.wd-rate__glyph--gradient')).toHaveLength(0)
      expect(firstFillColor(wrapper)).toBe('rgba(255, 238, 0, 1)')
    }
  })

  it('渐变解析只接受明确列出的线性渐变语法', () => {
    expect(parseLinearGradient(SINGLE_GRADIENT)?.colors).toEqual(['rgba(255, 238, 0, 1)', 'rgba(250, 176, 21, 1)'])
    expect(parseLinearGradient(SEGMENT_GRADIENTS[1])?.colors).toEqual(['rgba(245, 34, 34, 1)', 'rgba(255, 117, 102, 1)'])
    expect(parseLinearGradient('linear-gradient(-90deg, #ffffff 0%, #000000 100%)')?.colors).toEqual(['#ffffff', '#000000'])
    expect(parseLinearGradient('linear-gradient(180deg, #fff 0%, #eee 50%, #000 100%)')?.colors).toEqual(['#fff', '#eee', '#000'])

    const rejected = [
      'linear-gradient(to right, #fff, #000)',
      'linear-gradient(180deg, #fff)',
      'linear-gradient(180deg, red 0%, blue 100%)',
      'radial-gradient(180deg, #fff 0%, #000 100%)',
      'linear-gradient(180deg, #fff 0%, #000 100%'
    ]
    for (const value of rejected) expect(parseLinearGradient(value)).toBeNull()
  })

  it('无法解析的渐变回退主题纯色并记录诊断，不输出空值或非法 color', () => {
    const resolution = resolveRateColor({
      value: 'linear-gradient(to right, red, blue)',
      readToken,
      fallback: '#FAAD14FF',
      gradientText: true
    })
    expect(resolution.solid).toBe('#FAAD14FF')
    expect(resolution.gradient).toBe('')
    expect(resolution.diagnostics).toContain('invalid-gradient')
  })

  it('themeVars 覆盖后 var(--wot-*) 立即解析为新值', () => {
    const light = resolveTheme('light')
    const overridden = resolveTheme('light', { red6: '#123456' })
    const read = (theme: Record<string, string>) => (key: string) => theme[key]
    expect(resolveRateColor({ value: 'var(--wot-red-6)', readToken: read(light), fallback: '#FAAD14FF' }).solid).toBe('#F14646FF')
    expect(resolveRateColor({ value: 'var(--wot-red-6)', readToken: read(overridden), fallback: '#FAAD14FF' }).solid).toBe('#123456')
  })

  it('未传颜色时使用调用方提供的主题纯色兜底', () => {
    expect(resolveRateColor({ value: undefined, readToken, fallback: '#C9CBD4FF' })).toEqual({
      solid: '#C9CBD4FF',
      gradient: '',
      colors: [],
      diagnostics: []
    })
  })

  it('缺失令牌回退默认色并给出 missing-token 诊断', () => {
    const resolution = resolveRateColor({ value: 'var(--wot-not-generated)', readToken, fallback: '#FAAD14FF' })
    expect(resolution.solid).toBe('#FAAD14FF')
    expect(resolution.diagnostics).toContain('missing-token')
  })

  it('选中色解析同时覆盖单值、数组与渐变', () => {
    const base = { readToken, fallback: '#FAAD14FF' }
    const single = resolveRateActivePaint({ ...base, activeColor: '#abcdef', modelValue: 4, num: 5 })
    expect(single.solid).toBe('#abcdef')

    const nullScore = resolveRateActivePaint({ ...base, activeColor: ['#111111', '#222222'], modelValue: null, num: 5 })
    expect(nullScore.solid).toBe('#111111')

    const stringScore = resolveRateActivePaint({ ...base, activeColor: ['#111111', '#222222'], modelValue: '5', num: 5 })
    expect(stringScore.solid).toBe('#222222')

    const gradient: RateColorResolution = resolveRateActivePaint({
      ...base,
      activeColor: SINGLE_GRADIENT,
      modelValue: 4,
      num: 5,
      gradientText: true
    })
    expect(gradient.solid).toBe('rgba(255, 238, 0, 1)')
    expect(gradient.gradient).toBe(SINGLE_GRADIENT)
    expect(gradient.colors).toHaveLength(2)

    const appLike = resolveRateActivePaint({ ...base, activeColor: SINGLE_GRADIENT, modelValue: 4, num: 5, gradientText: false })
    expect(appLike.solid).toBe('rgba(255, 238, 0, 1)')
    expect(appLike.gradient).toBe('')
  })
})

describe('Rate 尺寸、间距、状态样式', () => {
  it('默认 24px 尺寸、6px 间距，最后一颗不留右间距', () => {
    const wrapper = mountRate({ modelValue: 1, num: 3 })
    const items = wrapper.findAll('.wd-rate__item')
    expect(styleText(items[0])).toContain('width:24px')
    expect(styleText(items[0])).toContain('margin-right:6px')
    expect(styleText(items[1])).toContain('margin-right:6px')
    expect(styleText(items[2])).toContain('margin-right:0px')
  })

  it('size / space 支持数字与带单位字符串，space=0 保留零间距', () => {
    const wrapper = mountRate({ modelValue: 1, num: 2, size: '36', space: 12 })
    const items = wrapper.findAll('.wd-rate__item')
    expect(styleText(items[0])).toContain('width:36px')
    expect(styleText(items[0])).toContain('margin-right:12px')
    expect(styleText(items[1])).toContain('margin-right:0px')

    const zero = mountRate({ modelValue: 1, num: 2, space: 0 })
    expect(styleText(zero.findAll('.wd-rate__item')[0])).toContain('margin-right:0px')

    const em = mountRate({ modelValue: 1, num: 2, size: '2em' })
    expect(styleText(em.findAll('.wd-rate__item')[0])).toContain('width:2em')
  })

  it('disabled 使用旧 rate-disabled-opacity，readonly 不改变透明度；block 占满宽度', () => {
    const disabled = mountRate({ modelValue: 1, disabled: true })
    expect(disabled.classes()).toContain('is-disabled')
    expect(styleText(disabled)).toContain('opacity:0.4')

    const readonly = mountRate({ modelValue: 1, readonly: true })
    expect(readonly.classes()).not.toContain('is-disabled')
    expect(styleText(readonly)).not.toContain('opacity')

    const block = mountRate({ modelValue: 1, block: true })
    expect(block.classes()).toContain('wd-rate--block')
  })
})
