import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import WdCheckbox from '../uni_modules/wot-ui-x/components/wd-checkbox/wd-checkbox.vue'
import WdRichText from '../uni_modules/wot-ui-x/components/wd-rich-text/wd-rich-text.vue'

vi.mock('@dcloudio/uni-app', () => ({ onHide: () => {} }))

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('点击停止冒泡契约（浏览器 Vue 逻辑，不代替原生事件验收）', () => {
  it.each([{}, { disabled: true }, { readonly: true }])('Checkbox %j 不触发可点击父容器', async (props) => {
    const parentClick = vi.fn()
    const wrapper = mount(defineComponent(() => () => h('view', { onClick: parentClick }, [h(WdCheckbox, props)])))
    const checkbox = wrapper.findComponent(WdCheckbox)
    await checkbox.find('.wd-checkbox__shape').trigger('click')
    expect(parentClick).not.toHaveBeenCalled()
    expect(checkbox.emitted('update:modelValue')?.length ?? 0).toBe(Object.keys(props).length === 0 ? 1 : 0)
  })

  it('RichText 行内链接和块级空白分别触发一次业务事件，均不冒泡', async () => {
    const parentClick = vi.fn()
    const wrapper = mount(
      defineComponent(
        () => () => h('view', { onClick: parentClick }, [h(WdRichText, { content: '<a href="/doc"><div><span>链接</span></div></a>' })])
      ),
      { global: { stubs: { 'rich-text': true } } }
    )
    const richText = wrapper.findComponent(WdRichText)
    await richText.find('.wd-rich-text__link-text').trigger('click')
    expect(richText.emitted('link-click')).toEqual([[{ href: '/doc' }]])
    await richText.find('.wd-rich-text__element').trigger('click')
    expect(richText.emitted('link-click')).toEqual([[{ href: '/doc' }], [{ href: '/doc' }]])
    expect(parentClick).not.toHaveBeenCalled()
  })

  it('RichText 图片和音频控制不触发外层点击', async () => {
    const parentClick = vi.fn()
    vi.stubGlobal('uni', { createInnerAudioContext: () => ({ play: vi.fn(), destroy: vi.fn() }) })
    const wrapper = mount(
      defineComponent(
        () => () =>
          h('view', { onClick: parentClick }, [
            h(WdRichText, { content: '<img src="/a.png"><audio src="/a.mp3" title="音频"></audio>', previewImage: false })
          ])
      ),
      { global: { stubs: { 'rich-text': true } } }
    )
    const richText = wrapper.findComponent(WdRichText)
    await richText.find('.wd-rich-text__image-box').trigger('click')
    await richText.find('.wd-rich-text__audio-control').trigger('click')
    await richText.find('.wd-rich-text__media').trigger('click')
    expect(parentClick).not.toHaveBeenCalled()
    expect(richText.emitted('image-click')).toHaveLength(1)
  })
})
