import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { computed, nextTick } from 'vue'
import { Locale, useCurrentLang } from '../uni_modules/wot-ui-x/locale'
import enUS from '../uni_modules/wot-ui-x/locale/lang/en-US'
import { useTranslate } from '../uni_modules/wot-ui-x/composables/use-translate'
import WdInput from '../uni_modules/wot-ui-x/components/wd-input/wd-input.vue'
import WdPagination from '../uni_modules/wot-ui-x/components/wd-pagination/wd-pagination.vue'

enableAutoUnmount(afterEach)
afterEach(() => {
  Locale.add({ 'en-US': enUS })
  Locale.use('zh-CN')
})

describe('Wot UI X Locale', () => {
  it('切换已挂载组件的默认文案并保留显式属性和输入值', async () => {
    const input = mount(WdInput, { props: { modelValue: 'wot' } })
    const custom = mount(WdInput, { props: { placeholder: '自定义提示' } })
    const empty = mount(WdInput, { props: { placeholder: '' } })

    expect(input.get('input').attributes('placeholder')).toBe('请输入...')
    Locale.use('en-US', enUS)
    await nextTick()
    expect(useCurrentLang().value).toBe('en-US')
    expect(input.get('input').attributes('placeholder')).toBe('Please input information...')
    expect(input.get('input').element.value).toBe('wot')
    expect(custom.get('input').attributes('placeholder')).toBe('自定义提示')
    expect(empty.get('input').attributes('placeholder')).toBe('')

    Locale.use('zh-CN')
    await nextTick()
    expect(input.get('input').attributes('placeholder')).toBe('请输入...')
  })

  it('局部深度覆盖保留同一语言包的其他键和原始语言包', () => {
    Locale.use('en-US', enUS)
    const { translate } = useTranslate('calendar-view')
    const monday = computed(() => translate('weeks.mon'))
    const range = computed(() => translate('rangePrompt', 3))
    expect(monday.value).toBe('Mon')
    expect(range.value).toBe('The number of selected days cannot exceed 3 days')

    Locale.add({
      'en-US': {
        calendarView: { weeks: { mon: 'Monday' }, rangePrompt: (days: number) => `Pick up to ${days} days` }
      }
    })
    expect(monday.value).toBe('Monday')
    expect(range.value).toBe('Pick up to 3 days')
    expect(translate('weeks.tue')).toBe('Tue')
    expect(useTranslate('search').translate('cancel')).toBe('Cancel')
    expect(enUS.calendarView.weeks.mon).toBe('Mon')

    Locale.use('zh-CN')
    Locale.use('en-US')
    expect(monday.value).toBe('Monday')
  })

  it('忽略未定义的局部覆盖，但保留显式空文案和格式化函数', () => {
    Locale.use('wot-override-test', { example: { preserve: 'old', clear: 'old', format: (value: number) => String(value) } })
    const override = { example: { preserve: undefined, clear: '' } } as unknown as NonNullable<ReturnType<typeof Locale.messages>>
    Locale.add({ 'wot-override-test': override })

    const { translate } = useTranslate('example')
    expect(translate('preserve')).toBe('old')
    expect(translate('clear')).toBe('')
    expect(translate('format', 12)).toBe('12')
  })

  it('注册当前缺失的语言及文案时刷新响应式读取', () => {
    const { translate } = useTranslate('input')
    const placeholder = computed(() => translate('placeholder'))
    Locale.use('wot-test')
    expect(Locale.messages()).toBeUndefined()
    expect(placeholder.value).toBe('input.placeholder')

    Locale.add({ 'wot-test': { input: { other: 'Other' } } })
    expect(placeholder.value).toBe('input.placeholder')
    Locale.add({ 'wot-test': { input: { placeholder: 'Ready' } } })
    expect(placeholder.value).toBe('Ready')
  })

  it('分页组件使用当前语言的格式化函数', async () => {
    Locale.use('en-US', enUS)
    const pagination = mount(WdPagination, { props: { modelValue: 1, total: 30, showMessage: true } })
    expect(pagination.text()).toContain('Total: 30')

    Locale.add({ 'en-US': { pagination: { total: (total: number) => `${total} items` } } })
    await nextTick()
    expect(pagination.text()).toContain('30 items')
  })
})
