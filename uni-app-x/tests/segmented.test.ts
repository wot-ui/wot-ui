import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdSegmented from '../uni_modules/wot-ui-x/components/wd-segmented/wd-segmented.vue'
import type { SegmentedOption } from '../uni_modules/wot-ui-x/components/wd-segmented/types'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

const tokens = resolveTheme()
const list = ['评论', '点赞', '贡献', '打赏']

const measure = {
  widths: [80, 120, 100, 90] as number[],
  fail: false,
  throwQuery: false,
  queries: 0,
  vibrate: vi.fn()
}

function stubUni(options: { omitVibrate?: boolean; vibrateShort?: unknown } = {}) {
  const host: Record<string, unknown> = {
    createSelectorQuery() {
      measure.queries++
      const indexes: number[] = []
      const query = {
        in() {
          return query
        },
        select(selector: string) {
          const matched = /-item-(\d+)$/.exec(selector)
          indexes.push(matched ? Number(matched[1]) : -1)
          return { boundingClientRect: () => query }
        },
        exec(callback: (value: unknown) => void) {
          if (measure.throwQuery) throw new Error('query failed')
          const value = measure.fail
            ? null
            : indexes.map((index) => {
                const width = measure.widths[index]
                return typeof width === 'number' ? { left: index * 100, top: 0, width, height: 40 } : null
              })
          callback(value)
        }
      }
      return query
    }
  }
  if (!options.omitVibrate) host.vibrateShort = options.vibrateShort ?? measure.vibrate
  vi.stubGlobal('uni', host)
}

beforeEach(() => {
  measure.widths = [80, 120, 100, 90]
  measure.fail = false
  measure.throwQuery = false
  measure.queries = 0
  measure.vibrate = vi.fn()
  stubUni()
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function flush() {
  for (let index = 0; index < 12; index++) await nextTick()
}

function mountSegmented(props: Record<string, unknown> = {}) {
  return mount(WdSegmented, { props: { value: '评论', options: list, ...props } })
}

function itemsOf(wrapper: ReturnType<typeof mountSegmented>) {
  return wrapper.findAll('.wd-segmented__item')
}

describe('Segmented 点击与受控值', () => {
  it('点击依次触发 update:value、change、click，并立即给出内部选中反馈', async () => {
    const wrapper = mountSegmented()
    await flush()
    const items = itemsOf(wrapper)
    await items[1].trigger('click')

    expect(Object.keys(wrapper.emitted())).toEqual(['update:value', 'change', 'click'])
    expect(wrapper.emitted('update:value')).toEqual([['点赞']])
    expect(wrapper.emitted('change')).toEqual([[{ value: '点赞' }]])
    expect(wrapper.emitted('click')).toEqual([[{ value: '点赞' }]])
    expect(itemsOf(wrapper)[1].classes()).toContain('is-active')
    expect(wrapper.find('.wd-segmented__item.is-active').text()).toBe('点赞')
  })

  it('v-model:value 命名可直接回写父级选中值', async () => {
    const current = ref('评论')
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(WdSegmented, {
              value: current.value,
              options: list,
              'onUpdate:value': (value: string | number) => {
                current.value = String(value)
              }
            })
        }
      })
    )
    await flush()
    await wrapper.findAll('.wd-segmented__item')[2].trigger('click')
    await nextTick()
    expect(current.value).toBe('贡献')
  })

  it('同页多个实例使用不同的内部节点 id', async () => {
    const first = mountSegmented()
    const second = mountSegmented()
    await flush()
    expect(itemsOf(first)[0].attributes('id')).not.toBe(itemsOf(second)[0].attributes('id'))
  })

  it('对象选项把完整对象（含 payload）交给 change 与 click', async () => {
    const options: SegmentedOption[] = [
      { value: 'a', payload: { id: 1, nested: { ok: true } } },
      { value: 'b', payload: { id: 2 } }
    ]
    const wrapper = mountSegmented({ value: 'a', options })
    await flush()
    await itemsOf(wrapper)[1].trigger('click')

    expect(wrapper.emitted('update:value')).toEqual([['b']])
    expect((wrapper.emitted('change') as unknown[][])[0][0]).toBe(options[1])
    expect((wrapper.emitted('click') as unknown[][])[0][0]).toBe(options[1])
  })

  it('点击已选项只触发 click，不触发 update:value 或 change', async () => {
    const wrapper = mountSegmented()
    await flush()
    await itemsOf(wrapper)[0].trigger('click')

    expect(wrapper.emitted('update:value')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('click')).toEqual([[{ value: '评论' }]])
  })

  it('字符串与数字严格比较，1 与 "1" 不混同', async () => {
    const wrapper = mountSegmented({ value: 1, options: [1, '1', 2] })
    await flush()
    expect(itemsOf(wrapper)[0].classes()).toContain('is-active')

    await itemsOf(wrapper)[1].trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([['1']])
    expect(itemsOf(wrapper)[1].classes()).toContain('is-active')

    const external = mountSegmented({ value: 1, options: [1, '1', 2] })
    await flush()
    await external.setProps({ value: '1' })
    expect(itemsOf(external)[1].classes()).toContain('is-active')
    expect(external.emitted('click')).toBeUndefined()
  })

  it('外部 value 更新只更新定位，不触发 click/change/update:value', async () => {
    const wrapper = mountSegmented()
    await flush()
    await wrapper.setProps({ value: '贡献' })

    expect(wrapper.find('.wd-segmented__item.is-active').text()).toBe('贡献')
    expect(wrapper.emitted('update:value')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('click')).toBeUndefined()
  })

  it('初始化 value 未匹配时明确回退第一项并请求一次 update/change，无 click', async () => {
    const wrapper = mountSegmented({ value: '详情' })
    await flush()

    expect(wrapper.emitted('update:value')).toEqual([['评论']])
    expect(wrapper.emitted('change')).toEqual([[{ value: '评论' }]])
    expect(wrapper.emitted('click')).toBeUndefined()
    expect(wrapper.find('.wd-segmented__item.is-active').text()).toBe('评论')
  })

  it('父级不回写时不重复请求回写，也不形成事件循环', async () => {
    const wrapper = mountSegmented({ value: '详情' })
    await flush()
    for (let index = 0; index < 6; index++) await nextTick()
    expect(wrapper.emitted('update:value')).toEqual([['评论']])

    await itemsOf(wrapper)[1].trigger('click')
    await flush()
    expect(wrapper.emitted('update:value')).toEqual([['评论'], ['点赞']])
    for (let index = 0; index < 6; index++) await nextTick()
    expect(wrapper.emitted('update:value')).toHaveLength(2)
  })
})

describe('Segmented 禁用与主题', () => {
  it('全局禁用时所有选项带禁用态，点击不派发事件', async () => {
    const wrapper = mountSegmented({ disabled: true })
    await flush()
    expect(itemsOf(wrapper).every((item) => item.classes().includes('is-disabled'))).toBe(true)
    expect(wrapper.find('.wd-segmented__slider').classes()).toContain('is-disabled')

    await itemsOf(wrapper)[1].trigger('click')
    expect(wrapper.emitted('update:value')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('click')).toBeUndefined()
  })

  it('单项禁用只阻止自身点击，其他项仍可切换', async () => {
    const options: SegmentedOption[] = [{ value: 'a' }, { value: 'b', disabled: true }, { value: 'c' }]
    const wrapper = mountSegmented({ value: 'a', options })
    await flush()
    expect(itemsOf(wrapper)[1].classes()).toContain('is-disabled')

    await itemsOf(wrapper)[1].trigger('click')
    expect(wrapper.emitted()).toEqual({})

    await itemsOf(wrapper)[2].trigger('click')
    expect(wrapper.emitted('update:value')).toEqual([['c']])
    expect(wrapper.emitted('click')).toEqual([[{ value: 'c' }]])
  })

  it('activeDisabled 跟随当前选中项，不受第一项禁用污染', async () => {
    const options: SegmentedOption[] = [{ value: '李雷', disabled: true }, { value: '韩梅梅' }, { value: '林涛', disabled: true }]
    const activeSecond = mountSegmented({ value: '韩梅梅', options })
    await flush()
    expect(activeSecond.find('.wd-segmented__item.is-active').text()).toBe('韩梅梅')
    expect(activeSecond.find('.wd-segmented__slider').classes()).not.toContain('is-disabled')

    const activeDisabled = mountSegmented({ value: '李雷', options })
    await flush()
    expect(activeDisabled.find('.wd-segmented__slider').classes()).toContain('is-disabled')
  })

  it('outline 不渲染滑块、不发起测量；切回 card 重新测量', async () => {
    const wrapper = mountSegmented({ theme: 'outline' })
    await flush()
    expect(wrapper.classes()).toContain('wd-segmented--outline')
    expect(wrapper.find('.wd-segmented__slider').exists()).toBe(false)
    expect(measure.queries).toBe(0)
    expect(itemsOf(wrapper)[0].attributes('style')).toContain(tokens['padding-extra-tight'])

    await wrapper.setProps({ theme: 'card' })
    await flush()
    expect(wrapper.find('.wd-segmented__slider').exists()).toBe(true)
    expect(measure.queries).toBeGreaterThan(0)
  })
})

describe('Segmented 空数组与动态选项', () => {
  it('空数组显示为空、不派发 undefined、不测量；恢复后按有效值定位', async () => {
    const wrapper = mountSegmented({ value: '评论', options: [] })
    await flush()
    expect(itemsOf(wrapper)).toHaveLength(0)
    expect(wrapper.emitted('update:value')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(measure.queries).toBe(0)
    expect(wrapper.find('.wd-segmented__slider').attributes('style') || '').not.toMatch(/NaN|undefined/)

    await wrapper.setProps({ options: list })
    await flush()
    expect(itemsOf(wrapper)).toHaveLength(4)
    expect(wrapper.emitted('update:value')).toBeUndefined()
    expect(measure.queries).toBeGreaterThan(0)
  })

  it('空数组时外部 value 变化不振动', async () => {
    const wrapper = mountSegmented({ value: 'x', options: [], vibrateShort: true })
    await flush()
    await wrapper.setProps({ value: 'y' })
    expect(measure.vibrate).not.toHaveBeenCalled()
  })

  it('删除当前选中项后回退第一项并请求 update/change，无 click', async () => {
    const wrapper = mountSegmented({ value: '点赞' })
    await flush()
    await wrapper.setProps({ options: ['评论', '贡献', '打赏'] })
    await flush()

    expect(wrapper.emitted('update:value')).toEqual([['评论']])
    expect(wrapper.emitted('change')).toEqual([[{ value: '评论' }]])
    expect(wrapper.emitted('click')).toBeUndefined()
    expect(wrapper.find('.wd-segmented__item.is-active').text()).toBe('评论')
  })

  it('重排或删除非当前项时按值重新定位，不重复派发 update/change', async () => {
    const wrapper = mountSegmented({ value: '贡献' })
    await flush()
    await wrapper.setProps({ options: ['打赏', '评论', '贡献', '点赞'] })
    await flush()
    expect(wrapper.find('.wd-segmented__item.is-active').text()).toBe('贡献')
    expect(wrapper.emitted('update:value')).toBeUndefined()

    await wrapper.setProps({ options: ['打赏', '贡献', '点赞'] })
    await flush()
    expect(wrapper.find('.wd-segmented__item.is-active').text()).toBe('贡献')
    expect(wrapper.emitted('update:value')).toBeUndefined()
  })

  it('重复值按 findIndex 首项匹配；点击重复值只改内部瞬时选中', async () => {
    const wrapper = mountSegmented({ value: 'a', options: ['a', 'a', 'b'] })
    await flush()
    expect(itemsOf(wrapper)[0].classes()).toContain('is-active')

    await itemsOf(wrapper)[1].trigger('click')
    expect(wrapper.emitted('update:value')).toBeUndefined()
    expect(itemsOf(wrapper)[1].classes()).toContain('is-active')
    expect(itemsOf(wrapper)[0].classes()).not.toContain('is-active')

    // 相同 props.value 不触发 watch，内部瞬时选中保持第二项；值变化后重新按首项匹配。
    await wrapper.setProps({ value: 'a' })
    expect(itemsOf(wrapper)[1].classes()).toContain('is-active')
    await wrapper.setProps({ value: 'b' })
    await wrapper.setProps({ value: 'a' })
    expect(itemsOf(wrapper)[0].classes()).toContain('is-active')
  })
})

describe('Segmented 插槽、样式与振动', () => {
  it('label 插槽对对象选项原样传对象，对原始值包为 { value }', async () => {
    const options: SegmentedOption[] = [
      { value: 'a', payload: { id: 7 } },
      { value: 'b', payload: { id: 8 } }
    ]
    const objectWrapper = mount(WdSegmented, {
      props: { value: 'a', options },
      slots: {
        label: (params: { option: SegmentedOption }) => h('text', { class: 'custom-label' }, `${params.option.value}-${params.option.payload.id}`)
      }
    })
    expect(objectWrapper.findAll('.custom-label').map((item) => item.text())).toEqual(['a-7', 'b-8'])

    const rawWrapper = mount(WdSegmented, {
      props: { value: 'x', options: ['x', 'y'] },
      slots: {
        label: (params: { option: SegmentedOption }) => h('text', { class: 'custom-label' }, String(params.option.value))
      }
    })
    expect(rawWrapper.findAll('.custom-label').map((item) => item.text())).toEqual(['x', 'y'])
  })

  it('customClass 落在根节点，customStyle 最后覆盖令牌样式', async () => {
    const wrapper = mountSegmented({ customClass: 'page-segmented__custom', customStyle: 'padding:0px;' })
    await flush()
    expect(wrapper.classes()).toContain('page-segmented__custom')
    expect(wrapper.element.style.padding).toBe('0px')
  })

  it('振动只由 value 变化触发：挂载不震、父级未回写不震、外部回写才震', async () => {
    const wrapper = mountSegmented({ value: '评论', vibrateShort: true })
    await flush()
    expect(measure.vibrate).not.toHaveBeenCalled()

    await itemsOf(wrapper)[1].trigger('click')
    expect(measure.vibrate).not.toHaveBeenCalled()

    await wrapper.setProps({ value: '点赞' })
    expect(measure.vibrate).toHaveBeenCalledTimes(1)
    await wrapper.setProps({ value: '贡献' })
    expect(measure.vibrate).toHaveBeenCalledTimes(2)
  })

  it('vibrateShort 默认关闭时不调用振动 API', async () => {
    const wrapper = mountSegmented()
    await flush()
    await wrapper.setProps({ value: '点赞' })
    expect(measure.vibrate).not.toHaveBeenCalled()
  })

  it('振动 API 缺失、同步异常或 fail 回调都不阻断选择', async () => {
    const cases: { omitVibrate?: boolean; vibrateShort?: unknown }[] = [
      { omitVibrate: true },
      {
        vibrateShort: () => {
          throw new Error('vibrate failed')
        }
      },
      { vibrateShort: (options: { fail?: (error?: unknown) => void }) => options?.fail?.({ errMsg: 'fail' }) }
    ]
    for (const options of cases) {
      stubUni(options)
      const wrapper = mountSegmented({ value: '评论', vibrateShort: true })
      await flush()
      await wrapper.setProps({ value: '点赞' })
      expect(wrapper.find('.wd-segmented__item.is-active').text()).toBe('点赞')
      wrapper.unmount()
    }
  })
})
