import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { describe, expect, test, vi } from 'vitest'
import WdColorPicker from '@/uni_modules/wot-ui/components/wd-color-picker/wd-color-picker.vue'
import { defaultColorPresets } from '@/uni_modules/wot-ui/components/wd-color-picker/constants'
import {
  colorToHsv,
  formatColor,
  hslToRgb,
  hsvToRgb,
  hueToHex,
  isSameColor,
  isValidColor,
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
})
