import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import WdTextarea from '../uni_modules/wot-ui-x/components/wd-textarea/wd-textarea.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'

type NativeTextarea = HTMLTextAreaElement & { focus: unknown }

function textareaOf(wrapper: Pick<VueWrapper, 'get'>) {
  return wrapper.get('textarea') as DOMWrapper<NativeTextarea>
}

/** jsdom 的 FocusEvent/UIEvent detail 只有 getter，带 detail 的事件用 CustomEvent 派发。 */
async function fire(wrapper: VueWrapper<any>, type: string, detail?: unknown) {
  textareaOf(wrapper).element.dispatchEvent(new CustomEvent(type, { detail }))
  await nextTick()
}

/** v-bind 对象在 DOM 中可能保留 camelCase，统一按去分隔符的小写比较。 */
function hasAttr(el: Element, name: string) {
  const normalized = name.replace(/-/g, '').toLowerCase()
  return el.getAttributeNames().some((attr) => attr.replace(/-/g, '').toLowerCase() === normalized)
}

describe('Textarea 属性、结构与事件契约（原生键盘/焦点另行验收）', () => {
  it('初始化总会发一次 update（包括空串），只同步不伪造 input/clear', async () => {
    const empty = mount(WdTextarea)
    expect(empty.emitted('update:modelValue')).toEqual([['']])
    expect(empty.emitted('input')).toBeUndefined()
    expect(empty.emitted('clear')).toBeUndefined()
    expect(textareaOf(empty).element.value).toBe('')

    const value = mount(WdTextarea, { props: { modelValue: '你好' } })
    expect(value.emitted('update:modelValue')).toEqual([['你好']])
    expect(textareaOf(value).element.value).toBe('你好')

    const zero = mount(WdTextarea, { props: { modelValue: 0 } })
    expect(zero.emitted('update:modelValue')).toEqual([['0']])
    expect(textareaOf(zero).element.value).toBe('0')
  })

  it('初始化按旧门槛截断：仅 showWordLimit 且 maxlength 合法时回写一次截断值', () => {
    const limited = mount(WdTextarea, { props: { modelValue: 'abcd', maxlength: 2, showWordLimit: true } })
    expect(limited.emitted('update:modelValue')).toEqual([['ab']])
    expect(textareaOf(limited).element.value).toBe('ab')

    const notLimited = mount(WdTextarea, { props: { modelValue: 'abcd', maxlength: 2 } })
    expect(notLimited.emitted('update:modelValue')).toEqual([['abcd']])
    expect(textareaOf(notLimited).element.value).toBe('abcd')

    const illegal = mount(WdTextarea, { props: { modelValue: 'abcd', maxlength: -2, showWordLimit: true } })
    expect(illegal.emitted('update:modelValue')).toEqual([['abcd']])
  })

  it('父级接受初始化回写后不重复发 update；外部赋值只同步显示', async () => {
    const wrapper = mount(WdTextarea, { props: { modelValue: '😀😀', maxlength: 3, showWordLimit: true } })
    expect(wrapper.emitted('update:modelValue')).toEqual([['😀']])
    await wrapper.setProps({ modelValue: '😀' })
    expect(wrapper.emitted('update:modelValue')).toEqual([['😀']])
    expect(textareaOf(wrapper).element.value).toBe('😀')

    await wrapper.setProps({ modelValue: '外部更新' })
    expect(textareaOf(wrapper).element.value).toBe('外部更新')
    expect(wrapper.emitted('update:modelValue')).toEqual([['😀']])
    expect(wrapper.emitted('input')).toBeUndefined()
  })

  it('输入以原生 detail.value 为准：先 update 再 input，detail 原样转发', async () => {
    const order: string[] = []
    const wrapper = mount(WdTextarea, {
      props: {
        modelValue: '',
        'onUpdate:modelValue': () => order.push('update'),
        onInput: () => order.push('input')
      }
    })
    order.length = 0
    await textareaOf(wrapper).trigger('input', { detail: { value: '你好😀', cursor: 4, keyCode: 20320 } })
    expect(order).toEqual(['update', 'input'])
    expect(wrapper.emitted('update:modelValue')).toEqual([[''], ['你好😀']])
    expect(wrapper.emitted('input')).toEqual([[{ value: '你好😀', cursor: 4, keyCode: 20320 }]])
    expect(textareaOf(wrapper).element.value).toBe('你好😀')
  })

  it('输入时的截断只影响本地值与回写，转发 detail 保持原生载荷', async () => {
    const wrapper = mount(WdTextarea, { props: { maxlength: 2, showWordLimit: true } })
    await textareaOf(wrapper).trigger('input', { detail: { value: 'abcd', cursor: 4 } })
    expect(wrapper.emitted('update:modelValue')).toEqual([[''], ['ab']])
    expect(wrapper.emitted('input')).toEqual([[{ value: 'abcd', cursor: 4 }]])
    expect(textareaOf(wrapper).element.value).toBe('ab')
  })

  it('只读/禁用阻止输入与清空，只读有同层遮罩，外部值仍可更新', async () => {
    const readonly = mount(WdTextarea, { props: { modelValue: '只读', readonly: true, clearable: true } })
    expect(textareaOf(readonly).element.disabled).toBe(true)
    expect(readonly.find('.wd-textarea__readonly-mask').exists()).toBe(true)
    expect(readonly.find('.wd-textarea__clear').exists()).toBe(false)
    await textareaOf(readonly).trigger('input', { detail: { value: '不应写入' } })
    expect(readonly.emitted('update:modelValue')).toEqual([['只读']])
    await readonly.setProps({ modelValue: '外部' })
    expect(textareaOf(readonly).element.value).toBe('外部')

    const disabled = mount(WdTextarea, { props: { modelValue: '禁用', disabled: true, clearable: true } })
    expect(textareaOf(disabled).element.disabled).toBe(true)
    expect(disabled.find('.wd-textarea__readonly-mask').exists()).toBe(false)
    expect(disabled.find('.wd-textarea__clear').exists()).toBe(false)
    await textareaOf(disabled).trigger('input', { detail: { value: '不应写入' } })
    expect(disabled.emitted('update:modelValue')).toEqual([['禁用']])
  })

  it('清空按钮按 always / focus 展示，空值与只读禁用不展示', async () => {
    const always = mount(WdTextarea, { props: { modelValue: 'abc', clearable: true } })
    expect(always.find('.wd-textarea__clear').exists()).toBe(true)
    expect(always.findComponent(WdIcon).props('name')).toBe('close-circle')

    const focusOnly = mount(WdTextarea, { props: { modelValue: 'abc', clearable: true, clearTrigger: 'focus' } })
    expect(focusOnly.find('.wd-textarea__clear').exists()).toBe(false)
    await fire(focusOnly, 'focus', { value: 'abc', height: 300 })
    expect(focusOnly.find('.wd-textarea__clear').exists()).toBe(true)

    const empty = mount(WdTextarea, { props: { modelValue: '', clearable: true } })
    expect(empty.find('.wd-textarea__clear').exists()).toBe(false)
  })

  it('字数显示取父值格式化结果（码点计数），隐藏于只读/禁用', async () => {
    const wrapper = mount(WdTextarea, { props: { modelValue: 'A😀中', maxlength: 20, showWordLimit: true } })
    expect(wrapper.get('.wd-textarea__count').text()).toBe('3/20')
    expect(wrapper.get('.wd-textarea__count').element.parentElement).toBe(wrapper.element)

    // 父级不接收回写时计数保持父值口径，不跟随本地草稿。
    await textareaOf(wrapper).trigger('input', { detail: { value: 'abcd', cursor: 4 } })
    expect(wrapper.get('.wd-textarea__count').text()).toBe('3/20')
    await wrapper.setProps({ modelValue: 'abcd' })
    expect(wrapper.get('.wd-textarea__count').text()).toBe('4/20')
    expect(wrapper.emitted('input')).toHaveLength(1)

    await wrapper.setProps({ readonly: true })
    expect(wrapper.find('.wd-textarea__count').exists()).toBe(false)
    await wrapper.setProps({ readonly: false, disabled: true })
    expect(wrapper.find('.wd-textarea__count').exists()).toBe(false)
  })

  it('计数与 UTF-16 预算分开：emoji 初始化截断后显示码点数', () => {
    const wrapper = mount(WdTextarea, { props: { modelValue: '😀😀', maxlength: 3, showWordLimit: true } })
    expect(wrapper.emitted('update:modelValue')).toEqual([['😀']])
    expect(wrapper.get('.wd-textarea__count').text()).toBe('1/3')
  })

  it('未提供 placeholder 时使用旧版中文默认文案，显式空串不回退', () => {
    const fallback = mount(WdTextarea)
    expect(textareaOf(fallback).element.placeholder).toBe('请输入...')
    const explicit = mount(WdTextarea, { props: { placeholder: '' } })
    expect(textareaOf(explicit).element.placeholder).toBe('')
  })

  it('原生节点是叶子，前缀图标/遮罩/清空/计数都在外层兄弟节点', () => {
    const wrapper = mount(WdTextarea, { props: { modelValue: 'abc', prefixIcon: 'sound', clearable: true } })
    const textarea = textareaOf(wrapper)
    expect(textarea.element.children).toHaveLength(0)
    expect(textarea.element.textContent).toBe('')
    const body = textarea.element.parentElement as HTMLElement
    expect(body.className).toContain('wd-textarea__body')
    expect(body.querySelector('.wd-textarea__prefix')).not.toBeNull()
    expect(wrapper.findComponent(WdIcon).props('name')).toBe('sound')
    expect(wrapper.get('.wd-textarea__clear').element.parentElement).toBe(body)
    expect(wrapper.find('.wd-textarea__count').exists()).toBe(false)
  })

  it('原生 detail 原样转发 focus/confirm/linechange/keyboardheightchange', async () => {
    const wrapper = mount(WdTextarea)
    await fire(wrapper, 'focus', { value: 'abc', height: 300 })
    await fire(wrapper, 'confirm', { value: 'abc' })
    await fire(wrapper, 'linechange', { height: 40, heightRpx: 80, lineCount: 2 })
    await fire(wrapper, 'keyboardheightchange', { height: 260, duration: 250 })
    expect(wrapper.emitted('focus')).toEqual([[{ value: 'abc', height: 300 }]])
    expect(wrapper.emitted('confirm')).toEqual([[{ value: 'abc' }]])
    expect(wrapper.emitted('linechange')).toEqual([[{ height: 40, heightRpx: 80, lineCount: 2 }]])
    expect(wrapper.emitted('keyboardheightchange')).toEqual([[{ height: 260, duration: 250 }]])
  })

  it('compact、autoHeight、error、customClass/customStyle 与自定义类名生效', () => {
    const normal = mount(WdTextarea)
    expect((normal.element as HTMLElement).style.padding).toBe('12px 12px')
    expect((normal.element as HTMLElement).style.backgroundColor).not.toBe('transparent')

    const compact = mount(WdTextarea, {
      props: {
        compact: true,
        autoHeight: true,
        error: true,
        customClass: 'custom-root',
        customStyle: 'margin-top:4px;',
        customTextareaClass: 'custom-inner',
        customTextareaContainerClass: 'custom-body'
      }
    })
    const root = compact.element as HTMLElement
    expect(root.className).toContain('is-compact')
    expect(root.className).toContain('is-auto-height')
    expect(root.className).toContain('is-error')
    expect(root.className).toContain('custom-root')
    expect(root.style.padding).toBe('0px')
    expect(root.style.backgroundColor).toBe('transparent')
    expect(root.style.marginTop).toBe('4px')
    expect(compact.get('.wd-textarea__body').classes()).toContain('custom-body')
    const inner = textareaOf(compact).element as HTMLElement
    expect(inner.className).toContain('custom-inner')
    // auto-height 开启时不输出固定高度，仅保留最小高度。
    expect(inner.style.height).toBe('')
    expect(inner.style.minHeight).toBe('20px')
  })

  it('错误色与正常文字色不同，禁用态禁用色，placeholder 颜色来自主题', () => {
    const normal = mount(WdTextarea)
    const error = mount(WdTextarea, { props: { error: true } })
    const disabled = mount(WdTextarea, { props: { disabled: true, placeholderStyle: 'font-size:12px;' } })
    const normalColor = (textareaOf(normal).element as HTMLElement).style.color
    expect(normalColor).not.toBe('')
    expect((textareaOf(error).element as HTMLElement).style.color).not.toBe(normalColor)
    expect((textareaOf(disabled).element as HTMLElement).style.color).not.toBe('')
    const placeholderStyle = textareaOf(disabled).attributes('placeholder-style') || ''
    expect(placeholderStyle.startsWith('color:#')).toBe(true)
    expect(placeholderStyle.endsWith('font-size:12px;')).toBe(true)
  })

  it('主题令牌随 ConfigProvider 动态解析，不输出嵌套 var', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { textMain: '#123456' } },
      slots: { default: () => h(WdTextarea, { modelValue: '主题' }) }
    })
    const textarea = wrapper.getComponent(WdTextarea)
    const element = textareaOf(textarea).element as HTMLElement
    expect(element.style.color).toBe('rgb(18, 52, 86)')
    expect(element.style.color).not.toContain('var(')
    await wrapper.setProps({ themeVars: { textMain: '#abcdef' } })
    expect((textareaOf(textarea).element as HTMLElement).style.color).toBe('rgb(171, 205, 239)')
  })

  it('原生属性透传：maxlength/cursor/selection/confirmHold；未给 confirmType 不强制 done', () => {
    const wrapper = mount(WdTextarea, { props: { maxlength: 3, cursor: 0, selectionStart: 1, selectionEnd: 2, confirmHold: true } })
    expect(textareaOf(wrapper).attributes('maxlength')).toBe('3')
    expect(textareaOf(wrapper).attributes('cursor')).toBe('0')
    expect(textareaOf(wrapper).attributes('selection-start')).toBe('1')
    expect(textareaOf(wrapper).attributes('selection-end')).toBe('2')
    expect(textareaOf(wrapper).attributes('confirm-hold')).toBe('true')
    expect(hasAttr(textareaOf(wrapper).element, 'confirm-type')).toBe(false)

    const typed = mount(WdTextarea, { props: { confirmType: 'send', placeholderClass: 'custom-placeholder', showConfirmBar: false } })
    expect(textareaOf(typed).attributes('confirm-type')).toBe('send')
    expect(textareaOf(typed).attributes('placeholder-class')).toBe('custom-placeholder')
    if (platform === 'mp-weixin') expect(textareaOf(typed).attributes('show-confirm-bar')).toBe('false')

    const unlimited = mount(WdTextarea, { props: { maxlength: -1 } })
    expect(textareaOf(unlimited).attributes('maxlength')).toBe('-1')
  })

  it('auto-focus/focus 透传，focus 为受控焦点开关', async () => {
    const wrapper = mount(WdTextarea, { props: { autoFocus: true } })
    expect(hasAttr(textareaOf(wrapper).element, 'auto-focus')).toBe(true)
    expect((textareaOf(wrapper).element as NativeTextarea).focus).toBe(false)
    await wrapper.setProps({ focus: true })
    expect((textareaOf(wrapper).element as NativeTextarea).focus).toBe(true)
    await wrapper.setProps({ focus: false })
    expect((textareaOf(wrapper).element as NativeTextarea).focus).toBe(false)
  })

  it('原生属性按官方矩阵分端绑定，不把某端属性泛化到全部平台', () => {
    const wrapper = mount(WdTextarea)
    const el = textareaOf(wrapper).element
    const weixinOnly = ['fixed', 'show-confirm-bar', 'disable-default-padding']
    if (platform === 'mp-weixin') {
      weixinOnly.forEach((name) => expect(hasAttr(el, name)).toBe(true))
      expect(el.getAttribute('show-confirm-bar')).toBe('true')
      expect(el.getAttribute('fixed')).toBe('false')
      expect(hasAttr(el, 'disable-default-padding')).toBe(true)
      expect(hasAttr(el, 'cursor-spacing')).toBe(true)
      expect(hasAttr(el, 'adjust-position')).toBe(true)
      expect(hasAttr(el, 'hold-keyboard')).toBe(true)
      expect(hasAttr(el, 'inputmode')).toBe(false)
    } else if (platform === 'h5') {
      weixinOnly.forEach((name) => expect(hasAttr(el, name)).toBe(false))
      expect(el.getAttribute('inputmode')).toBe('text')
      expect(hasAttr(el, 'cursor-spacing')).toBe(false)
      expect(hasAttr(el, 'adjust-position')).toBe(false)
      expect(hasAttr(el, 'hold-keyboard')).toBe(false)
    } else {
      weixinOnly.forEach((name) => expect(hasAttr(el, name)).toBe(false))
      expect(hasAttr(el, 'inputmode')).toBe(false)
      expect(hasAttr(el, 'cursor-spacing')).toBe(platform !== 'app-harmony')
      expect(hasAttr(el, 'adjust-position')).toBe(true)
      expect(hasAttr(el, 'hold-keyboard')).toBe(platform !== 'app-harmony')
    }
  })

  it('清空触发一次 update 与 clear，不伪造 input；异步恢复焦点后写入', async () => {
    const wrapper = mount(WdTextarea, { props: { modelValue: 'abc', clearable: true } })
    await wrapper.get('.wd-textarea__clear').trigger('click')
    await nextTick()
    expect(textareaOf(wrapper).element.value).toBe('')
    expect(wrapper.emitted('update:modelValue')).toEqual([['abc'], ['']])
    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect(wrapper.emitted('input')).toBeUndefined()
    expect((textareaOf(wrapper).element as NativeTextarea).focus).toBe(true)
    expect(wrapper.emitted('blur')).toBeUndefined()
  })
})
