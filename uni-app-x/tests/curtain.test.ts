import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// 微信 teleport 编译为原生 root-portal，不进入 to 指定的 DOM 宿主。
vi.mock('vue', async (importOriginal) => {
  const vue = await importOriginal<typeof import('vue')>()
  if ((process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') !== 'mp-weixin') return vue
  return { ...vue, Teleport: 'root-portal-stub' }
})
const isWeixin = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin'

import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref, type Ref } from 'vue'
import WdCurtain from '../uni_modules/wot-ui-x/components/wd-curtain/wd-curtain.vue'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'
import WdTransition from '../uni_modules/wot-ui-x/components/wd-transition/wd-transition.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdPortalHost from '../uni_modules/wot-ui-x/components/wd-portal-host/wd-portal-host.vue'
import { providePagePortal } from '../uni_modules/wot-ui-x/composables/use-page-portal'

/**
 * 这些用例走浏览器 Vue 适配，只验证组件逻辑契约：
 * 不是 Vapor 或微信原生渲染测试，也不能证明外部关闭按钮在真机上可命中。
 */

enableAutoUnmount(afterEach)
// 机器负载高时单测会超过默认 5s；这里是逻辑等待而不是断言变化。
vi.setConfig({ testTimeout: 30000, hookTimeout: 30000 })

let navigateTo: ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.useFakeTimers()
  let frame = 0
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => setTimeout(() => callback((frame += 50)), 16))
  vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id))
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  navigateTo = vi.fn()
  vi.stubGlobal('uni', {
    navigateTo,
    createSelectorQuery() {
      let scope: { $el: Element }, selector: string, callback: (rect: unknown) => void
      const query = {
        in(value: typeof scope) {
          scope = value
          return query
        },
        select(value: string) {
          selector = value
          return query
        },
        boundingClientRect(value: typeof callback) {
          callback = value
          return query
        },
        exec() {
          const measure = () => {
            const root = scope.$el
            const el = root instanceof Element ? (root.matches(selector) ? root : root.querySelector(selector)) : null
            callback(el ? { width: 390, height: 800 } : null)
          }
          if (isWeixin) nextTick(measure)
          else measure()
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
  document.body.innerHTML = ''
})

async function settle(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

async function finish(ms = 300) {
  await vi.advanceTimersByTimeAsync(ms)
  await settle()
}

interface Recorded {
  order: string[]
  handlers: Record<string, () => void>
}

/** 按派发顺序记录事件名；Popup 的连字符事件与 Curtain 的无连字符事件分开记录。 */
function recorder(): Recorded {
  const order: string[] = []
  const record = (name: string) => () => order.push(name)
  return {
    order,
    handlers: {
      onBeforeenter: record('beforeenter'),
      onEnter: record('enter'),
      onAfterenter: record('afterenter'),
      onBeforeleave: record('beforeleave'),
      onLeave: record('leave'),
      onAfterleave: record('afterleave'),
      onClose: record('close'),
      onClosed: record('closed'),
      onClick: record('click'),
      onLoad: record('load'),
      onError: record('error'),
      onClickModal: record('click-modal')
    }
  }
}

interface MountOptions {
  props?: Record<string, unknown>
  slots?: Record<string, () => unknown>
  portal?: boolean
  themeVars?: Record<string, string>
  model?: Ref<boolean>
  events?: Record<string, () => void>
}

function mountCurtain(options: MountOptions = {}) {
  const wrapper = mount(
    defineComponent({
      setup() {
        if (options.portal) providePagePortal()
        return () => {
          const curtain = h(
            WdCurtain,
            {
              ...(options.props || {}),
              ...(options.events || {}),
              ...(options.model
                ? {
                    modelValue: options.model.value,
                    'onUpdate:modelValue': (value: boolean) => {
                      options.model!.value = value
                    }
                  }
                : {})
            },
            options.slots
          )
          const content = options.themeVars ? h(WdConfigProvider, { themeVars: options.themeVars }, { default: () => curtain }) : curtain
          return h('view', {}, [content, options.portal ? h(WdPortalHost) : null])
        }
      }
    }),
    { attachTo: document.body }
  )
  return wrapper
}

function curtainOf(wrapper: ReturnType<typeof mountCurtain>) {
  return wrapper.findComponent(WdCurtain)
}

function popupOf(wrapper: ReturnType<typeof mountCurtain>) {
  return wrapper.findComponent(WdPopup)
}

function createLoadEvent(detail: unknown) {
  return new CustomEvent('load', { detail })
}

describe('Curtain 默认值与受控值', () => {
  it('默认关闭，props 默认值与旧源码一致', async () => {
    const wrapper = mountCurtain()
    await settle()
    const curtain = curtainOf(wrapper)
    expect(curtain.props('closePosition')).toBe('inset')
    expect(curtain.props('closeOnClickModal')).toBe(false)
    expect(curtain.props('hideWhenClose')).toBe(true)
    expect(curtain.props('zIndex')).toBe(10)
    expect(curtain.props('rootPortal')).toBe(false)
    expect(curtain.props('showMenuByLongpress')).toBe(false)
    expect(curtain.props('closeOnClick')).toBe(true)
    expect(curtain.props('value')).toBe(false)
    expect(curtain.props('modelValue')).toBe(false)
    expect(popupOf(wrapper).props('modelValue')).toBe(false)
    // lazyRender：关闭状态不创建内容。
    expect(wrapper.find('.wd-curtain__content').exists()).toBe(false)
  })

  it('初始值取 modelValue || value，两者同时传入不改为固定优先级', async () => {
    const byModel = mountCurtain({ props: { modelValue: true } })
    await settle()
    expect(popupOf(byModel).props('modelValue')).toBe(true)

    const byValue = mountCurtain({ props: { value: true } })
    await settle()
    expect(popupOf(byValue).props('modelValue')).toBe(true)

    const byBoth = mountCurtain({ props: { modelValue: true, value: false } })
    await settle()
    expect(popupOf(byBoth).props('modelValue')).toBe(true)

    const byLegacy = mountCurtain({ props: { modelValue: false, value: true } })
    await settle()
    expect(popupOf(byLegacy).props('modelValue')).toBe(true)

    const closed = mountCurtain({ props: { modelValue: false, value: false } })
    await settle()
    expect(popupOf(closed).props('modelValue')).toBe(false)
  })

  it('两个 watch 各自写内部值，外部更新同样经过内部 watch', async () => {
    const model = ref(false)
    const value = ref(false)
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(WdCurtain, {
              modelValue: model.value,
              value: value.value,
              'onUpdate:modelValue': (next: boolean) => {
                model.value = next
              }
            })
        }
      }),
      { attachTo: document.body }
    )
    const curtain = wrapper.findComponent(WdCurtain)
    await settle()
    expect(wrapper.findComponent(WdPopup).props('modelValue')).toBe(false)

    // modelValue 变化：内部值跟随并派发一次 update:modelValue。
    model.value = true
    await settle()
    expect(curtain.emitted('update:modelValue')).toEqual([[true]])

    // value 从 false 变 true 时内部值不变，不额外派发。
    value.value = true
    await settle()
    expect(curtain.emitted('update:modelValue')).toEqual([[true]])

    // value 变化：即使 modelValue prop 仍为 true，value=false 也覆盖内部值并关闭。
    value.value = false
    await settle()
    expect(model.value).toBe(false)
    expect(wrapper.findComponent(WdPopup).props('modelValue')).toBe(false)
    expect(curtain.emitted('update:modelValue')).toEqual([[true], [false]])
    expect(curtain.emitted('close')).toEqual([[]])

    model.value = true
    await settle()
    expect(curtain.emitted('update:modelValue')).toEqual([[true], [false], [true]])
    // 旧别名只读取，从不派发 update:value。
    expect(curtain.emitted('update:value')).toBeUndefined()
  })

  it('重复关闭不重复派发 close', async () => {
    const model = ref(true)
    const wrapper = mountCurtain({ model })
    const curtain = curtainOf(wrapper)
    await settle()
    await finish()
    const image = wrapper.get('.wd-curtain__image')
    await image.trigger('click')
    await settle()
    expect(curtain.emitted('close')).toHaveLength(1)
    // 离场动画期间再次点击图片，内部值已是 false，不再产生第二个 close。
    const stillThere = wrapper.find('.wd-curtain__image')
    if (stillThere.exists()) {
      await stillThere.trigger('click')
      await settle()
    }
    expect(curtain.emitted('close')).toHaveLength(1)
    expect(curtain.emitted('update:modelValue')).toEqual([[false]])
  })
})

describe('Curtain 生命周期与事件名', () => {
  it('保留无连字符事件名，close 在 beforeleave 之前，closed 在 afterleave 之后', async () => {
    const model = ref(false)
    const record = recorder()
    const wrapper = mountCurtain({ model, events: record.handlers })
    await settle()

    model.value = true
    await settle()
    await finish()
    expect(record.order).toEqual(['beforeenter', 'enter', 'afterenter'])

    model.value = false
    await settle()
    await finish()
    expect(record.order).toEqual(['beforeenter', 'enter', 'afterenter', 'close', 'beforeleave', 'leave', 'afterleave', 'closed'])
  })

  it('遮罩关闭：click-modal 后按 closeOnClickModal 关闭，且只关闭一次', async () => {
    const blocked = mountCurtain({ props: { modelValue: true, closeOnClickModal: false } })
    await settle()
    await finish()
    await blocked.get('.wd-overlay').trigger('click')
    await settle()
    expect(curtainOf(blocked).emitted('click-modal')).toEqual([[]])
    expect(curtainOf(blocked).emitted('close')).toBeUndefined()
    expect(popupOf(blocked).props('modelValue')).toBe(true)

    const allowed = mountCurtain({ props: { modelValue: true, closeOnClickModal: true } })
    await settle()
    await finish()
    await allowed.get('.wd-overlay').trigger('click')
    await settle()
    const curtain = curtainOf(allowed)
    expect(curtain.emitted('click-modal')).toEqual([[]])
    expect(curtain.emitted('close')).toEqual([[]])
    expect(curtain.emitted('update:modelValue')).toEqual([[false]])
  })

  it('事件无旧版不存在的 payload', async () => {
    const wrapper = mountCurtain({ props: { modelValue: true } })
    await settle()
    await finish()
    const curtain = curtainOf(wrapper)
    const image = wrapper.get('.wd-curtain__image')
    image.element.dispatchEvent(createLoadEvent({ width: 300, height: 200 }))
    await settle()
    await image.trigger('error')
    await image.trigger('click')
    await settle()
    expect(curtain.emitted('load')).toEqual([[]])
    expect(curtain.emitted('error')).toEqual([[]])
    expect(curtain.emitted('click')).toEqual([[]])
    expect(curtain.emitted('closed')).toBeUndefined()
  })

  it('默认关闭按钮只关闭，不触发图片 click 与跳转', async () => {
    const wrapper = mountCurtain({ props: { modelValue: true, to: '/pages/index/index' } })
    await settle()
    await finish()
    const curtain = curtainOf(wrapper)
    await wrapper.get('.wd-curtain__close').trigger('click')
    await settle()
    expect(navigateTo).not.toHaveBeenCalled()
    expect(curtain.emitted('click')).toBeUndefined()
    expect(curtain.emitted('close')).toEqual([[]])
  })
})

describe('Curtain 图片点击顺序', () => {
  it('依次执行 navigateTo、click、按 closeOnClick 关闭', async () => {
    const order: string[] = []
    navigateTo.mockImplementation(() => {
      order.push('navigateTo')
    })
    const record = recorder()
    record.handlers.onClick = () => order.push('click')
    record.handlers.onClose = () => order.push('close')
    const wrapper = mountCurtain({
      props: { modelValue: true, to: '/pages/index/index', closeOnClick: true },
      events: record.handlers
    })
    await settle()
    await finish()
    await wrapper.get('.wd-curtain__image').trigger('click')
    await settle()
    expect(navigateTo).toHaveBeenCalledWith({ url: '/pages/index/index' })
    expect(order).toEqual(['navigateTo', 'click', 'close'])
  })

  it('closeOnClick=false 时只跳转并派发 click，保持打开', async () => {
    const record = recorder()
    const wrapper = mountCurtain({
      props: { modelValue: true, to: '/pages/index/index', closeOnClick: false },
      events: record.handlers
    })
    await settle()
    await finish()
    await wrapper.get('.wd-curtain__image').trigger('click')
    await settle()
    expect(navigateTo).toHaveBeenCalledWith({ url: '/pages/index/index' })
    // 只关心点击阶段：click 恰好一次，且不发生 close。
    expect(record.order.filter((name) => name === 'click')).toEqual(['click'])
    expect(record.order).not.toContain('close')
    expect(curtainOf(wrapper).emitted('close')).toBeUndefined()
    expect(popupOf(wrapper).props('modelValue')).toBe(true)
  })

  it('没有 to 时只派发 click', async () => {
    const wrapper = mountCurtain({ props: { modelValue: true, closeOnClick: false } })
    await settle()
    await finish()
    await wrapper.get('.wd-curtain__image').trigger('click')
    await settle()
    expect(navigateTo).not.toHaveBeenCalled()
    expect(curtainOf(wrapper).emitted('click')).toEqual([[]])
  })
})

describe('Curtain 关闭位置布局', () => {
  const cases = [
    { position: 'inset', rowBefore: false, rowAfter: false, justify: '', align: '' },
    { position: 'top', rowBefore: true, rowAfter: false, justify: 'center', align: 'flex-start' },
    { position: 'top-left', rowBefore: true, rowAfter: false, justify: 'flex-start', align: 'flex-start' },
    { position: 'top-right', rowBefore: true, rowAfter: false, justify: 'flex-end', align: 'flex-start' },
    { position: 'bottom', rowBefore: false, rowAfter: true, justify: 'center', align: 'flex-end' },
    { position: 'bottom-left', rowBefore: false, rowAfter: true, justify: 'flex-start', align: 'flex-end' },
    { position: 'bottom-right', rowBefore: false, rowAfter: true, justify: 'flex-end', align: 'flex-end' }
  ] as const

  it.each(cases)('$position 使用真实布局空间，按钮在图片之外或内部边界内', async (item) => {
    const wrapper = mountCurtain({
      props: { modelValue: true, width: 280, src: '/static/demo/curtain/black-mao-1.png', closePosition: item.position }
    })
    await settle()
    const content = wrapper.get('.wd-curtain__content')
    const imageWrap = wrapper.get('.wd-curtain__image-wrap')
    const rows = wrapper.findAll<HTMLElement>('.wd-curtain__close-row')

    if (item.rowBefore || item.rowAfter) {
      expect(rows).toHaveLength(1)
      const row = rows[0]
      expect(row.element.style.height).toBe('48px')
      expect(row.element.style.justifyContent).toBe(item.justify)
      expect(row.element.style.alignItems).toBe(item.align)
      expect(row.element.style.flexDirection).toBe('row')
      // 行与图片容器是兄弟节点，且行在图片之前或之后各占真实高度。
      expect(row.element.parentElement).toBe(content.element)
      const children = Array.from(content.element.children)
      if (item.rowBefore) expect(children.indexOf(row.element)).toBeLessThan(children.indexOf(imageWrap.element))
      else expect(children.indexOf(row.element)).toBeGreaterThan(children.indexOf(imageWrap.element))
      expect(wrapper.find('.wd-curtain__inset').exists()).toBe(false)
    } else {
      expect(rows).toHaveLength(0)
      const inset = wrapper.get<HTMLElement>('.wd-curtain__inset')
      expect(inset.element.style.position).toBe('absolute')
      expect(inset.element.style.top).toBe('16px')
      expect(inset.element.style.right).toBe('16px')
      expect(inset.element.parentElement).toBe(imageWrap.element)
    }

    // image 是叶子节点，关闭按钮不是它的子节点。
    const image = wrapper.get('.wd-curtain__image')
    expect(image.element.children).toHaveLength(0)
    expect(image.element.querySelector('.wd-curtain__close')).toBeNull()
    // 默认关闭按钮存在且是真实可点击节点。
    expect(wrapper.find('.wd-curtain__close').exists()).toBe(true)
  })

  it('customCloseStyle 与 customCloseClass 作用在实际图标节点', async () => {
    const wrapper = mountCurtain({
      props: {
        modelValue: true,
        closePosition: 'top',
        customCloseStyle: 'color:#00FF00;font-size:48px;',
        customCloseClass: 'demo-close-extra'
      }
    })
    await settle()
    const icon = wrapper.get<HTMLElement>('.wd-curtain__close')
    expect(icon.classes()).toContain('demo-close-extra')
    expect(icon.element.style.color).toBe('rgb(0, 255, 0)')
    const glyph = icon.get('.wd-icon__glyph').element as HTMLElement
    expect(glyph.style.color).toBe('rgb(0, 255, 0)')
    expect(glyph.style.fontSize).toBe('48px')
    expect((wrapper.get('.wd-curtain__close-row').element as HTMLElement).style.height).toBe('64px')
  })
})

describe('Curtain close 插槽', () => {
  it('自定义插槽替换默认按钮，不传作用域参数，也不自带关闭行为', async () => {
    const wrapper = mountCurtain({
      props: { modelValue: true },
      slots: {
        close: () => h('view', { class: 'custom-close' }, [h('text', { class: 'custom-close-text' }, '关闭')])
      }
    })
    await settle()
    expect(wrapper.find('.wd-curtain__close').exists()).toBe(false)
    expect(wrapper.get('.custom-close-text').text()).toBe('关闭')
    await wrapper.get('.custom-close').trigger('click')
    await settle()
    // 插槽没有 close 方法可调用，点击不会自动关闭。
    expect(curtainOf(wrapper).emitted('close')).toBeUndefined()
    expect(popupOf(wrapper).props('modelValue')).toBe(true)
  })
})

describe('Curtain 令牌消费', () => {
  it('图片圆角与关闭图标尺寸颜色来自已生成基础键', async () => {
    const wrapper = mountCurtain({ props: { modelValue: true, width: 280 } })
    await settle()
    const image = wrapper.get<HTMLElement>('.wd-curtain__image')
    expect(image.element.style.borderRadius).toBe('8px')
    const icon = wrapper.get<HTMLElement>('.wd-curtain__close')
    expect(icon.element.style.width).toBe('32px')
    expect(icon.element.style.height).toBe('32px')
    // x 的 wd-icon 把颜色放在字形节点，根节点只承载尺寸与自定义样式。
    expect(icon.get<HTMLElement>('.wd-icon__glyph').element.style.color).toBe('rgb(255, 255, 255)')
  })

  it('局部主题覆盖基础键后组件令牌同步变化', async () => {
    const wrapper = mountCurtain({
      props: { modelValue: true, width: 280, closePosition: 'top' },
      themeVars: { radiusLarge: '24px', spacingExtraLoose: '8px', n32: '40px' }
    })
    await settle()
    expect(wrapper.get<HTMLElement>('.wd-curtain__image').element.style.borderRadius).toBe('24px')
    expect(wrapper.get<HTMLElement>('.wd-curtain__close-row').element.style.height).toBe('48px')
    expect(wrapper.get<HTMLElement>('.wd-curtain__close').element.style.width).toBe('40px')
  })
})

describe('Curtain hideWhenClose 与 rootPortal', () => {
  it('hideWhenClose=true 离场后隐藏面板；false 时保留内容', async () => {
    const hidden = mountCurtain({ props: { modelValue: true } })
    await settle()
    await finish()
    await hidden.get('.wd-curtain__close').trigger('click')
    await settle()
    await finish()
    expect(hidden.getComponent(WdTransition).element.style.display).toBe('none')

    const kept = mountCurtain({ props: { modelValue: true, hideWhenClose: false } })
    await settle()
    await finish()
    await kept.get('.wd-curtain__close').trigger('click')
    await settle()
    await finish()
    expect(popupOf(kept).props('modelValue')).toBe(false)
    expect(kept.find('.wd-curtain__image').exists()).toBe(true)
    expect(kept.getComponent(WdTransition).element.style.display).not.toBe('none')
  })

  it('rootPortal 按平台进入页面宿主或原生根节点', async () => {
    const wrapper = mountCurtain({ props: { modelValue: true, rootPortal: true }, portal: true })
    await settle()
    await finish()
    const host = wrapper.get('.wd-portal-host').element
    const target = isWeixin ? wrapper.get('root-portal-stub').element : host
    expect(target.querySelector('.wd-curtain__content')).not.toBeNull()
    expect(wrapper.get('.wd-root-portal').element.parentElement).toBe(target)
  })
})
