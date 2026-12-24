import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import path from 'node:path'
import { compile } from 'sass'
import { provideGlobalConfig } from '../uni_modules/wot-ui-x/composables/use-global-config'
import * as themeStyle from '../uni_modules/wot-ui-x/styles/theme-style'
import { isThemeStyleEnabled } from '../uni_modules/wot-ui-x/styles/theme-style'
import { searchTheme } from '../uni_modules/wot-ui-x/components/wd-search/theme.generated'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdSearch from '../uni_modules/wot-ui-x/components/wd-search/wd-search.vue'

const marginRole = searchTheme['block-margin-right']
const cssMargin = isThemeStyleEnabled(marginRole.token, marginRole.consumer, marginRole.property, marginRole.selector)
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

/** jsdom 的 InputEvent detail 只读，带 detail 的原生事件用 CustomEvent 派发。 */
async function fire(wrapper: VueWrapper<any>, selector: string, type: string, detail?: unknown) {
  wrapper.get(selector).element.dispatchEvent(new CustomEvent(type, { detail }))
  await nextTick()
}

function inputOf(wrapper: VueWrapper<any>) {
  return wrapper.get('input')
}

describe('Search 基础渲染、受控值与事件契约（jsdom 契约测试，不证明原生渲染）', () => {
  it('默认渲染 plain、居中 cover 与“搜索/取消”文案，input 尚未挂载', () => {
    const wrapper = mount(WdSearch)
    expect(wrapper.classes()).toContain('wd-search')
    expect(wrapper.classes()).toContain('is-plain')
    expect(wrapper.classes()).not.toContain('is-light')
    expect(wrapper.get<HTMLElement>('.wd-search__cover').element.style.display).toBe('flex')
    expect(wrapper.get<HTMLElement>('.wd-search__placeholder-txt').text()).toBe('搜索')
    expect(wrapper.get('.wd-search__cancel').text()).toBe('取消')
    expect(wrapper.find('input').exists()).toBe(false)
    expect(wrapper.findAll('.wd-search__clear')).toHaveLength(0)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('placeholder / cancelTxt 保持 truthy 回退：显式空串仍显示默认文案', () => {
    const empty = mount(WdSearch, { props: { placeholder: '', cancelTxt: '' } })
    expect(empty.get('.wd-search__placeholder-txt').text()).toBe('搜索')
    expect(empty.get('.wd-search__cancel').text()).toBe('取消')
    const custom = mount(WdSearch, { props: { placeholder: '请输入订单号', cancelTxt: '查找' } })
    expect(custom.get('.wd-search__placeholder-txt').text()).toBe('请输入订单号')
    expect(custom.get('.wd-search__cancel').text()).toBe('查找')
  })

  it('输入事件先 update:modelValue(detail.value) 再 change({ value })，本地草稿不依赖父级回写', async () => {
    const order: string[] = []
    const wrapper = mount(WdSearch, {
      props: {
        modelValue: '',
        'onUpdate:modelValue': (value: string) => order.push(`update:${value}`),
        onChange: (event: { value: string }) => order.push(`change:${event.value}`)
      }
    })
    await wrapper.setProps({ modelValue: '已有值' })
    expect(wrapper.get<HTMLElement>('.wd-search__cover').element.style.display).toBe('none')
    await fire(wrapper, 'input', 'input', { value: 'wot' })
    expect(order).toEqual(['update:wot', 'change:wot'])
    expect(inputOf(wrapper).element.value).toBe('wot')
    expect(wrapper.get<HTMLElement>('.wd-search__cover').element.style.display).toBe('none')
  })

  it('父级不回写时保留本地输入草稿，外部 model 更新才覆盖', async () => {
    const wrapper = mount(WdSearch, { props: { modelValue: '' } })
    await wrapper.setProps({ modelValue: '外部' })
    expect(wrapper.find('input').exists()).toBe(true)
    expect(inputOf(wrapper).element.value).toBe('外部')
    await fire(wrapper, 'input', 'input', { value: '本地草稿' })
    expect(inputOf(wrapper).element.value).toBe('本地草稿')
    await wrapper.setProps({ modelValue: '再次外部' })
    expect(inputOf(wrapper).element.value).toBe('再次外部')
  })

  it('confirm 的 search 载荷取原生 detail.value，而不是本地草稿', async () => {
    const wrapper = mount(WdSearch, { props: { modelValue: '本地' } })
    await fire(wrapper, 'input', 'confirm', { value: '确认值' })
    expect(wrapper.emitted('search')).toEqual([[{ value: '确认值' }]])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('focus 载荷取当前内部值，并隐藏居中 cover', async () => {
    const wrapper = mount(WdSearch, { props: { modelValue: 'abc' } })
    await fire(wrapper, 'input', 'focus', { value: 'abc' })
    expect(wrapper.emitted('focus')).toEqual([[{ value: 'abc' }]])
    expect(wrapper.get<HTMLElement>('.wd-search__cover').element.style.display).toBe('none')
  })

  it('取消只发 cancel({ value })：不清空、不发 clear/update、不主动 blur', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSearch, { props: { modelValue: 'abc' } })
    await wrapper.get('.wd-search__cancel').trigger('click')
    expect(wrapper.emitted('cancel')).toEqual([[{ value: 'abc' }]])
    expect(wrapper.emitted('clear')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(inputOf(wrapper).element.value).toBe('abc')
    await vi.advanceTimersByTimeAsync(300)
    expect(wrapper.emitted('blur')).toBeUndefined()
  })

  it('清空按钮只在有值且非禁用时出现；清空顺序为 change → update:modelValue → clear', async () => {
    vi.useFakeTimers()
    const order: string[] = []
    const wrapper = mount(WdSearch, {
      props: {
        modelValue: 'abc',
        onChange: (event: { value: string }) => order.push(`change:${event.value}`),
        'onUpdate:modelValue': (value: string) => order.push(`update:${value}`),
        onClear: () => order.push('clear')
      }
    })
    expect(wrapper.find('.wd-search__clear').exists()).toBe(true)
    await wrapper.get('.wd-search__clear').trigger('click')
    expect(order).toEqual([])
    await vi.advanceTimersByTimeAsync(32)
    expect(order).toEqual([])
    await vi.advanceTimersByTimeAsync(1)
    expect(order).toEqual(['change:', 'update:', 'clear'])
    expect(wrapper.emitted('change')).toEqual([[{ value: '' }]])
    expect(wrapper.emitted('update:modelValue')).toEqual([['']])
    expect(wrapper.emitted('clear')).toHaveLength(1)
  })

  it('focusWhenClear=false 清空后恢复居中 cover，不保留输入框、不主动聚焦', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSearch, { props: { modelValue: 'abc' } })
    await wrapper.get('.wd-search__clear').trigger('click')
    await vi.advanceTimersByTimeAsync(33)
    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect(wrapper.find('input').exists()).toBe(false)
    expect(wrapper.get<HTMLElement>('.wd-search__cover').element.style.display).toBe('flex')
    expect(wrapper.emitted('focus')).toBeUndefined()
  })

  it('禁用态已有值时不显示清空入口，点击搜索块只发无载荷 click，不发输入/清空', async () => {
    const wrapper = mount(WdSearch, { props: { modelValue: 'abc', disabled: true } })
    expect(wrapper.find('.wd-search__clear').exists()).toBe(false)
    expect(inputOf(wrapper).attributes('disabled')).toBeDefined()
    await wrapper.get('.wd-search__block').trigger('click')
    expect(wrapper.emitted('click')).toEqual([[]])
    await fire(wrapper, 'input', 'input', { value: '仍然输入' })
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('clear')).toBeUndefined()
  })

  it('普通状态点击不发 click，避免新增旧版没有的事件', async () => {
    const wrapper = mount(WdSearch, { props: { modelValue: 'abc' } })
    await wrapper.get('.wd-search__block').trigger('click')
    expect(wrapper.emitted('click')).toBeUndefined()
  })

  it('取消按钮默认由 suffix 插槽替换；hideCancel 同时隐藏 suffix，但保留 input-suffix', () => {
    const slotted = mount(WdSearch, {
      props: { hideCancel: false },
      slots: {
        prefix: '<view class="slot-prefix">前</view>',
        'input-suffix': '<view class="slot-input-suffix">输入后缀</view>',
        suffix: '<view class="slot-suffix">右侧</view>'
      }
    })
    expect(slotted.find('.slot-prefix').exists()).toBe(true)
    expect(slotted.find('.slot-input-suffix').exists()).toBe(true)
    expect(slotted.find('.slot-suffix').exists()).toBe(true)
    expect(slotted.find('.wd-search__cancel').exists()).toBe(false)

    const hidden = mount(WdSearch, {
      props: { hideCancel: true },
      slots: {
        'input-suffix': '<view class="slot-input-suffix">输入后缀</view>',
        suffix: '<view class="slot-suffix">右侧</view>'
      }
    })
    expect(hidden.classes()).toContain('is-without-cancel')
    expect(hidden.find('.slot-suffix').exists()).toBe(false)
    expect(hidden.find('.slot-input-suffix').exists()).toBe(true)
  })

  it.each(['filled', 'light', 'plain'] as const)('hideCancel 在 %s 模式清零间距，恢复时继续消费主题', async (variant) => {
    const style = document.createElement('style')
    style.textContent = compile(path.resolve(process.cwd(), 'uni_modules/wot-ui-x/components/wd-search/index.scss'), {
      logger: { warn() {}, debug() {} }
    }).css
    document.head.appendChild(style)
    const hidden = ref(false)
    const Host = defineComponent({
      setup() {
        provideGlobalConfig(() => ({}))
        return () => h(WdSearch, { variant, hideCancel: hidden.value })
      }
    })
    const host = mount(Host, { attachTo: document.body })
    const wrapper = host.getComponent(WdSearch)
    const block = () => wrapper.get<HTMLElement>('.wd-search__block')
    const role = searchTheme['block-margin-right']
    const cssEnabled = isThemeStyleEnabled(role.token, role.consumer, role.property, role.selector)
    try {
      if (cssEnabled) {
        expect(block().classes()).toContain('wd-search__block--margin-right')
        expect(block().element.style.marginRight).toBe('')
      } else {
        expect(block().element.style.marginRight).toBe('6px')
      }
      hidden.value = true
      await nextTick()
      expect(wrapper.find('.wd-search__cancel').exists()).toBe(false)
      expect(block().classes()).toContain('wd-search__block--without-cancel')
      expect(block().classes()).not.toContain('wd-search__block--margin-right')
      expect(block().element.style.marginRight).toBe('')
      expect(getComputedStyle(block().element).marginRight).toBe('0px')
      hidden.value = false
      await nextTick()
      expect(wrapper.find('.wd-search__cancel').exists()).toBe(true)
      expect(block().classes()).not.toContain('wd-search__block--without-cancel')
      if (cssEnabled) expect(block().classes()).toContain('wd-search__block--margin-right')
      else expect(block().element.style.marginRight).toBe('6px')
    } finally {
      host.unmount()
      style.remove()
    }
  })

  it.each(['themeVars', 'themeConfig'] as const)('hideCancel 保留 %s 的显式间距覆盖并响应移除', async (source) => {
    const configured = ref(true)
    const hidden = ref(true)
    const Host = defineComponent({
      setup() {
        provideGlobalConfig(() => {
          const overrides = configured.value ? { searchBlockMarginRight: '13px' } : {}
          return source === 'themeVars' ? { themeVars: overrides } : { themeConfig: { light: overrides, dark: overrides } }
        })
        return () => h(WdSearch, { hideCancel: hidden.value })
      }
    })
    const host = mount(Host)
    const block = host.get('.wd-search__block')
    expect(block.classes()).toContain('wd-search__block--margin-right')
    expect(block.classes()).not.toContain('wd-search__block--without-cancel')
    configured.value = false
    await nextTick()
    expect(block.classes()).toContain('wd-search__block--without-cancel')
    hidden.value = false
    await nextTick()
    expect(block.classes()).not.toContain('wd-search__block--without-cancel')
    expect(block.classes()).toContain('wd-search__block--margin-right')
  })

  it.each(['provider', 'component'] as const)('hideCancel 保留 %s customStyle 的 CSS 变量覆盖并响应移除', async (source) => {
    const customStyle = ref('--wot-search-block-margin-right:13px;')
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            WdConfigProvider,
            { customStyle: source === 'provider' ? customStyle.value : '' },
            { default: () => h(WdSearch, { hideCancel: true, customStyle: source === 'component' ? customStyle.value : '' }) }
          )
      }
    })
    const host = mount(Host)
    const block = host.get('.wd-search__block')
    const styledRoot = source === 'provider' ? host.getComponent(WdConfigProvider) : host.getComponent(WdSearch)
    expect((styledRoot.element as HTMLElement).style.getPropertyValue('--wot-search-block-margin-right')).toBe('13px')
    expect((block.element as HTMLElement).style.marginRight).toBe(cssMargin ? '' : '13px')
    expect(block.classes()).toContain('wd-search__block--margin-right')
    expect(block.classes()).not.toContain('wd-search__block--without-cancel')
    customStyle.value = 'margin-top:13px;'
    await nextTick()
    expect(block.classes()).toContain('wd-search__block--without-cancel')
    expect(block.classes()).not.toContain('wd-search__block--margin-right')
    customStyle.value = '--wot-search-block-margin-right:;'
    await nextTick()
    expect(block.classes()).toContain('wd-search__block--without-cancel')
    customStyle.value = '--WOT-search-block-margin-right:13px;'
    await nextTick()
    expect(block.classes()).toContain('wd-search__block--without-cancel')
    expect((block.element as HTMLElement).style.marginRight).toBe('')
    customStyle.value = '--wot-search-block-margin-right:13px;--WOT-search-block-margin-right:17px;'
    await nextTick()
    expect((block.element as HTMLElement).style.marginRight).toBe(cssMargin ? '' : '13px')
    expect(block.classes()).toContain('wd-search__block--margin-right')
    customStyle.value = '--wot-search-block-margin-right:17px;'
    await nextTick()
    expect((styledRoot.element as HTMLElement).style.getPropertyValue('--wot-search-block-margin-right')).toBe('17px')
    expect((block.element as HTMLElement).style.marginRight).toBe(cssMargin ? '' : '17px')
    expect(block.classes()).toContain('wd-search__block--margin-right')
    expect(block.classes()).not.toContain('wd-search__block--without-cancel')
    customStyle.value = ''
    await nextTick()
    expect(block.classes()).toContain('wd-search__block--without-cancel')
  })

  it('组件重复声明优先保留 important，已启用 CSS 的平台由原节点解析', () => {
    const wrapper = mount(WdSearch, {
      props: { hideCancel: true, customStyle: '--wot-search-block-margin-right:13px !important;--wot-search-block-margin-right:14px;' }
    })
    const block = wrapper.get<HTMLElement>('.wd-search__block')
    expect(block.classes()).toContain('wd-search__block--margin-right')
    expect(block.element.style.marginRight).toBe(cssMargin ? '' : '13px')
  })

  it('Provider 上的 var 表达式不应移到子节点重新解析', () => {
    const host = mount(WdConfigProvider, {
      props: { customStyle: '--gap:13px;--wot-search-block-margin-right:var(--gap);' },
      slots: { default: () => h(WdSearch, { customStyle: '--gap:17px;' }) }
    })
    const block = host.get<HTMLElement>('.wd-search__block')
    expect(block.element.style.marginRight).toBe(cssMargin ? '' : '6px')
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'h5')('Web 中间容器改变继承间距时恢复 CSS 消费，撤销后再次清零', async () => {
    // 测试预处理未指定 VUE3_VAPOR，显式模拟已准入的 Web VDOM 间距路径。
    const enabled = vi.spyOn(themeStyle, 'isThemeStyleEnabled').mockImplementation((token) => token === 'search-block-margin-right')
    const resolver = defineComponent({ name: 'MarginResolver', emits: ['resolved'], render: () => h('view') })
    try {
      const wrapper = mount(WdSearch, { props: { hideCancel: true }, global: { stubs: { WotStyleResolver: resolver } } })
      const block = wrapper.get<HTMLElement>('.wd-search__block')
      const probe = wrapper.getComponent(resolver)
      for (const margin of ['13px', '19px', '6px', '']) {
        probe.vm.$emit('resolved', { '--wot-search-block-margin-right': margin })
        await nextTick()
        expect(block.classes().includes('wd-search__block--without-cancel')).toBe(margin === '6px' || !margin)
      }
    } finally {
      enabled.mockRestore()
    }
  })

  it('嵌套 Provider 重新发布默认主题时不继承外层 customStyle 的显式覆盖标记', () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            WdConfigProvider,
            { customStyle: '--wot-search-block-margin-right:13px;' },
            {
              default: () => [
                h(WdSearch, { hideCancel: true, customClass: 'outer-search' }),
                h(WdConfigProvider, {}, { default: () => h(WdSearch, { hideCancel: true, customClass: 'inner-search' }) })
              ]
            }
          )
      }
    })
    const host = mount(Host)
    expect(host.get('.outer-search .wd-search__block').classes()).toContain('wd-search__block--margin-right')
    expect(host.get('.inner-search .wd-search__block').classes()).toContain('wd-search__block--without-cancel')
  })

  it('三个 variant 使用显式 class，plain 的边框由真实 block 节点承载', () => {
    const plain = mount(WdSearch, { props: { variant: 'plain' } })
    expect(plain.classes()).toContain('is-plain')
    expect(plain.classes()).not.toContain('is-light')
    expect(plain.get<HTMLElement>('.wd-search__block').element.style.borderWidth).toBe('1px')

    const filled = mount(WdSearch, { props: { variant: 'filled' } })
    expect(filled.classes()).not.toContain('is-plain')
    expect(filled.classes()).not.toContain('is-light')
    expect(filled.get<HTMLElement>('.wd-search__block').element.style.borderWidth).toBe('')

    const light = mount(WdSearch, { props: { variant: 'light' } })
    expect(light.classes()).toContain('is-light')
    expect(light.get<HTMLElement>('.wd-search__block').element.style.borderWidth).toBe('')
  })

  it('customClass / customStyle / customInputClass / placeholderClass / placeholderStyle 生效', () => {
    const wrapper = mount(WdSearch, {
      props: {
        modelValue: '',
        customClass: 'my-search',
        customStyle: 'margin-top:6px;',
        customInputClass: 'my-input',
        placeholderClass: 'my-placeholder',
        placeholderStyle: 'color:#123456;font-size:20px;font-weight:600;text-align:center;'
      }
    })
    expect(wrapper.classes()).toContain('my-search')
    expect(wrapper.element.style.marginTop).toBe('6px')
    const coverText = wrapper.get<HTMLElement>('.wd-search__placeholder-txt')
    expect(coverText.classes()).toContain('my-placeholder')
    expect(coverText.element.style.color).toBe('rgb(18, 52, 86)')
    expect(coverText.element.style.fontSize).toBe('20px')
    expect(coverText.element.style.fontWeight).toBe('600')
    // 未声明的 text-align 不被猜进 cover。
    expect(coverText.element.style.textAlign).toBe('')

    const withInput = mount(WdSearch, {
      props: { modelValue: 'abc', customInputClass: 'my-input', placeholderStyle: 'color:#123456;' }
    })
    expect(withInput.get('input').classes()).toContain('my-input')
    expect(withInput.get('input').attributes('placeholder-style')).toContain('color:#123456')
  })

  it('type 与 maxlength 原样透传给原生 input，0 与 -1 都保留', () => {
    const wrapper = mount(WdSearch, { props: { modelValue: 'abc', type: 'number', maxlength: 0 } })
    expect(inputOf(wrapper).attributes('type')).toBe('number')
    expect(inputOf(wrapper).attributes('maxlength')).toBe('0')
    expect(inputOf(wrapper).attributes('confirm-type')).toBe('search')

    const unlimited = mount(WdSearch, { props: { modelValue: 'abc', maxlength: -1 } })
    expect(unlimited.get('input').attributes('maxlength')).toBe('-1')

    const custom = mount(WdSearch, { props: { modelValue: 'abc', type: 'digit' } })
    expect(custom.get('input').attributes('type')).toBe('digit')
  })

  it('maxlength 仅原生透传，不在本地做 UTF-16 截断；中文与 emoji 草稿原样保留', async () => {
    const wrapper = mount(WdSearch, { props: { modelValue: '', maxlength: 4 } })
    await wrapper.setProps({ modelValue: '初始' })
    for (const value of ['中文输入', '😀😀😀😀😀', 'a😀b']) {
      await fire(wrapper, 'input', 'input', { value })
      expect(inputOf(wrapper).element.value).toBe(value)
      expect(wrapper.emitted('update:modelValue')!.at(-1)).toEqual([value])
    }
    expect(inputOf(wrapper).attributes('maxlength')).toBe('4')
  })

  it('placeholderLeft 时常显 input 与左侧搜索图标，不渲染居中 cover', () => {
    const wrapper = mount(WdSearch, { props: { placeholderLeft: true } })
    expect(wrapper.find('.wd-search__cover').exists()).toBe(false)
    expect(wrapper.find('.wd-search__left-icon').exists()).toBe(true)
    expect(wrapper.find('input').exists()).toBe(true)
  })

  it('原生 input 保持叶子：prefix / 图标 / 清空 / input-suffix 都在同层兄弟中', () => {
    const wrapper = mount(WdSearch, {
      props: { modelValue: 'abc' },
      slots: { prefix: '<view class="slot-prefix">前</view>', 'input-suffix': '<view class="slot-input-suffix">后</view>' }
    })
    const input = inputOf(wrapper)
    expect(input.element.children).toHaveLength(0)
    expect(input.element.parentElement?.className).toContain('wd-search__field')
    expect(wrapper.find('.slot-prefix').exists()).toBe(true)
    expect(wrapper.find('.slot-input-suffix').exists()).toBe(true)
    expect(wrapper.find('.wd-search__clear').exists()).toBe(true)
  })
})
