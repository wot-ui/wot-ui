import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { describe, expect, test, vi } from 'vitest'
import WdColorPicker from '@/uni_modules/wot-ui/components/wd-color-picker/wd-color-picker.vue'
import { defaultColorPresets } from '@/uni_modules/wot-ui/components/wd-color-picker/constants'
import type { ColorPickerFormat } from '@/uni_modules/wot-ui/components/wd-color-picker/types'
import {
  colorToHsv,
  formatAlpha,
  formatColor,
  getNumericInputValue,
  hslToRgb,
  hsvToRgb,
  hueToHex,
  isSameColor,
  isValidColor,
  normalizeAlphaOutput,
  normalizeHex,
  normalizePresets,
  parseColor,
  resolveActiveFormat,
  resolveFormatOptions,
  rgbToHex,
  rgbToHsl,
  rgbToHsv
} from '@/uni_modules/wot-ui/components/wd-color-picker/color'

function mountColorPicker(options: Record<string, any> = {}) {
  return mount(WdColorPicker, options)
}

describe('ColorPicker 纯颜色转换与校验工具', () => {
  test('支持 hex / hexa / rgb / rgba / hsl / hsla / transparent 解析与格式化', () => {
    expect(parseColor('transparent')).toEqual({ r: 0, g: 0, b: 0, a: 0 })
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 })
    expect(parseColor('#fff8')?.r).toBe(255)
    expect(parseColor('#fff8')?.a).toBeCloseTo(0x88 / 255, 6)
    expect(parseColor('#ffffff80')?.a).toBeCloseTo(0x80 / 255, 6)
    expect(parseColor('#2f65f6')).toEqual({ r: 47, g: 101, b: 246, a: 1 })
    expect(parseColor('bad')).toBeNull()
    expect(parseColor('rgb(10, 20, 30)')).toEqual({ r: 10, g: 20, b: 30, a: 1 })
    expect(parseColor('rgba(10, 20, 30, 0.5)')).toEqual({ r: 10, g: 20, b: 30, a: 0.5 })
    expect(parseColor('rgba(10, 20, 30, 50%)')).toEqual({ r: 10, g: 20, b: 30, a: 0.5 })
    expect(parseColor('hsl(0, 100%, 50%)')).toEqual({ r: 255, g: 0, b: 0, a: 1 })
    expect(parseColor('hsla(120deg, 100%, 50%, 0.5)')).toEqual({ r: 0, g: 255, b: 0, a: 0.5 })

    const hsv = colorToHsv('#ff0000', { h: 0, s: 0, v: 0, a: 1 })
    expect(formatColor(hsv, 'hex', false)).toBe('#ff0000')
    expect(formatColor({ ...hsv, a: 0.5 }, 'hex', true)).toBe('#ff0000')
    expect(formatColor({ ...hsv, a: 0.5 }, 'hexa', true)).toBe('#ff000080')
    expect(formatColor({ ...hsv, a: 0.5 }, 'hexa', false)).toBe('#ff0000')
    expect(formatColor(hsv, 'rgb', false)).toBe('rgb(255, 0, 0)')
    expect(formatColor({ ...hsv, a: 0.5 }, 'rgba', true)).toBe('rgba(255, 0, 0, 0.5)')
    expect(formatColor({ ...hsv, a: 0.5 }, 'rgba', false)).toBe('rgb(255, 0, 0)')
    expect(formatColor(hsv, 'hsl', false)).toBe('hsl(0, 100%, 50%)')
    expect(formatColor({ ...hsv, a: 0.5 }, 'hsla', true)).toBe('hsla(0, 100%, 50%, 0.5)')
    expect(formatColor({ ...hsv, a: 0.5 }, 'hsla', false)).toBe('hsl(0, 100%, 50%)')
  })

  test('非法颜色字符串严格返回 null，不误解析空通道或多余参数', () => {
    const invalidInputs = [
      '',
      '   ',
      '#12',
      '#12345',
      '#gggggg',
      'rgb()',
      'rgb(, , )',
      'rgb(10, , 30)',
      'rgb(10, 20)',
      'rgb(10, 20, 30, 0.5, 99)',
      'rgba(10, 20, 30, abc)',
      'hsl(, 50%, 50%)',
      'hsla(0, 100%, 50%, 1, 2)',
      'not-a-color'
    ]
    for (const input of invalidInputs) {
      expect(parseColor(input)).toBeNull()
      expect(isValidColor(input)).toBe(false)
    }
    expect(normalizeHex('#12345')).toBe('')
  })

  test('RGB / HSV / HSL 往返转换与灰度保色相', () => {
    const rgb = { r: 47, g: 101, b: 246, a: 0.85 }
    const hsv = rgbToHsv(rgb)
    expect(hsvToRgb(hsv)).toEqual(rgb)

    const hsl = rgbToHsl({ r: 0, g: 128, b: 255, a: 1 })
    expect(hslToRgb(hsl).b).toBe(255)
    expect(rgbToHex({ r: 255, g: 0, b: 128, a: 0.5 }, true)).toBe('#ff008080')
    expect(hueToHex(0)).toBe('#ff0000')
    expect(hueToHex(120)).toBe('#00ff00')
    expect(hueToHex(240)).toBe('#0000ff')

    // 黑/白/灰在指定 preserveHue 时保持原色相，避免滑块跳回 0
    expect(rgbToHsv({ r: 0, g: 0, b: 0, a: 1 }, 210).h).toBe(210)
    expect(rgbToHsv({ r: 255, g: 255, b: 255, a: 1 }, 180).h).toBe(180)
  })

  test('格式选项与预设归一化正确过滤透明项和非法色值', () => {
    expect(resolveFormatOptions(['hex', 'hexa', 'rgba', 'rgb'], false)).toEqual(['hex', 'rgb'])
    expect(resolveActiveFormat('rgba', ['hex', 'rgb'])).toBe('rgb')
    expect(isSameColor('#ff0000', 'rgb(255, 0, 0)')).toBe(true)
    expect(isSameColor('rgba(255, 0, 0, 0.5)', '#ff0000', true)).toBe(true)
    expect(isSameColor('rgba(255, 0, 0, 0.5)', '#ff0000', false)).toBe(false)

    const presets = normalizePresets(['#ff0000', 'transparent', 'invalid-color', { label: '蓝', value: '#2f65f6' }], false)
    expect(presets).toEqual([
      { label: '#ff0000', value: '#ff0000' },
      { label: '蓝', value: '#2f65f6' }
    ])
  })

  test('极低透明度 #ff000001 与极暗色 #010000 在内部转换和格式化中保持精确往返', () => {
    const lowAlphaHsv = colorToHsv('#ff000001', { h: 0, s: 0, v: 0, a: 1 })
    expect(formatColor(lowAlphaHsv, 'hexa', true)).toBe('#ff000001')
    expect(isSameColor('#ff000001', '#ff000000')).toBe(false)
    expect(isSameColor('#ff000080', 'rgba(255, 0, 0, 0.5)')).toBe(true)

    const darkHsv = colorToHsv('#010000', { h: 0, s: 0, v: 0, a: 1 })
    const hslStr = formatColor(darkHsv, 'hsl', false)
    expect(hslStr).not.toBe('hsl(0, 100%, 0%)')
    const parsedBack = parseColor(hslStr)
    expect(parsedBack).toEqual({ r: 1, g: 0, b: 0, a: 1 })
  })

  test('normalizeAlphaOutput 覆盖全部 256 alpha 字节与极小边界并保持幂等、字节保真与 isSameColor 对称性', () => {
    // 完整 256 个 8-bit alpha 字节：字节保真、幂等、HEXA/RGBA/HSLA 往返稳定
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

    // 整数/小数/异常与极小 alpha 边界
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

    // RGBA / HSLA 极小值往返稳定与 isSameColor 对称性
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

  test('parseStrictNumber 合法/非法数字边界及短规模异常字符串线性拒绝', () => {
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

describe('WdColorPicker 组件行为', () => {
  test('基本渲染与默认结构', () => {
    const wrapper = mountColorPicker()

    expect(wrapper.classes()).toContain('wd-color-picker')
    expect(wrapper.find('.wd-color-picker__title').exists()).toBe(false)
    expect(wrapper.find('.wd-color-picker__palette').exists()).toBe(true)
    expect(wrapper.find('.wd-color-picker__track--hue').exists()).toBe(true)
    expect(wrapper.find('.wd-color-picker__track--alpha').exists()).toBe(true)
    expect(wrapper.find('.wd-color-picker__preview').exists()).toBe(true)
    expect(wrapper.find('.wd-color-picker__input-field').exists()).toBe(true)
    expect(wrapper.find('.wd-color-picker__copy').exists()).toBe(true)
    expect(wrapper.find('.wd-color-picker__format-switch').exists()).toBe(true)
    expect(wrapper.findAll('.wd-color-picker__preset').length).toBe(defaultColorPresets.length)
  })

  test('传入 title 时展示标题；mode basic 隐藏高级控制项', () => {
    const wrapper = mountColorPicker({
      props: {
        title: '选择主题色',
        mode: 'basic'
      }
    })

    expect(wrapper.find('.wd-color-picker__title').text()).toBe('选择主题色')
    expect(wrapper.find('.wd-color-picker__palette').exists()).toBe(true)
    expect(wrapper.find('.wd-color-picker__preview').exists()).toBe(false)
    expect(wrapper.find('.wd-color-picker__input-field').exists()).toBe(false)
    expect(wrapper.find('.wd-color-picker__copy').exists()).toBe(false)
    expect(wrapper.find('.wd-color-picker__format-switch').exists()).toBe(false)
  })

  test('showAlpha 为 false 时隐藏透明度滑轨、透明色块并降级透明格式', () => {
    const wrapper = mountColorPicker({
      props: {
        modelValue: 'rgba(142, 43, 226, 0.5)',
        format: 'rgba',
        showAlpha: false
      }
    })

    expect(wrapper.find('.wd-color-picker__track--alpha').exists()).toBe(false)
    expect(wrapper.find('.wd-color-picker__preset.is-transparent').exists()).toBe(false)
    expect(wrapper.find('.wd-color-picker__format-switch').text()).toBe('RGB')
    expect(wrapper.findAll('.wd-color-picker__input-label').map((n) => n.text())).toEqual(['R', 'G', 'B'])
  })

  test('受控 modelValue 变更与点击预设色块触发 update:modelValue 和 change', async () => {
    const wrapper = mountColorPicker({
      props: {
        modelValue: '#2f65f6',
        format: 'hex',
        presets: ['#ff0000', '#00ff00']
      }
    })

    await wrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['#ff0000'])
    expect(wrapper.emitted('change')?.[0]).toEqual(['#ff0000'])

    await wrapper.setProps({ modelValue: '#00ff00' })
    expect((wrapper.find('.wd-color-picker__input-field').element as HTMLInputElement).value).toBe('#00ff00')
  })

  test('HEX 输入合法值生效，非法输入失焦后回滚且不触发 change', async () => {
    const wrapper = mountColorPicker({
      props: {
        modelValue: '#2f65f6',
        format: 'hex'
      }
    })

    const input = wrapper.find('.wd-color-picker__input-field')

    // 输入非法值 -> 失焦应回滚
    await input.setValue('not-valid')
    await input.trigger('blur')
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    expect((input.element as HTMLInputElement).value).toBe('#2f65f6')

    // 输入合法值 -> 失焦触发更新
    await input.setValue('#ff0000')
    await input.trigger('blur')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['#ff0000'])
    expect(wrapper.emitted('change')?.[0]).toEqual(['#ff0000'])
  })

  test('RGBA 通道输入合法值更新，空通道失焦回滚', async () => {
    const wrapper = mountColorPicker({
      props: {
        modelValue: 'rgba(255, 128, 0, 0.5)',
        format: 'rgba'
      }
    })

    const inputs = wrapper.findAll('.wd-color-picker__input-field')
    expect(inputs.length).toBe(4)

    // 清空 G 通道 -> 失焦回滚且不发事件
    await inputs[1].setValue('')
    await inputs[1].trigger('blur')
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    expect((inputs[1].element as HTMLInputElement).value).toBe('128')

    // 修改 G 通道为 64 -> 失焦更新
    await inputs[1].setValue('64')
    await inputs[1].trigger('blur')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['rgba(255, 64, 0, 0.5)'])
  })

  test('格式切换菜单支持切换所有格式并触发 update:format', async () => {
    const wrapper = mountColorPicker({
      props: {
        modelValue: '#ff0000',
        format: 'hex',
        formats: ['hex', 'hexa', 'rgba', 'hsl']
      }
    })

    await wrapper.find('.wd-color-picker__format-switch').trigger('click')
    const options = wrapper.findAll('.wd-color-picker__format-option')
    expect(options.length).toBe(4)

    await options[2].trigger('click')
    expect(wrapper.emitted('update:format')?.[0]).toEqual(['rgba'])
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['rgba(255, 0, 0, 1)'])
  })

  test('disabled 阻止所有交互；readonly 阻止修改但允许复制', async () => {
    const originalSetClipboardData = (uni as any).setClipboardData
    const setClipboardData = vi.fn(({ success }) => success?.())
    ;(uni as any).setClipboardData = setClipboardData

    try {
      const disabledWrapper = mountColorPicker({
        props: {
          modelValue: '#2f65f6',
          disabled: true
        }
      })
      expect(disabledWrapper.classes()).toContain('is-disabled')
      await disabledWrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
      await disabledWrapper.find('.wd-color-picker__copy').trigger('click')
      expect(disabledWrapper.emitted('update:modelValue')).toBeFalsy()
      expect(disabledWrapper.emitted('copy')).toBeFalsy()

      const readonlyWrapper = mountColorPicker({
        props: {
          modelValue: '#2f65f6',
          readonly: true
        }
      })
      expect(readonlyWrapper.classes()).toContain('is-readonly')
      await readonlyWrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
      expect(readonlyWrapper.emitted('update:modelValue')).toBeFalsy()

      await readonlyWrapper.find('.wd-color-picker__copy').trigger('click')
      expect(setClipboardData).toHaveBeenCalledWith(expect.objectContaining({ data: '#2f65f6' }))
      expect(readonlyWrapper.emitted('copy')?.[0]).toEqual(['#2f65f6'])
    } finally {
      ;(uni as any).setClipboardData = originalSetClipboardData
    }
  })

  test('色板、色相与透明度滑轨触摸交互更新颜色', async () => {
    const wrapper = mountColorPicker({
      props: {
        modelValue: 'rgba(255, 0, 0, 1)',
        format: 'rgba'
      }
    })

    await nextTick()
    await wrapper.find('.wd-color-picker__palette').trigger('touchstart', {
      touches: [{ clientX: 50, clientY: 50 }]
    })
    await nextTick()
    expect(wrapper.emitted('customChange')).toBeTruthy()

    await wrapper.find('.wd-color-picker__track--hue').trigger('touchstart', {
      touches: [{ clientX: 50, clientY: 5 }]
    })
    await nextTick()
    expect(wrapper.emitted('change')!.length).toBeGreaterThanOrEqual(2)

    await wrapper.find('.wd-color-picker__track--alpha').trigger('touchstart', {
      touches: [{ clientX: 50, clientY: 5 }]
    })
    await nextTick()
    const changes = wrapper.emitted('change') as string[][]
    expect(changes[changes.length - 1][0]).toContain('rgba(')
  })

  async function waitForSelector(wrapper: ReturnType<typeof mountColorPicker>, selector: string, timeoutMs = 1500) {
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      await nextTick()
      if (wrapper.find(selector).exists()) return
      await new Promise((resolve) => setTimeout(resolve, 25))
    }
    await nextTick()
  }

  test('弹窗模式支持打开、草稿编辑、取消回滚与确认提交', async () => {
    const beforeConfirm = vi.fn().mockResolvedValue(true)
    const wrapper = mountColorPicker({
      props: {
        popup: true,
        modelValue: '#2f65f6',
        format: 'hex',
        presets: ['#ff0000', '#00ff00'],
        beforeConfirm
      },
      slots: {
        default: '<view class="my-trigger">Open</view>'
      }
    })

    // 点击触发器打开弹窗
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await waitForSelector(wrapper, '.wd-color-picker__preset')
    expect(wrapper.emitted('open')).toBeTruthy()
    expect(wrapper.emitted('update:visible')?.[0]).toEqual([true])

    // 弹窗内点击预设仅修改草稿，不立即触发 change
    await wrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    expect(wrapper.emitted('change')).toBeFalsy()

    // 点击取消 -> 触发 cancel 并回滚草稿
    await wrapper.find('.wd-color-picker__action--cancel').trigger('click')
    await new Promise((resolve) => setTimeout(resolve, 120))
    await nextTick()
    expect(wrapper.emitted('cancel')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()

    // 重新打开 -> 选择绿色 -> 点击确认 -> 校验 beforeConfirm 后提交
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await waitForSelector(wrapper, '.wd-color-picker__preset')
    await wrapper.findAll('.wd-color-picker__preset')[1].trigger('click')
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    await new Promise((resolve) => setTimeout(resolve, 120))
    await nextTick()

    expect(beforeConfirm).toHaveBeenCalledWith('#00ff00')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['#00ff00'])
    expect(wrapper.emitted('change')?.[0]).toEqual(['#00ff00'])
    expect(wrapper.emitted('confirm')?.[0]).toEqual(['#00ff00'])
  })

  test('presetShape 支持 square 与 circle，showCustom 为 false 时仅展示预设', () => {
    const wrapper = mountColorPicker({
      props: {
        presetShape: 'circle',
        showCustom: false
      }
    })

    expect(wrapper.find('.wd-color-picker__palette').exists()).toBe(false)
    expect(wrapper.find('.wd-color-picker__preset').classes()).toContain('wd-color-picker__preset--circle')
  })

  test('复制回调使用点击时的颜色快照，不受异步期间 modelValue 变更影响', async () => {
    const originalSetClipboardData = (uni as any).setClipboardData
    let triggerSuccess: (() => void) | undefined
    ;(uni as any).setClipboardData = vi.fn(({ success }) => {
      triggerSuccess = success
    })

    try {
      const wrapper = mountColorPicker({
        props: {
          modelValue: '#ff0000',
          format: 'hex'
        }
      })

      await wrapper.find('.wd-color-picker__copy').trigger('click')
      await wrapper.setProps({ modelValue: '#00ff00' })
      triggerSuccess?.()
      await nextTick()

      expect(wrapper.emitted('copy')?.[0]).toEqual(['#ff0000'])
    } finally {
      ;(uni as any).setClipboardData = originalSetClipboardData
    }
  })

  test('超范围通道输入失焦后回正为钳制值', async () => {
    const wrapper = mountColorPicker({
      props: {
        modelValue: 'rgba(255, 0, 0, 1)',
        format: 'rgba'
      }
    })

    const rInput = wrapper.findAll('.wd-color-picker__input-field')[0]
    await rInput.setValue('999')
    await rInput.trigger('blur')
    await nextTick()
    expect((rInput.element as HTMLInputElement).value).toBe('255')
  })

  test('异步 beforeConfirm 期间外部更新 modelValue 或切换 disabled/readonly 不会提交过期草稿', async () => {
    let resolveConfirm!: (ok: boolean) => void
    const beforeConfirm = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          resolveConfirm = resolve
        })
    )

    // 场景 1：异步校验期间父组件外部写入新颜色 B，旧草稿 A 校验通过后不得覆盖回 A
    const wrapper1 = mountColorPicker({
      props: {
        popup: true,
        modelValue: '#2f65f6',
        format: 'hex',
        presets: ['#ff0000', '#00ff00'],
        beforeConfirm
      },
      slots: { default: '<view class="t1">open</view>' }
    })

    await wrapper1.find('.wd-color-picker__trigger').trigger('click')
    await waitForSelector(wrapper1, '.wd-color-picker__preset')
    await wrapper1.findAll('.wd-color-picker__preset')[0].trigger('click')
    await wrapper1.find('.wd-color-picker__action--confirm').trigger('click')
    await wrapper1.setProps({ modelValue: '#00ff00' })
    resolveConfirm(true)
    await new Promise((r) => setTimeout(r, 40))
    await nextTick()
    expect(wrapper1.emitted('confirm')).toBeFalsy()
    expect(wrapper1.emitted('update:modelValue')).toBeFalsy()

    // 场景 2：异步校验期间变为 readonly，校验返回 true 后走取消路径，不触发 confirm/change
    let resolveConfirm2!: (ok: boolean) => void
    const wrapper2 = mountColorPicker({
      props: {
        popup: true,
        modelValue: '#2f65f6',
        format: 'hex',
        presets: ['#ff0000'],
        beforeConfirm: () =>
          new Promise<boolean>((resolve) => {
            resolveConfirm2 = resolve
          })
      },
      slots: { default: '<view class="t2">open</view>' }
    })

    await wrapper2.find('.wd-color-picker__trigger').trigger('click')
    await waitForSelector(wrapper2, '.wd-color-picker__preset')
    await wrapper2.findAll('.wd-color-picker__preset')[0].trigger('click')
    await wrapper2.find('.wd-color-picker__action--confirm').trigger('click')
    await wrapper2.setProps({ readonly: true })
    resolveConfirm2(true)
    await new Promise((r) => setTimeout(r, 40))
    await nextTick()
    expect(wrapper2.emitted('confirm')).toBeFalsy()
    expect(wrapper2.emitted('change')).toBeFalsy()
    expect(wrapper2.emitted('cancel')).toBeTruthy()
  })

  test('touchend 在异步测量完成前触发时会丢弃过期起点提交，且后续滞留 touchmove 不重新激活拖动', async () => {
    const wrapper = mountColorPicker({
      props: {
        modelValue: '#2f65f6',
        format: 'hex'
      }
    })
    await nextTick()

    const palette = wrapper.find('.wd-color-picker__palette')
    const startPromise = palette.trigger('touchstart', { touches: [{ clientX: 10, clientY: 10 }] })
    await palette.trigger('touchend')
    await startPromise
    await palette.trigger('touchmove', { touches: [{ clientX: 120, clientY: 40 }] })
    await nextTick()

    expect(wrapper.emitted('change')).toBeFalsy()
  })

  test('小程序失焦事件携带非法 HEX 值时经 nextTick 强制回滚输入框显示', async () => {
    const wrapper = mountColorPicker({
      props: {
        modelValue: '#2f65f6',
        format: 'hex'
      }
    })
    await nextTick()

    const input = wrapper.find('.wd-color-picker__input-field')
    input.element.dispatchEvent(new CustomEvent('blur', { detail: { value: 'not-a-color' } }))
    await nextTick()
    expect((input.element as HTMLInputElement).value).toBe('not-a-color')
    await nextTick()

    expect((input.element as HTMLInputElement).value).toBe('#2f65f6')
    expect(wrapper.emitted('change')).toBeFalsy()
  })

  test('rgba/hsla 格式化与切换保留 #ff000001 的非零 alpha 精度不归零', async () => {
    const lowAlphaHsv = colorToHsv('#ff000001', { h: 0, s: 0, v: 0, a: 1 })
    const rgbaStr = formatColor(lowAlphaHsv, 'rgba', true)
    const hslaStr = formatColor(lowAlphaHsv, 'hsla', true)

    expect(rgbaStr).not.toBe('rgba(255, 0, 0, 0)')
    expect(hslaStr).not.toBe('hsla(0, 100%, 50%, 0)')
    expect(formatColor(colorToHsv(rgbaStr, { h: 0, s: 0, v: 0, a: 1 }), 'hexa', true)).toBe('#ff000001')
    expect(formatColor(colorToHsv(hslaStr, { h: 0, s: 0, v: 0, a: 1 }), 'hexa', true)).toBe('#ff000001')

    const wrapper = mountColorPicker({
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

  test('beforeConfirm await 期间 showAlpha 变化会使旧确认失效', async () => {
    let resolveConfirm!: (ok: boolean) => void
    const wrapper = mountColorPicker({
      props: {
        popup: true,
        modelValue: 'rgba(47, 101, 246, 0.5)',
        format: 'rgba',
        showAlpha: true,
        presets: ['rgba(255, 0, 0, 0.5)'],
        beforeConfirm: () =>
          new Promise<boolean>((resolve) => {
            resolveConfirm = resolve
          })
      },
      slots: { default: '<view class="t-alpha">open</view>' }
    })

    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await waitForSelector(wrapper, '.wd-color-picker__preset')
    await wrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')

    await wrapper.setProps({ showAlpha: false })
    resolveConfirm(true)
    await new Promise((r) => setTimeout(r, 40))
    await nextTick()

    expect(wrapper.emitted('confirm')).toBeFalsy()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    expect(wrapper.emitted('change')).toBeFalsy()
  })

  test('beforeConfirm await 期间 disabled/readonly 经 true 再恢复 false 仍禁止提交旧确认', async () => {
    for (const propName of ['disabled', 'readonly'] as const) {
      let resolveConfirm!: (ok: boolean) => void
      const wrapper = mountColorPicker({
        props: {
          popup: true,
          modelValue: '#2f65f6',
          format: 'hex',
          presets: ['#ff0000'],
          beforeConfirm: () =>
            new Promise<boolean>((resolve) => {
              resolveConfirm = resolve
            })
        },
        slots: { default: '<view class="t-toggle">open</view>' }
      })

      await wrapper.find('.wd-color-picker__trigger').trigger('click')
      await waitForSelector(wrapper, '.wd-color-picker__preset')
      await wrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
      await wrapper.find('.wd-color-picker__action--confirm').trigger('click')

      await wrapper.setProps({ [propName]: true })
      await wrapper.setProps({ [propName]: false })
      resolveConfirm(true)
      await new Promise((r) => setTimeout(r, 40))
      await nextTick()

      expect(wrapper.emitted('confirm')).toBeFalsy()
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
      expect(wrapper.emitted('change')).toBeFalsy()
    }
  })

  test('HSL 输入框聚焦失焦未编辑不会把 #010000 变黑，单通道编辑保留其余通道精度', async () => {
    const wrapper = mountColorPicker({
      props: {
        modelValue: '#010000',
        format: 'hsl',
        showAlpha: false
      }
    })
    await nextTick()

    const inputs = wrapper.findAll('.wd-color-picker__input-field')
    expect(inputs.length).toBe(3)

    // 仅失焦未编辑，不得将 #010000 改写成黑色
    await inputs[2].trigger('blur')
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    expect(wrapper.emitted('change')).toBeFalsy()

    // 仅编辑 H=120，保留原 L=0.2% 精度，应得到极暗绿 { r: 0, g: 1, b: 0 } 而非纯黑
    await inputs[0].setValue('120')
    await inputs[0].trigger('blur')
    await nextTick()
    const emitted = wrapper.emitted('update:modelValue')?.[0]?.[0] as string
    expect(emitted).toBeTruthy()
    expect(parseColor(emitted)).toEqual({ r: 0, g: 1, b: 0, a: 1 })
  })

  test('不透明格式 hex/rgb/hsl 自身 v-model 回写不重置内部 alpha，真正外部更新仍同步', async () => {
    const { defineComponent, h, ref } = await import('vue')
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
      await nextTick()

      // 先将内部 alpha 调整到 ~0.5
      await wrapper.find('.wd-color-picker__track--alpha').trigger('touchstart', {
        touches: [{ clientX: 50, clientY: 5 }]
      })
      await nextTick()
      const alphaThumbBefore = wrapper.findAll('.wd-color-picker__track-thumb')[1].attributes('style') || ''
      expect(alphaThumbBefore).not.toContain('left: 100%')

      // 再拖动色相，触发不透明格式的 update:modelValue 并由父组件同步 v-model 回写
      await wrapper.find('.wd-color-picker__track--hue').trigger('touchstart', {
        touches: [{ clientX: 50, clientY: 5 }]
      })
      await nextTick()
      await nextTick()
      const picker = wrapper.findComponent(WdColorPicker)
      const emittedList = picker.emitted('update:modelValue') as string[][]
      expect(emittedList?.length).toBeGreaterThanOrEqual(1)
      expect(model.value).toBe(emittedList[emittedList.length - 1][0])
      const alphaThumbAfterEcho = wrapper.findAll('.wd-color-picker__track-thumb')[1].attributes('style') || ''
      expect(alphaThumbAfterEcho).toContain('left: 50%')
      expect(alphaThumbAfterEcho).toContain('0.5)')

      // 真正的外部 modelValue 变更仍需正常同步（不透明色将 alpha 同步为 100%）
      model.value = '#00ff00'
      await nextTick()
      const alphaThumbAfterExternal = wrapper.findAll('.wd-color-picker__track-thumb')[1].attributes('style') || ''
      expect(alphaThumbAfterExternal).toContain('left: 100%')
    }
  })

  test('弹窗模式格式切换仅作草稿，确认成功才发 update:format，取消/close 均回滚；内联模式仍即时通知', async () => {
    const beforeConfirm = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    const wrapper = mountColorPicker({
      props: {
        popup: true,
        modelValue: '#2f65f6',
        format: 'hex',
        formats: ['hex', 'rgba'],
        beforeConfirm
      },
      slots: { default: '<template #default="{ value }"><view class="t-fmt">{{ value }}</view></template>' }
    })

    // 打开弹窗 -> 切换格式为 rgba，不应立即发 update:format，且触发器 committedValue 保持原格式
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await waitForSelector(wrapper, '.wd-color-picker__format-switch')
    await wrapper.find('.wd-color-picker__format-switch').trigger('click')
    await wrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')
    expect(wrapper.find('.wd-color-picker__format-switch').text()).toBe('RGBA')
    expect(wrapper.find('.t-fmt').text()).toBe('#2f65f6')
    expect(wrapper.emitted('update:format')).toBeFalsy()

    // 取消 -> 回滚格式草稿
    await wrapper.find('.wd-color-picker__action--cancel').trigger('click')
    await new Promise((r) => setTimeout(r, 80))
    await nextTick()
    expect(wrapper.emitted('update:format')).toBeFalsy()

    // 重开弹窗 -> 格式应恢复为 hex；再次切为 rgba 后通过遮罩 close 事件回滚
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await waitForSelector(wrapper, '.wd-color-picker__format-switch')
    expect(wrapper.find('.wd-color-picker__format-switch').text()).toBe('HEX')
    await wrapper.find('.wd-color-picker__format-switch').trigger('click')
    await wrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')
    await wrapper.findComponent({ name: 'wd-popup' }).vm.$emit('close')
    await wrapper.findComponent({ name: 'wd-popup' }).vm.$emit('update:modelValue', false)
    await new Promise((r) => setTimeout(r, 80))
    await nextTick()
    expect(wrapper.emitted('update:format')).toBeFalsy()

    // 重开弹窗 -> 格式应恢复为 hex；再次切为 rgba 后调用 close() 回滚
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await waitForSelector(wrapper, '.wd-color-picker__format-switch')
    expect(wrapper.find('.wd-color-picker__format-switch').text()).toBe('HEX')
    await wrapper.find('.wd-color-picker__format-switch').trigger('click')
    await wrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')
    ;(wrapper.vm as any).close()
    await new Promise((r) => setTimeout(r, 80))
    await nextTick()
    expect(wrapper.emitted('update:format')).toBeFalsy()

    // 再次打开 -> 切为 rgba -> 首次 beforeConfirm 返回 false 不发 update:format -> 第二次确认成功才发 update:format('rgba')
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await waitForSelector(wrapper, '.wd-color-picker__format-switch')
    expect(wrapper.find('.wd-color-picker__format-switch').text()).toBe('HEX')
    await wrapper.find('.wd-color-picker__format-switch').trigger('click')
    await wrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')

    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    await new Promise((r) => setTimeout(r, 80))
    await nextTick()
    expect(wrapper.emitted('update:format')).toBeFalsy()

    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    await new Promise((r) => setTimeout(r, 80))
    await nextTick()
    expect(wrapper.emitted('update:format')?.[0]).toEqual(['rgba'])
    expect(wrapper.emitted('confirm')?.[0]).toEqual(['rgba(47, 101, 246, 1)'])
  })

  test('极小非零 alpha（0.0000001）采用非指数十进制序列化，A 输入不畸变且解析往返保真', async () => {
    const tinyHsv = { h: 0, s: 100, v: 100, a: 0.0000001 }
    const rgbaText = formatColor(tinyHsv, 'rgba', true)
    const hslaText = formatColor(tinyHsv, 'hsla', true)
    expect(rgbaText).toBe('rgba(255, 0, 0, 0.0000001)')
    expect(hslaText).toBe('hsla(0, 100%, 50%, 0.0000001)')
    expect(rgbaText).not.toContain('e')
    expect(parseColor(rgbaText)?.a).toBe(0.0000001)
    expect(parseColor(hslaText)?.a).toBe(0.0000001)
    // 不放宽科学计数法或非法字符解析
    expect(parseColor('rgba(255, 0, 0, 1e-7)')).toBeNull()
    expect(parseColor('rgba(255, 0, 0, 0.5abc)')).toBeNull()
    expect(formatAlpha(0.0000001)).toBe('0.0000001')
    expect(getNumericInputValue('a', formatAlpha(0.0000001))).toBe('0.0000001')
    expect(isSameColor('rgba(255, 0, 0, 0.0000001)', 'rgba(255, 0, 0, 0)')).toBe(false)

    const wrapper = mountColorPicker({
      props: {
        modelValue: 'rgba(255, 0, 0, 0.0000001)',
        format: 'rgba',
        showAlpha: true
      }
    })
    await nextTick()

    const inputs = wrapper.findAll('.wd-color-picker__input-field')
    expect((inputs[3].element as HTMLInputElement).value).toBe('0.0000001')

    // 未修改 A 失焦/confirm（即便携带 detail.value）不触发变更也不畸变为 1 或 0
    await inputs[3].trigger('blur')
    await inputs[3].trigger('confirm', { detail: { value: '0.0000001' } })
    await nextTick()
    expect(wrapper.emitted('change')).toBeFalsy()
    expect((inputs[3].element as HTMLInputElement).value).toBe('0.0000001')

    // 仅编辑 R 通道保留极小非零 alpha
    await inputs[0].setValue('128')
    await inputs[0].trigger('blur')
    await nextTick()
    expect(wrapper.emitted('change')?.[0]).toEqual(['rgba(128, 0, 0, 0.0000001)'])

    // 编辑 A 通道为另一极小非零小数保持精确往返
    await inputs[3].setValue('0.0000002')
    await inputs[3].trigger('blur')
    await nextTick()
    expect(wrapper.emitted('change')?.[1]).toEqual(['rgba(128, 0, 0, 0.0000002)'])
  })

  test('pendingSelfModelValue 仅在当前回写周期有效：父拒绝/迟到更新不吞后续外部不透明值，连续 emit 仍保内部 alpha', async () => {
    // 1. 父拒绝更新 -> 内部保持 alpha=0.5 且触发色相变化发出不透明 HEX，后续独立同值外部更新必须同步为不透明 alpha=1
    const rejectedWrapper = mountColorPicker({
      props: {
        modelValue: '#2f65f6',
        format: 'hex',
        formats: ['hex', 'rgba'],
        showAlpha: true
      }
    })
    await nextTick()
    const alphaTrack = rejectedWrapper.find('.wd-color-picker__track--alpha')
    await alphaTrack.trigger('touchstart', { touches: [{ clientX: 50, clientY: 5 }] })
    await alphaTrack.trigger('touchend')
    await nextTick()
    const hueTrack = rejectedWrapper.find('.wd-color-picker__track--hue')
    await hueTrack.trigger('touchstart', { touches: [{ clientX: 30, clientY: 5 }] })
    await hueTrack.trigger('touchend')
    await nextTick()
    const rejectedEmitted = (rejectedWrapper.emitted('update:modelValue') as string[][] | undefined)?.[0]?.[0]
    expect(rejectedEmitted).toMatch(/^#[0-9a-f]{6}$/)
    expect(rejectedEmitted).not.toBe('#2f65f6')
    await nextTick()

    // 后续父组件独立下发同一不透明 HEX，不应被过期 pendingSelfModelValue 吞掉，alpha 必须同步为 1
    await rejectedWrapper.setProps({ modelValue: rejectedEmitted })
    await nextTick()
    await rejectedWrapper.find('.wd-color-picker__format-switch').trigger('click')
    await rejectedWrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')
    await nextTick()
    const rejectedChanges = rejectedWrapper.emitted('change') as string[][]
    expect(rejectedChanges[rejectedChanges.length - 1][0]).toMatch(/^rgba\(\d+, \d+, \d+, 1\)$/)

    // 2. 真实父组件同步 v-model 回写 + 连续 emit：最终回写仍保留内部 alpha=0.5
    const { defineComponent, h, ref } = await import('vue')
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
    await nextTick()
    const syncedAlpha = syncedHost.find('.wd-color-picker__track--alpha')
    await syncedAlpha.trigger('touchstart', { touches: [{ clientX: 50, clientY: 5 }] })
    await syncedAlpha.trigger('touchend')
    await nextTick()
    const syncedHue = syncedHost.find('.wd-color-picker__track--hue')
    // 同 tick 连续触发两次不同色相 emit（连续 touchstart + touchmove）
    await syncedHue.trigger('touchstart', { touches: [{ clientX: 25, clientY: 5 }] })
    await syncedHue.trigger('touchmove', { touches: [{ clientX: 70, clientY: 5 }] })
    await syncedHue.trigger('touchend')
    await nextTick()
    await nextTick()
    await syncedHost.find('.wd-color-picker__format-switch').trigger('click')
    await syncedHost.findAll('.wd-color-picker__format-option')[1].trigger('click')
    await nextTick()
    const syncedPicker = syncedHost.findComponent(WdColorPicker)
    const syncedChanges = syncedPicker.emitted('change') as string[][]
    expect(syncedChanges[syncedChanges.length - 1][0]).toMatch(/^rgba\(\d+, \d+, \d+, 0\.5\)$/)

    // 3. 迟到异步更新（超出当次同步回写周期）视为外部不透明色同步 alpha=1
    const lateWrapper = mountColorPicker({
      props: {
        modelValue: '#2f65f6',
        format: 'hex',
        formats: ['hex', 'rgba'],
        showAlpha: true
      }
    })
    await nextTick()
    const lateAlpha = lateWrapper.find('.wd-color-picker__track--alpha')
    await lateAlpha.trigger('touchstart', { touches: [{ clientX: 50, clientY: 5 }] })
    await lateAlpha.trigger('touchend')
    await nextTick()
    const lateHue = lateWrapper.find('.wd-color-picker__track--hue')
    await lateHue.trigger('touchstart', { touches: [{ clientX: 30, clientY: 5 }] })
    await lateHue.trigger('touchend')
    const lateEmitted = (lateWrapper.emitted('update:modelValue') as string[][] | undefined)?.[0]?.[0]
    expect(lateEmitted).toMatch(/^#[0-9a-f]{6}$/)
    await new Promise((r) => setTimeout(r, 20))
    await lateWrapper.setProps({ modelValue: lateEmitted })
    await nextTick()
    await lateWrapper.find('.wd-color-picker__format-switch').trigger('click')
    await lateWrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')
    await nextTick()
    const lateChanges = lateWrapper.emitted('change') as string[][]
    expect(lateChanges[lateChanges.length - 1][0]).toMatch(/^rgba\(\d+, \d+, \d+, 1\)$/)
  })

  test('beforeConfirm 等待期间修改颜色或格式草稿会作废旧 ticket，保持弹窗打开且旧 resolve/reject 不干扰新确认', async () => {
    const pending: Array<{ value: string; resolve: (v: boolean) => void; reject: (e: Error) => void }> = []
    const beforeConfirm = vi.fn(
      (value: string) =>
        new Promise<boolean>((resolve, reject) => {
          pending.push({ value, resolve, reject })
        })
    )

    const wrapper = mountColorPicker({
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

    // 场景 A：等待中修改颜色草稿 -> 作废旧 ticket、保留弹窗打开、子面板输入框与新草稿一致、可重新确认
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await waitForSelector(wrapper, '.wd-color-picker__preset')
    await wrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(1)
    expect(pending[0].value).toBe('#ff0000')

    await wrapper.findAll('.wd-color-picker__preset')[1].trigger('click')
    await nextTick()
    expect((wrapper.find('.wd-color-picker__input-field').element as HTMLInputElement).value).toBe('#00ff00')

    // 旧 ticket resolve(true) 不提交旧快照也不关弹窗
    pending[0].resolve(true)
    await Promise.resolve()
    await nextTick()
    await nextTick()
    expect(wrapper.emitted('confirm')).toBeFalsy()
    expect(wrapper.find('.wd-color-picker__action--confirm').exists()).toBe(true)

    // 用新草稿重新确认
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(2)
    expect(pending[1].value).toBe('#00ff00')
    pending[1].resolve(true)
    await Promise.resolve()
    await nextTick()
    await nextTick()
    expect(wrapper.emitted('confirm')?.[0]).toEqual(['#00ff00'])

    // 场景 B：等待中切换格式草稿 -> 作废旧 ticket，随后发起新确认，旧 ticket reject 不影响新 ticket
    await wrapper.setProps({ modelValue: '#00ff00' })
    await new Promise((r) => setTimeout(r, 80))
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await waitForSelector(wrapper, '.wd-color-picker__preset')
    await wrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(3)
    expect(pending[2].value).toBe('#ff0000')

    await wrapper.find('.wd-color-picker__format-switch').trigger('click')
    await wrapper.findAll('.wd-color-picker__format-option')[1].trigger('click')
    await nextTick()
    const channelInputs = wrapper.findAll('.wd-color-picker__input-field')
    expect(channelInputs).toHaveLength(4)
    expect((channelInputs[0].element as HTMLInputElement).value).toBe('255')

    // 立即发起新确认（ticket 4）
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(4)
    expect(pending[3].value).toBe('rgba(255, 0, 0, 1)')

    // 旧 ticket 3 reject 不应打断 ticket 4 或重置子面板输入
    pending[2].reject(new Error('stale'))
    await Promise.resolve()
    await nextTick()
    await nextTick()
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect((wrapper.findAll('.wd-color-picker__input-field')[0].element as HTMLInputElement).value).toBe('255')

    // 新 ticket 4 resolve(true) 正常提交新格式与新值
    pending[3].resolve(true)
    await Promise.resolve()
    await nextTick()
    await nextTick()
    expect(wrapper.emitted('update:format')?.[0]).toEqual(['rgba'])
    expect(wrapper.emitted('confirm')?.[1]).toEqual(['rgba(255, 0, 0, 1)'])
  })

  test('beforeConfirm await 期间 formats 改变有效格式时同步作废旧 ticket（含回退与 reject），有效格式不变时允许原确认', async () => {
    const pending: Array<{ value: string; resolve: (v: boolean) => void; reject: (e: Error) => void }> = []
    const beforeConfirm = vi.fn(
      (value: string) =>
        new Promise<boolean>((resolve, reject) => {
          pending.push({ value, resolve, reject })
        })
    )

    const wrapper = mountColorPicker({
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
    await waitForSelector(wrapper, '.wd-color-picker__preset')
    await wrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(1)
    expect(pending[0].value).toBe('#ff0000')

    await wrapper.setProps({ formats: ['rgba'] })
    await nextTick()
    expect(wrapper.findAll('.wd-color-picker__input-field')).toHaveLength(4)
    expect((wrapper.findAll('.wd-color-picker__input-field')[0].element as HTMLInputElement).value).toBe('255')

    pending[0].resolve(true)
    await Promise.resolve()
    await nextTick()
    await nextTick()
    expect(wrapper.emitted('confirm')).toBeFalsy()
    expect(wrapper.find('.wd-color-picker__action--confirm').exists()).toBe(true)

    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(2)
    expect(pending[1].value).toBe('rgba(255, 0, 0, 1)')
    pending[1].resolve(true)
    await Promise.resolve()
    await nextTick()
    await nextTick()
    expect(wrapper.emitted('update:format')?.[0]).toEqual(['rgba'])
    expect(wrapper.emitted('confirm')?.[0]).toEqual(['rgba(255, 0, 0, 1)'])

    // 2. formats 经 ['hex', 'rgba'] -> ['rgba'] -> ['hex', 'rgba'] 变化回退：旧 ticket 仍已作废，其 reject 不干扰新确认
    await wrapper.setProps({ modelValue: '#2f65f6', format: 'hex', formats: ['hex', 'rgba'] })
    await new Promise((r) => setTimeout(r, 80))
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await waitForSelector(wrapper, '.wd-color-picker__preset')
    await wrapper.findAll('.wd-color-picker__preset')[0].trigger('click')
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(3)
    expect(pending[2].value).toBe('#ff0000')

    await wrapper.setProps({ formats: ['rgba'] })
    await wrapper.setProps({ formats: ['hex', 'rgba'] })
    await nextTick()

    // 旧 ticket 作废后可立即发起新确认（ticket 4）
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(4)
    expect(pending[3].value).toBe('#ff0000')

    // 旧 ticket 3 reject 不应干扰新 ticket 4
    pending[2].reject(new Error('stale-formats'))
    await Promise.resolve()
    await nextTick()
    await nextTick()
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect(wrapper.find('.wd-color-picker__action--confirm').exists()).toBe(true)

    pending[3].resolve(true)
    await Promise.resolve()
    await nextTick()
    await nextTick()
    expect(wrapper.emitted('confirm')?.[1]).toEqual(['#ff0000'])

    // 3. formats 从 ['hex', 'rgba'] -> ['hex', 'hsl']（有效格式仍为 hex）：不作废原确认，resolve(true) 正常提交
    await wrapper.setProps({ modelValue: '#2f65f6', format: 'hex', formats: ['hex', 'rgba'] })
    await new Promise((r) => setTimeout(r, 80))
    await wrapper.find('.wd-color-picker__trigger').trigger('click')
    await waitForSelector(wrapper, '.wd-color-picker__preset')
    await wrapper.findAll('.wd-color-picker__preset')[1].trigger('click')
    await wrapper.find('.wd-color-picker__action--confirm').trigger('click')
    expect(pending).toHaveLength(5)
    expect(pending[4].value).toBe('#00ff00')

    await wrapper.setProps({ formats: ['hex', 'hsl'] })
    await nextTick()
    pending[4].resolve(true)
    await Promise.resolve()
    await nextTick()
    await nextTick()
    expect(wrapper.emitted('confirm')?.[2]).toEqual(['#00ff00'])
  })
})
