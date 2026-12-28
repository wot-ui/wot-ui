import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdColorPicker from '../uni_modules/wot-ui-x/components/wd-color-picker/wd-color-picker.vue'
import { defaultColorPresets } from '../uni_modules/wot-ui-x/components/wd-color-picker/constants'
import {
  colorToHsv,
  formatAlpha,
  formatColor,
  getNumericInputValue,
  hsvToRgb,
  hueToHex,
  isSameColor,
  isValidColor,
  normalizeAlphaOutput,
  normalizePresets,
  parseColor,
  resolveActiveFormat,
  resolveFormatOptions,
  rgbToHsv
} from '../uni_modules/wot-ui-x/components/wd-color-picker/color'
import type { ColorPickerFormat } from '../uni_modules/wot-ui-x/components/wd-color-picker/types'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

let currentRect = { left: 0, top: 0, width: 200, height: 100 }
let currentBottomInset = 0
let clipboardSpy = vi.fn()
let deferRectResolve: ((rect: typeof currentRect) => void) | null = null

function stubUni() {
  clipboardSpy = vi.fn(({ success }: { success?: () => void }) => success?.())
  vi.stubGlobal('uni', {
    getWindowInfo() {
      return { safeAreaInsets: { bottom: currentBottomInset } }
    },
    createSelectorQuery() {
      const query = {
        in() {
          return query
        },
        select() {
          return { boundingClientRect: () => query }
        },
        exec(callback: (rects: unknown) => void) {
          if (deferRectResolve) {
            const resolver = deferRectResolve
            deferRectResolve = null
            resolver(currentRect)
            Promise.resolve().then(() => callback([currentRect]))
            return
          }
          callback([currentRect])
        }
      }
      return query
    },
    setClipboardData: clipboardSpy
  })
}

beforeEach(() => {
  currentRect = { left: 0, top: 0, width: 200, height: 100 }
  currentBottomInset = 0
  deferRectResolve = null
  stubUni()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function settle(times = 6) {
  for (let i = 0; i < times; i++) {
    await nextTick()
    await Promise.resolve()
  }
}

describe('ColorPicker X 纯颜色引擎', () => {
  it('支持 HEX / HEXA / RGB / RGBA / HSL / HSLA / transparent 转换与严格校验', () => {
    expect(parseColor('#2f65f6')).toEqual({ r: 47, g: 101, b: 246, a: 1 })
    const parsedHexa = parseColor('#ff000080')
    expect(parsedHexa?.r).toBe(255)
    expect(parsedHexa?.g).toBe(0)
    expect(parsedHexa?.b).toBe(0)
    expect(parsedHexa?.a).toBeCloseTo(128 / 255, 6)
    expect(parseColor('rgba(10, 20, 30, 50%)')).toEqual({ r: 10, g: 20, b: 30, a: 0.5 })
    expect(parseColor('hsla(240deg, 100%, 50%, 0.4)')).toEqual({ r: 0, g: 0, b: 255, a: 0.4 })
    expect(parseColor('transparent')).toEqual({ r: 0, g: 0, b: 0, a: 0 })

    expect(isValidColor('')).toBe(false)
    expect(isValidColor('rgb(, , )')).toBe(false)
    expect(isValidColor('rgb(1, 2, 3, 4, 5)')).toBe(false)
    expect(isValidColor('#12345')).toBe(false)

    const hsv = colorToHsv('#ff0000', { h: 0, s: 0, v: 0, a: 1 })
    expect(formatColor({ ...hsv, a: 0.5 }, 'rgba', true)).toBe('rgba(255, 0, 0, 0.5)')
    expect(formatColor({ ...hsv, a: 0.5 }, 'rgba', false)).toBe('rgb(255, 0, 0)')
    expect(formatColor({ ...hsv, a: 0.5 }, 'hexa', true)).toBe('#ff000080')
    expect(hueToHex(120)).toBe('#00ff00')
    expect(hsvToRgb(rgbToHsv({ r: 12, g: 34, b: 56, a: 0.75 }))).toEqual({ r: 12, g: 34, b: 56, a: 0.75 })
    expect(isSameColor('#ff0000', 'rgb(255, 0, 0)')).toBe(true)
    expect(resolveFormatOptions(['hex', 'hexa', 'rgba'], false)).toEqual(['hex'])
    expect(resolveActiveFormat('hexa', ['hex'])).toBe('hex')
    expect(normalizePresets(['#ff0000', 'transparent', 'bad'], false)).toEqual([{ label: '#ff0000', value: '#ff0000' }])

    // 极低透明度 #ff000001 与极暗色 #010000 往返不丢精度
    expect(formatColor(colorToHsv('#ff000001', { h: 0, s: 0, v: 0, a: 1 }), 'hexa', true)).toBe('#ff000001')
    expect(isSameColor('#ff000001', '#ff000000')).toBe(false)
    const darkHsl = formatColor(colorToHsv('#010000', { h: 0, s: 0, v: 0, a: 1 }), 'hsl', false)
    expect(darkHsl).not.toBe('hsl(0, 100%, 0%)')
    expect(parseColor(darkHsl)).toEqual({ r: 1, g: 0, b: 0, a: 1 })
  })

  it('normalizeAlphaOutput 覆盖全部 256 alpha 字节与极小边界并保持幂等、字节保真与 isSameColor 对称性', () => {
    for (let byte = 0; byte <= 255; byte++) {
      const alpha = byte / 255
      const out = normalizeAlphaOutput(alpha)
      expect(Math.round(out * 255)).toBe(byte)
      expect(normalizeAlphaOutput(out)).toBe(out)
      if (byte > 0) expect(out).toBeGreaterThan(0)

      const hexExpected = `#ff0000${byte.toString(16).padStart(2, '0')}`
      const hsv = { h: 0, s: 100, v: 100, a: alpha }
      const hexa = formatColor(hsv, 'hexa', true)
      expect(hexa).toBe(hexExpected)
      expect(formatColor(colorToHsv(hexa, hsv), 'hexa', true)).toBe(hexExpected)

      const rgba = formatColor(hsv, 'rgba', true)
      const parsedRgba = parseColor(rgba)!
      expect(Math.round(parsedRgba.a * 255)).toBe(byte)
      expect(formatColor(rgbToHsv(parsedRgba), 'rgba', true)).toBe(rgba)

      const hsla = formatColor(hsv, 'hsla', true)
      const parsedHsla = parseColor(hsla)!
      expect(Math.round(parsedHsla.a * 255)).toBe(byte)
      expect(formatColor(rgbToHsv(parsedHsla), 'hsla', true)).toBe(hsla)
    }

    expect(normalizeAlphaOutput(0)).toBe(0)
    expect(normalizeAlphaOutput(1)).toBe(1)
    expect(normalizeAlphaOutput(-0.5)).toBe(0)
    expect(normalizeAlphaOutput(1.5)).toBe(1)
    expect(normalizeAlphaOutput(NaN)).toBe(0)
    expect(normalizeAlphaOutput(Infinity)).toBe(0)
    expect(normalizeAlphaOutput(0.00049)).toBe(0.0005)
    expect(normalizeAlphaOutput(0.0005)).toBe(0.0005)
    expect(normalizeAlphaOutput(0.001)).toBe(0.001)

    const boundaryAlphas = [
      0,
      0.0000001,
      0.000049,
      0.00005,
      0.00044,
      0.00045,
      0.00049,
      0.0005,
      0.00095,
      0.001,
      0.0015,
      0.00196,
      1 / 255,
      0.0175,
      0.03345,
      0.25,
      0.5,
      0.85,
      1
    ]
    for (const alpha of boundaryAlphas) {
      const normalized = normalizeAlphaOutput(alpha)
      expect(normalizeAlphaOutput(normalized)).toBe(normalized)
      expect(Math.round(normalized * 255)).toBe(Math.round(alpha * 255))
      if (alpha > 0) expect(normalized).toBeGreaterThan(0)

      const raw = `rgba(255, 0, 0, ${formatAlpha(alpha)})`
      const roundtripRgba = formatColor(colorToHsv(raw, { h: 0, s: 100, v: 100, a: 1 }), 'rgba', true)
      const roundtripHsla = formatColor(colorToHsv(raw, { h: 0, s: 100, v: 100, a: 1 }), 'hsla', true)
      expect(formatColor(colorToHsv(roundtripRgba, { h: 0, s: 100, v: 100, a: 1 }), 'rgba', true)).toBe(roundtripRgba)
      expect(formatColor(colorToHsv(roundtripHsla, { h: 0, s: 100, v: 100, a: 1 }), 'hsla', true)).toBe(roundtripHsla)
      expect(isSameColor(raw, roundtripRgba)).toBe(true)
      expect(isSameColor(roundtripRgba, raw)).toBe(true)
    }

    const tinyRgba = formatColor({ h: 0, s: 100, v: 100, a: 0.00049 }, 'rgba', true)
    expect(tinyRgba).toBe('rgba(255, 0, 0, 0.0005)')
    expect(formatColor(colorToHsv(tinyRgba, { h: 0, s: 100, v: 100, a: 1 }), 'rgba', true)).toBe('rgba(255, 0, 0, 0.0005)')
    const tinyHsla = formatColor({ h: 0, s: 100, v: 100, a: 0.00049 }, 'hsla', true)
    expect(tinyHsla).toBe('hsla(0, 100%, 50%, 0.0005)')
    expect(formatColor(colorToHsv(tinyHsla, { h: 0, s: 100, v: 100, a: 1 }), 'hsla', true)).toBe('hsla(0, 100%, 50%, 0.0005)')
    expect(isSameColor('rgba(255, 0, 0, 0.00049)', 'rgba(255, 0, 0, 0.0005)')).toBe(true)
    expect(isSameColor('rgba(255, 0, 0, 0.0005)', 'rgba(255, 0, 0, 0.00049)')).toBe(true)
    expect(isSameColor('rgba(255, 0, 0, 0.0005)', 'rgba(255, 0, 0, 0.001)')).toBe(false)
    expect(isSameColor('rgba(255, 0, 0, 0.001)', 'rgba(255, 0, 0, 0.0005)')).toBe(false)
  })

  it('parseStrictNumber 合法/非法数字边界及短规模异常字符串线性拒绝', () => {
    expect(parseColor('rgba(0, +10, 255, 1)')).toEqual({ r: 0, g: 10, b: 255, a: 1 })
    expect(parseColor('rgba(12., .5, 0.5, +.5)')).toEqual({ r: 12, g: 1, b: 1, a: 0.5 })
    expect(parseColor('rgba(255, 0, 0, 50%)')).toEqual({ r: 255, g: 0, b: 0, a: 0.5 })
    expect(parseColor('hsla(120deg, 50.5%, .5%, 0.25)')).toEqual({ r: 1, g: 2, b: 1, a: 0.25 })
    expect(parseColor('rgba(-5, 300, 12.5, .25)')).toEqual({ r: 0, g: 255, b: 13, a: 0.25 })

    const invalidNumbers = ['', '.', '+', '-', '+.', '-.', '1..2', '1.2.3', '1e5', '1E-2', '0x10', '12px', 'NaN', 'Infinity', '-Infinity', '1 2']
    for (const token of invalidNumbers) {
      expect(parseColor(`rgba(${token}, 0, 0, 1)`)).toBeNull()
      expect(parseColor(`rgba(255, 0, 0, ${token})`)).toBeNull()
      expect(parseColor(`hsla(${token}, 50%, 50%, 1)`)).toBeNull()
    }

    const longInvalidInputs = [
      `rgba(${'1'.repeat(4000)}x, 0, 0, 1)`,
      `rgba(255, 0, 0, ${'0'.repeat(4000)}x)`,
      `hsla(${'1'.repeat(2000)}.${'2'.repeat(2000)}x, 50%, 50%, 1)`
    ]
    for (const input of longInvalidInputs) {
      expect(parseColor(input)).toBeNull()
      expect(isValidColor(input)).toBe(false)
    }
  })
})

describe('WdColorPicker X 组件逻辑契约', () => {
  it('默认渲染完整结构且不输出嵌套 var()', () => {
    const wrapper = mount(WdColorPicker)

    expect(wrapper.find('.wd-color-picker__palette').exists()).toBe(true)
    expect(wrapper.find('.wd-color-picker__track--hue').exists()).toBe(true)
    expect(wrapper.find('.wd-color-picker__track--alpha').exists()).toBe(true)
    expect(wrapper.findAll('.wd-color-picker__hue-segment').length).toBe(6)
    expect(wrapper.findAll('.wd-color-picker__preset').length).toBe(defaultColorPresets.length)
    expect(wrapper.html()).not.toContain('var(')
  })

  it('明暗主题下动态输出具体令牌颜色（无 var()）', async () => {
    const lightTokens = resolveTheme('light')
    const darkTokens = resolveTheme('dark')

    const lightHost = defineComponent({
      render() {
        return h(WdConfigProvider, { theme: 'light' }, { default: () => h(WdColorPicker) })
      }
    })
    const darkHost = defineComponent({
      render() {
        return h(WdConfigProvider, { theme: 'dark' }, { default: () => h(WdColorPicker) })
      }
    })

    const lightWrapper = mount(lightHost)
    const darkWrapper = mount(darkHost)
    await settle()

    const lightPanelStyle = lightWrapper.find('.wd-color-picker__panel').attributes('style') || ''
    const darkPanelStyle = darkWrapper.find('.wd-color-picker__panel').attributes('style') || ''
    expect(lightPanelStyle).not.toContain('var(')
    expect(darkPanelStyle).not.toContain('var(')
    expect(lightPanelStyle).not.toBe(darkPanelStyle)
    expect(lightTokens['filled-oppo']).not.toBe(darkTokens['filled-oppo'])
  })

  it('触摸滑动色板、色相与透明度滑轨并锁定滚动事件', async () => {
    const wrapper = mount(WdColorPicker, {
      props: {
        modelValue: 'rgba(255, 0, 0, 1)',
        format: 'rgba'
      }
    })
    await settle()

    const palette = wrapper.find('.wd-color-picker__palette')
    await palette.trigger('touchstart', { touches: [{ clientX: 100, clientY: 50 }] })
    await settle()
    expect(wrapper.emitted('customChange')).toBeTruthy()

    const preventDefault = vi.fn()
    const stopPropagation = vi.fn()
    await palette.trigger('touchmove', {
      touches: [{ clientX: 150, clientY: 20 }],
      preventDefault,
      stopPropagation
    })
    expect(preventDefault).toHaveBeenCalled()
    expect(stopPropagation).toHaveBeenCalled()

    await wrapper.find('.wd-color-picker__track--hue').trigger('touchstart', {
      touches: [{ clientX: 100, clientY: 5 }]
    })
    await wrapper.find('.wd-color-picker__track--alpha').trigger('touchstart', {
      touches: [{ clientX: 100, clientY: 5 }]
    })
    await settle()

    const changes = wrapper.emitted('change') as string[][]
    expect(changes.length).toBeGreaterThanOrEqual(3)
    expect(changes[changes.length - 1][0]).toContain('0.5')
  })

  it('非法 HEX 与通道输入失焦回滚，合法输入触发更新', async () => {
    const wrapper = mount(WdColorPicker, {
      props: {
        modelValue: '#2f65f6',
        format: 'hex'
      }
    })

    const input = wrapper.find('.wd-color-picker__input-field')
    await input.setValue('invalid-hex')
    await input.trigger('blur')
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    expect((input.element as HTMLInputElement).value).toBe('#2f65f6')

    await input.setValue('#00ff00')
    await input.trigger('blur')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['#00ff00'])
  })

  it('disabled 阻止交互；readonly 阻止修改但允许复制', async () => {
    const disabledWrapper = mount(WdColorPicker, {
      props: {
        modelValue: '#2f65f6',
        disabled: true
      }
    })
    await disabledWrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
    await disabledWrapper.find('.wd-color-picker__copy').trigger('click')
    expect(disabledWrapper.emitted('update:modelValue')).toBeFalsy()
    expect(disabledWrapper.emitted('copy')).toBeFalsy()

    const readonlyWrapper = mount(WdColorPicker, {
      props: {
        modelValue: '#2f65f6',
        readonly: true
      }
    })
    await readonlyWrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
    expect(readonlyWrapper.emitted('update:modelValue')).toBeFalsy()

    await readonlyWrapper.find('.wd-color-picker__copy').trigger('click')
    expect(clipboardSpy).toHaveBeenCalledWith(expect.objectContaining({ data: '#2f65f6' }))
    expect(readonlyWrapper.emitted('copy')?.[0]).toEqual(['#2f65f6'])
  })

  it('弹窗模式支持确认提交、取消回滚与 beforeConfirm 拦截', async () => {
    const beforeConfirm = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    const wrapper = mount(WdColorPicker, {
      props: {
        popup: true,
        modelValue: '#2f65f6',
        format: 'hex',
        presets: ['#ff0000', '#00ff00'],
        beforeConfirm
      },
      slots: {
        default: '<view class="trigger-btn">Select</view>'
      }
    })

    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await settle()
    expect(wrapper.emitted('open')).toBeTruthy()

    await wrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
    // 第一次 beforeConfirm 返回 false，保持弹窗打开且不提交
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')).toBeFalsy()

    // 取消回滚
    await wrapper.find('.wd-color-picker__action--cancel').trigger('click')
    await settle()
    expect(wrapper.emitted('cancel')).toBeTruthy()

    // 再次打开并选择绿色，第二次 beforeConfirm 返回 true，提交新值
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await settle()
    await wrapper.findAll('.wd-color-picker__preset')[1].trigger('click')
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['#00ff00'])
    expect(wrapper.emitted('confirm')?.[0]).toEqual(['#00ff00'])
  })

  it('safeAreaInsetBottom 读取真实底部安全距离，且异步 beforeConfirm 保护外部写入与状态切换', async () => {
    currentBottomInset = 34
    let resolveConfirm!: (ok: boolean) => void
    const wrapper = mount(WdColorPicker, {
      props: {
        popup: true,
        visible: true,
        safeAreaInsetBottom: true,
        modelValue: '#2f65f6',
        format: 'hex',
        presets: ['#ff0000', '#00ff00'],
        beforeConfirm: () =>
          new Promise<boolean>((resolve) => {
            resolveConfirm = resolve
          })
      }
    })
    await settle()

    expect(wrapper.find('.wd-color-picker__popup-wraper').attributes('style')).toMatch(/padding-bottom:\s*34px/)

    await wrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    await wrapper.setProps({ modelValue: '#00ff00' })
    resolveConfirm(true)
    await settle()

    expect(wrapper.emitted('confirm')).toBeFalsy()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('mousedown 后在异步测量前松开鼠标不会残留 mousemove 监听', async () => {
    let releaseRect!: () => void
    vi.stubGlobal('uni', {
      getWindowInfo: () => ({ safeAreaInsets: { bottom: 0 } }),
      createSelectorQuery() {
        const query = {
          in: () => query,
          select: () => ({ boundingClientRect: () => query }),
          exec(callback: (rects: unknown) => void) {
            releaseRect = () => callback([currentRect])
          }
        }
        return query
      },
      setClipboardData: clipboardSpy
    })

    const wrapper = mount(WdColorPicker, {
      props: { modelValue: '#2f65f6', format: 'hex' }
    })
    const palette = wrapper.find('.wd-color-picker__palette')

    const downPromise = palette.trigger('mousedown', { clientX: 20, clientY: 20 })
    window.dispatchEvent(new MouseEvent('mouseup'))
    releaseRect()
    await downPromise
    await settle()

    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 150, clientY: 50 }))
    await settle()
    expect(wrapper.emitted('change')).toBeFalsy()
  })

  it('touchend 之后滞留 touchmove 不重新激活拖动，且失焦非法 HEX 经 nextTick 强制回滚', async () => {
    const wrapper = mount(WdColorPicker, {
      props: { modelValue: '#2f65f6', format: 'hex' }
    })
    await settle()

    const palette = wrapper.find('.wd-color-picker__palette')
    await palette.trigger('touchstart', { touches: [{ clientX: 20, clientY: 20 }] })
    await palette.trigger('touchend')
    await settle()
    const countBeforeStray = wrapper.emitted('change')?.length ?? 0

    await palette.trigger('touchmove', { touches: [{ clientX: 160, clientY: 120 }] })
    await settle()
    expect(wrapper.emitted('change')?.length ?? 0).toBe(countBeforeStray)

    const input = wrapper.find('.wd-color-picker__input-field')
    const validBeforeBlur = input.attributes('value')
    input.element.dispatchEvent(new CustomEvent('blur', { detail: { value: 'not-a-color' } }))
    await nextTick()
    expect(input.attributes('value')).toBe('not-a-color')
    await settle()
    expect(input.attributes('value')).toBe(validBeforeBlur)
  })

  it('rgba/hsla 格式化与切换保留 #ff000001 的非零 alpha 精度不归零', async () => {
    const lowAlphaHsv = colorToHsv('#ff000001', { h: 0, s: 0, v: 0, a: 1 })
    const rgbaStr = formatColor(lowAlphaHsv, 'rgba', true)
    const hslaStr = formatColor(lowAlphaHsv, 'hsla', true)

    expect(rgbaStr).not.toBe('rgba(255, 0, 0, 0)')
    expect(hslaStr).not.toBe('hsla(0, 100%, 50%, 0)')
    expect(formatColor(colorToHsv(rgbaStr, { h: 0, s: 0, v: 0, a: 1 }), 'hexa', true)).toBe('#ff000001')
    expect(formatColor(colorToHsv(hslaStr, { h: 0, s: 0, v: 0, a: 1 }), 'hexa', true)).toBe('#ff000001')

    const wrapper = mount(WdColorPicker, {
      props: {
        modelValue: '#ff000001',
        format: 'hexa',
        showAlpha: true,
        formats: ['hexa', 'rgba', 'hsla']
      }
    })

    await wrapper.find('.wd-color-picker__format-switch').trigger('click')
    await wrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')
    const emittedRgba = wrapper.emitted('update:modelValue')?.[0]?.[0] as string
    expect(emittedRgba).not.toBe('rgba(255, 0, 0, 0)')
    expect(formatColor(colorToHsv(emittedRgba, { h: 0, s: 0, v: 0, a: 1 }), 'hexa', true)).toBe('#ff000001')

    await wrapper.find('.wd-color-picker__format-switch').trigger('click')
    await wrapper.findAll('.wd-color-picker__format-option')[2].trigger('click')
    const emittedHsla = wrapper.emitted('update:modelValue')?.[1]?.[0] as string
    expect(emittedHsla).not.toBe('hsla(0, 100%, 50%, 0)')
    expect(formatColor(colorToHsv(emittedHsla, { h: 0, s: 0, v: 0, a: 1 }), 'hexa', true)).toBe('#ff000001')
  })

  it('beforeConfirm await 期间 showAlpha 变化会使旧确认失效', async () => {
    let resolveConfirm!: (ok: boolean) => void
    const wrapper = mount(WdColorPicker, {
      props: {
        popup: true,
        visible: true,
        modelValue: 'rgba(47, 101, 246, 0.5)',
        format: 'rgba',
        showAlpha: true,
        presets: ['rgba(255, 0, 0, 0.5)'],
        beforeConfirm: () =>
          new Promise<boolean>((resolve) => {
            resolveConfirm = resolve
          })
      }
    })
    await settle()

    await wrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    await wrapper.setProps({ showAlpha: false })
    resolveConfirm(true)
    await settle()

    expect(wrapper.emitted('confirm')).toBeFalsy()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    expect(wrapper.emitted('change')).toBeFalsy()
  })

  it('beforeConfirm await 期间 disabled/readonly 经 true 再恢复 false 仍禁止提交旧确认', async () => {
    for (const propName of ['disabled', 'readonly'] as const) {
      let resolveConfirm!: (ok: boolean) => void
      const wrapper = mount(WdColorPicker, {
        props: {
          popup: true,
          visible: true,
          modelValue: '#2f65f6',
          format: 'hex',
          presets: ['#ff0000'],
          beforeConfirm: () =>
            new Promise<boolean>((resolve) => {
              resolveConfirm = resolve
            })
        }
      })
      await settle()

      await wrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
      await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
      await wrapper.setProps({ [propName]: true })
      await wrapper.setProps({ [propName]: false })
      resolveConfirm(true)
      await settle()

      expect(wrapper.emitted('confirm')).toBeFalsy()
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
      expect(wrapper.emitted('change')).toBeFalsy()
    }
  })

  it('HSL 输入框聚焦失焦未编辑不会把 #010000 变黑，单通道编辑保留其余通道精度', async () => {
    const wrapper = mount(WdColorPicker, {
      props: {
        modelValue: '#010000',
        format: 'hsl',
        showAlpha: false
      }
    })
    await settle()

    const inputs = wrapper.findAll('.wd-color-picker__input-field')
    expect(inputs.length).toBe(3)

    await inputs[2].trigger('blur')
    await settle()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    expect(wrapper.emitted('change')).toBeFalsy()

    await inputs[0].setValue('120')
    await inputs[0].trigger('blur')
    await settle()
    const emitted = wrapper.emitted('update:modelValue')?.[0]?.[0] as string
    expect(emitted).toBeTruthy()
    expect(parseColor(emitted)).toEqual({ r: 0, g: 1, b: 0, a: 1 })
  })

  it('不透明格式 hex/rgb/hsl 自身 v-model 回写不重置内部 alpha，真正外部更新仍同步', async () => {
    const { ref } = await import('vue')
    for (const fmt of ['hex', 'rgb', 'hsl'] as const) {
      const model = ref('#2f65f6')
      const Host = defineComponent({
        setup() {
          return () =>
            h(WdColorPicker, {
              modelValue: model.value,
              'onUpdate:modelValue': (val: string) => {
                model.value = val
              },
              format: fmt,
              showAlpha: true
            })
        }
      })
      const wrapper = mount(Host)
      await settle()

      await wrapper.find('.wd-color-picker__track--alpha').trigger('touchstart', {
        touches: [{ clientX: 100, clientY: 5 }]
      })
      await settle()
      const alphaThumbBefore = wrapper.findAll('.wd-color-picker__track-thumb')[1].attributes('style') || ''
      expect(alphaThumbBefore).toContain('left: 50%')

      await wrapper.find('.wd-color-picker__track--hue').trigger('touchstart', {
        touches: [{ clientX: 100, clientY: 5 }]
      })
      await settle()
      const picker = wrapper.findComponent(WdColorPicker)
      const emittedList = picker.emitted('update:modelValue') as string[][]
      expect(emittedList?.length).toBeGreaterThanOrEqual(1)
      expect(model.value).toBe(emittedList[emittedList.length - 1][0])
      const alphaThumbAfterEcho = wrapper.findAll('.wd-color-picker__track-thumb')[1].attributes('style') || ''
      expect(alphaThumbAfterEcho).toContain('left: 50%')

      model.value = '#00ff00'
      await settle()
      const alphaThumbAfterExternal = wrapper.findAll('.wd-color-picker__track-thumb')[1].attributes('style') || ''
      expect(alphaThumbAfterExternal).toContain('left: 100%')
    }
  })

  it('弹窗模式格式切换仅作草稿，确认成功才发 update:format，取消/close 均回滚；内联模式仍即时通知', async () => {
    const beforeConfirm = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    const wrapper = mount(WdColorPicker, {
      props: {
        popup: true,
        modelValue: '#2f65f6',
        format: 'hex',
        formats: ['hex', 'rgba'],
        beforeConfirm
      },
      slots: { default: ({ value }: { value: string }) => h('view', { class: 't-fmt' }, value) }
    })

    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await settle()
    await wrapper.find('.wd-color-picker__format-switch').trigger('click')
    await wrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')
    expect(wrapper.find('.wd-color-picker__format-switch').text()).toBe('RGBA')
    expect(wrapper.find('.t-fmt').text()).toBe('#2f65f6')
    expect(wrapper.emitted('update:format')).toBeFalsy()

    await wrapper.find('.wd-color-picker__action--cancel').trigger('click')
    await settle()
    expect(wrapper.emitted('update:format')).toBeFalsy()

    // 遮罩关闭（popup @close）回滚草稿格式
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await settle()
    expect(wrapper.find('.wd-color-picker__format-switch').text()).toBe('HEX')
    await wrapper.find('.wd-color-picker__format-switch').trigger('click')
    await wrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')
    wrapper.findComponent({ name: 'wd-popup' }).vm.$emit('close')
    wrapper.findComponent({ name: 'wd-popup' }).vm.$emit('update:modelValue', false)
    await settle()
    expect(wrapper.emitted('update:format')).toBeFalsy()

    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await settle()
    expect(wrapper.find('.wd-color-picker__format-switch').text()).toBe('HEX')
    await wrapper.find('.wd-color-picker__format-switch').trigger('click')
    await wrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')
    ;(wrapper.vm as { close: () => void }).close()
    await settle()
    expect(wrapper.emitted('update:format')).toBeFalsy()

    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await settle()
    expect(wrapper.find('.wd-color-picker__format-switch').text()).toBe('HEX')
    await wrapper.find('.wd-color-picker__format-switch').trigger('click')
    await wrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')

    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('update:format')).toBeFalsy()

    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('update:format')?.[0]).toEqual(['rgba'])
    expect(wrapper.emitted('confirm')?.[0]).toEqual(['rgba(47, 101, 246, 1)'])

    // 内联模式仍即时发出 update:format
    const inlineWrapper = mount(WdColorPicker, {
      props: {
        modelValue: '#2f65f6',
        format: 'hex',
        formats: ['hex', 'rgba']
      }
    })
    await inlineWrapper.find('.wd-color-picker__format-switch').trigger('click')
    await inlineWrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')
    expect(inlineWrapper.emitted('update:format')?.[0]).toEqual(['rgba'])
  })

  it('格式菜单通过 v-show 切换显隐，选择格式同 tick 隐藏且不销毁 v-for 子树', async () => {
    const wrapper = mount(WdColorPicker, {
      props: {
        modelValue: '#ff000001',
        format: 'hexa',
        formats: ['hexa', 'rgba', 'hsla']
      }
    })
    await settle()

    const menu = wrapper.find('.wd-color-picker__format-menu')
    expect(menu.exists()).toBe(true)
    expect((menu.element as HTMLElement).style.display).toBe('none')

    await wrapper.find('.wd-color-picker__format-switch').trigger('click')
    expect((menu.element as HTMLElement).style.display).toBe('')

    await wrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')
    expect(menu.exists()).toBe(true)
    expect((menu.element as HTMLElement).style.display).toBe('none')
    expect(wrapper.emitted('update:format')?.[0]).toEqual(['rgba'])
    expect(wrapper.emitted('change')?.[0]).toEqual(['rgba(255, 0, 0, 0.004)'])
  })

  it('极小非零 alpha（0.0000001）采用非指数十进制序列化，A 输入不畸变且解析往返保真', async () => {
    const tinyHsv = { h: 0, s: 100, v: 100, a: 0.0000001 }
    const rgbaText = formatColor(tinyHsv, 'rgba', true)
    const hslaText = formatColor(tinyHsv, 'hsla', true)
    expect(rgbaText).toBe('rgba(255, 0, 0, 0.0000001)')
    expect(hslaText).toBe('hsla(0, 100%, 50%, 0.0000001)')
    expect(rgbaText).not.toContain('e')
    expect(parseColor(rgbaText)?.a).toBe(0.0000001)
    expect(parseColor(hslaText)?.a).toBe(0.0000001)
    expect(parseColor('rgba(255, 0, 0, 1e-7)')).toBeNull()
    expect(parseColor('rgba(255, 0, 0, 0.5abc)')).toBeNull()
    expect(formatAlpha(0.0000001)).toBe('0.0000001')
    expect(getNumericInputValue('a', formatAlpha(0.0000001))).toBe('0.0000001')
    expect(isSameColor('rgba(255, 0, 0, 0.0000001)', 'rgba(255, 0, 0, 0)')).toBe(false)

    const wrapper = mount(WdColorPicker, {
      props: {
        modelValue: 'rgba(255, 0, 0, 0.0000001)',
        format: 'rgba',
        showAlpha: true
      }
    })
    await settle()

    const inputs = wrapper.findAll('.wd-color-picker__input-field')
    expect((inputs[3].element as HTMLInputElement).value).toBe('0.0000001')

    await inputs[3].trigger('blur')
    await inputs[3].trigger('confirm', { detail: { value: '0.0000001' } })
    await settle()
    expect(wrapper.emitted('change')).toBeFalsy()
    expect((inputs[3].element as HTMLInputElement).value).toBe('0.0000001')

    await inputs[0].setValue('128')
    await inputs[0].trigger('blur')
    await settle()
    expect(wrapper.emitted('change')?.[0]).toEqual(['rgba(128, 0, 0, 0.0000001)'])

    await inputs[3].setValue('0.0000002')
    await inputs[3].trigger('blur')
    await settle()
    expect(wrapper.emitted('change')?.[1]).toEqual(['rgba(128, 0, 0, 0.0000002)'])
  })

  it('pendingSelfModelValue 仅在当前回写周期有效：父拒绝/迟到更新不吞后续外部不透明值，连续 emit 仍保内部 alpha', async () => {
    // 1. 父拒绝更新 -> 内部保持 alpha=0.5 且拖动色相发出不透明 HEX，后续独立同值外部更新必须同步 alpha=1
    const rejectedWrapper = mount(WdColorPicker, {
      props: {
        modelValue: '#2f65f6',
        format: 'hex',
        formats: ['hex', 'rgba'],
        showAlpha: true
      }
    })
    await settle()
    const alphaTrack = rejectedWrapper.find('.wd-color-picker__track--alpha')
    await alphaTrack.trigger('touchstart', { touches: [{ clientX: 100, clientY: 5 }] })
    await alphaTrack.trigger('touchend')
    await settle()
    const hueTrack = rejectedWrapper.find('.wd-color-picker__track--hue')
    await hueTrack.trigger('touchstart', { touches: [{ clientX: 60, clientY: 5 }] })
    await hueTrack.trigger('touchend')
    await settle()
    const rejectedEmitted = (rejectedWrapper.emitted('update:modelValue') as string[][] | undefined)?.[0]?.[0]
    expect(rejectedEmitted).toMatch(/^#[0-9a-f]{6}$/)
    expect(rejectedEmitted).not.toBe('#2f65f6')

    await rejectedWrapper.setProps({ modelValue: rejectedEmitted })
    await settle()
    await rejectedWrapper.find('.wd-color-picker__format-switch').trigger('click')
    await rejectedWrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')
    await settle()
    const rejectedChanges = rejectedWrapper.emitted('change') as string[][]
    expect(rejectedChanges[rejectedChanges.length - 1][0]).toMatch(/^rgba\(\d+, \d+, \d+, 1\)$/)

    // 2. 真实父组件同步 v-model 回写 + 连续 emit：最终回写仍保留内部 alpha=0.5
    const { ref } = await import('vue')
    const SyncHost = defineComponent({
      setup() {
        const val = ref('#2f65f6')
        const fmt = ref<ColorPickerFormat>('hex')
        return () =>
          h(WdColorPicker, {
            modelValue: val.value,
            'onUpdate:modelValue': (next: string) => {
              val.value = next
            },
            format: fmt.value,
            'onUpdate:format': (next: ColorPickerFormat) => {
              fmt.value = next
            },
            formats: ['hex', 'rgba'],
            showAlpha: true
          })
      }
    })
    const syncedHost = mount(SyncHost)
    await settle()
    const syncedAlpha = syncedHost.find('.wd-color-picker__track--alpha')
    await syncedAlpha.trigger('touchstart', { touches: [{ clientX: 100, clientY: 5 }] })
    await syncedAlpha.trigger('touchend')
    await settle()
    const syncedHue = syncedHost.find('.wd-color-picker__track--hue')
    await syncedHue.trigger('touchstart', { touches: [{ clientX: 50, clientY: 5 }] })
    await syncedHue.trigger('touchmove', { touches: [{ clientX: 140, clientY: 5 }] })
    await syncedHue.trigger('touchend')
    await settle()
    await syncedHost.find('.wd-color-picker__format-switch').trigger('click')
    await syncedHost.findAll('.wd-color-picker__format-option')[1].trigger('click')
    await settle()
    const syncedPicker = syncedHost.findComponent(WdColorPicker)
    const syncedChanges = syncedPicker.emitted('change') as string[][]
    expect(syncedChanges[syncedChanges.length - 1][0]).toMatch(/^rgba\(\d+, \d+, \d+, 0\.5\)$/)

    // 3. 迟到异步更新（超出当次同步回写周期）视为外部不透明色同步 alpha=1
    const lateWrapper = mount(WdColorPicker, {
      props: {
        modelValue: '#2f65f6',
        format: 'hex',
        formats: ['hex', 'rgba'],
        showAlpha: true
      }
    })
    await settle()
    const lateAlpha = lateWrapper.find('.wd-color-picker__track--alpha')
    await lateAlpha.trigger('touchstart', { touches: [{ clientX: 100, clientY: 5 }] })
    await lateAlpha.trigger('touchend')
    await settle()
    const lateHue = lateWrapper.find('.wd-color-picker__track--hue')
    await lateHue.trigger('touchstart', { touches: [{ clientX: 60, clientY: 5 }] })
    await lateHue.trigger('touchend')
    const lateEmitted = (lateWrapper.emitted('update:modelValue') as string[][] | undefined)?.[0]?.[0]
    expect(lateEmitted).toMatch(/^#[0-9a-f]{6}$/)
    await new Promise((r) => setTimeout(r, 20))
    await lateWrapper.setProps({ modelValue: lateEmitted })
    await settle()
    await lateWrapper.find('.wd-color-picker__format-switch').trigger('click')
    await lateWrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')
    await settle()
    const lateChanges = lateWrapper.emitted('change') as string[][]
    expect(lateChanges[lateChanges.length - 1][0]).toMatch(/^rgba\(\d+, \d+, \d+, 1\)$/)
  })

  it('beforeConfirm 等待期间修改颜色或格式草稿会作废旧 ticket，保持弹窗打开且旧 resolve/reject 不干扰新确认', async () => {
    const pending: Array<{ value: string; resolve: (v: boolean) => void; reject: (e: Error) => void }> = []
    const beforeConfirm = vi.fn(
      (value: string) =>
        new Promise<boolean>((resolve, reject) => {
          pending.push({ value, resolve, reject })
        })
    )

    const wrapper = mount(WdColorPicker, {
      props: {
        popup: true,
        modelValue: '#2f65f6',
        format: 'hex',
        formats: ['hex', 'rgba'],
        presets: ['#ff0000', '#00ff00'],
        beforeConfirm
      },
      slots: { default: '<view class="trigger-btn">Select</view>' }
    })

    // 场景 A：等待中修改颜色草稿 -> 作废旧 ticket、保持弹窗打开、子面板输入框一致、重新确认
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await settle()
    await wrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(1)
    expect(pending[0].value).toBe('#ff0000')

    await wrapper.findAll('.wd-color-picker__preset')[1].trigger('click')
    await settle()
    expect((wrapper.find('.wd-color-picker__input-field').element as HTMLInputElement).value).toBe('#00ff00')

    pending[0].resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')).toBeFalsy()
    expect(wrapper.find('.wd-color-picker__action--confirm').exists()).toBe(true)

    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(2)
    expect(pending[1].value).toBe('#00ff00')
    pending[1].resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')?.[0]).toEqual(['#00ff00'])

    // 场景 B：等待中切换格式草稿 -> 作废旧 ticket，随后发起新确认，旧 ticket reject 不干扰新 ticket
    await wrapper.setProps({ modelValue: '#00ff00' })
    await settle()
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await settle()
    await wrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(3)
    expect(pending[2].value).toBe('#ff0000')

    await wrapper.find('.wd-color-picker__format-switch').trigger('click')
    await wrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')
    await settle()
    const channelInputs = wrapper.findAll('.wd-color-picker__input-field')
    expect(channelInputs).toHaveLength(4)
    expect((channelInputs[0].element as HTMLInputElement).value).toBe('255')

    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(4)
    expect(pending[3].value).toBe('rgba(255, 0, 0, 1)')

    pending[2].reject(new Error('stale'))
    await settle()
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect((wrapper.findAll('.wd-color-picker__input-field')[0].element as HTMLInputElement).value).toBe('255')

    pending[3].resolve(true)
    await settle()
    expect(wrapper.emitted('update:format')?.[0]).toEqual(['rgba'])
    expect(wrapper.emitted('confirm')?.[1]).toEqual(['rgba(255, 0, 0, 1)'])
  })

  it('beforeConfirm await 期间 formats 改变有效格式时同步作废旧 ticket（含回退与 reject），有效格式不变时允许原确认', async () => {
    const pending: Array<{ value: string; resolve: (v: boolean) => void; reject: (e: Error) => void }> = []
    const beforeConfirm = vi.fn(
      (value: string) =>
        new Promise<boolean>((resolve, reject) => {
          pending.push({ value, resolve, reject })
        })
    )

    const wrapper = mount(WdColorPicker, {
      props: {
        popup: true,
        modelValue: '#2f65f6',
        format: 'hex',
        formats: ['hex', 'rgba'],
        presets: ['#ff0000', '#00ff00'],
        beforeConfirm
      },
      slots: { default: '<view class="trigger-btn">Select</view>' }
    })

    // 1. formats 从 ['hex', 'rgba'] -> ['rgba'] 改变有效格式：旧 HEX ticket 作废、保留弹窗与当前草稿、可按新有效格式重新确认
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await settle()
    await wrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(1)
    expect(pending[0].value).toBe('#ff0000')

    await wrapper.setProps({ formats: ['rgba'] })
    await settle()
    expect(wrapper.findAll('.wd-color-picker__input-field')).toHaveLength(4)
    expect((wrapper.findAll('.wd-color-picker__input-field')[0].element as HTMLInputElement).value).toBe('255')

    pending[0].resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')).toBeFalsy()
    expect(wrapper.find('.wd-color-picker__action--confirm').exists()).toBe(true)

    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(2)
    expect(pending[1].value).toBe('rgba(255, 0, 0, 1)')
    pending[1].resolve(true)
    await settle()
    expect(wrapper.emitted('update:format')?.[0]).toEqual(['rgba'])
    expect(wrapper.emitted('confirm')?.[0]).toEqual(['rgba(255, 0, 0, 1)'])

    // 2. formats 经 ['hex', 'rgba'] -> ['rgba'] -> ['hex', 'rgba'] 变化回退：旧 ticket 仍已作废，其 reject 不干扰新确认
    await wrapper.setProps({ modelValue: '#2f65f6', format: 'hex', formats: ['hex', 'rgba'] })
    await settle()
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await settle()
    await wrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(3)
    expect(pending[2].value).toBe('#ff0000')

    await wrapper.setProps({ formats: ['rgba'] })
    await wrapper.setProps({ formats: ['hex', 'rgba'] })
    await settle()

    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(4)
    expect(pending[3].value).toBe('#ff0000')

    pending[2].reject(new Error('stale-formats'))
    await settle()
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect(wrapper.find('.wd-color-picker__action--confirm').exists()).toBe(true)

    pending[3].resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')?.[1]).toEqual(['#ff0000'])

    // 3. formats 从 ['hex', 'rgba'] -> ['hex', 'hsl']（有效格式仍为 hex）：不作废原确认，resolve(true) 正常提交
    await wrapper.setProps({ modelValue: '#2f65f6', format: 'hex', formats: ['hex', 'rgba'] })
    await settle()
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await settle()
    await wrapper.findAll('.wd-color-picker__preset')[1].trigger('click')
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(5)
    expect(pending[4].value).toBe('#00ff00')

    await wrapper.setProps({ formats: ['hex', 'hsl'] })
    await settle()
    pending[4].resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')?.[2]).toEqual(['#00ff00'])
  })
})
