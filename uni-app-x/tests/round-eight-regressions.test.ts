import { describe, it, expect, afterEach } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { h, nextTick, ref } from 'vue'
import Collapse from '../uni_modules/wot-ui-x/components/wd-collapse/wd-collapse.vue'
import Item from '../uni_modules/wot-ui-x/components/wd-collapse-item/wd-collapse-item.vue'
import Sidebar from '../uni_modules/wot-ui-x/components/wd-sidebar/wd-sidebar.vue'
import SideItem from '../uni_modules/wot-ui-x/components/wd-sidebar-item/wd-sidebar-item.vue'
enableAutoUnmount(afterEach)
async function flush() {
  for (let i = 0; i < 10; i++) await nextTick()
}
function deferred() {
  let resolve!: (v: boolean) => void
  const promise = new Promise<boolean>((r) => (resolve = r))
  return { promise, resolve }
}
describe('round8 review regression', () => {
  it('collapse invalidates a pending hook when the parent changes other selection', async () => {
    const pending = deferred()
    const wrapper = mount(Collapse, {
      props: { modelValue: [] as string[] },
      slots: { default: () => h(Item, { name: 'a', beforeExpend: () => pending.promise }) }
    })
    await flush()
    await wrapper.find('.wd-collapse-item__header').trigger('click')
    await wrapper.setProps({ modelValue: ['b'] })
    pending.resolve(true)
    await flush()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
  it('collapse invalidates a pending hook when disabled changes', async () => {
    const pending = deferred()
    const disabled = ref(false)
    const wrapper = mount(Collapse, {
      slots: { default: () => h(Item, { name: 'a', disabled: disabled.value, beforeExpend: () => pending.promise }) }
    })
    await flush()
    await wrapper.find('.wd-collapse-item__header').trigger('click')
    disabled.value = true
    await flush()
    pending.resolve(true)
    await flush()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
  it('sidebar invalidates a pending hook after parent model changes away and back', async () => {
    const pending = deferred()
    const wrapper = mount(Sidebar, {
      props: { modelValue: 0, beforeChange: () => pending.promise },
      slots: { default: () => h(SideItem, { value: 1, label: 'one' }) },
      global: { config: { warnHandler: () => {} } }
    })
    await flush()
    await wrapper.find('.wd-sidebar-item').trigger('click')
    await wrapper.setProps({ modelValue: 2 })
    await wrapper.setProps({ modelValue: 0 })
    pending.resolve(true)
    await flush()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('round8 generated tokens are consumed', () => {
  it('local component overrides reach rendered elements and nested pagination icons', async () => {
    const { default: Provider } = await import('../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue')
    const { default: Pagination } = await import('../uni_modules/wot-ui-x/components/wd-pagination/wd-pagination.vue')
    const wrapper = mount(Provider, {
      props: {
        themeVars: {
          collapseItemTitleColor: '#123456',
          collapseItemBodyPadding: '3px 5px 7px 9px',
          sidebarWidth: '130px',
          sidebarItemPadding: '1px 2px 3px 4px',
          sidebarItemColorActive: '#123456',
          paginationIconSize: '28px',
          paginationSizeSeparatorMargin: '1px 2px 3px 4px'
        }
      },
      slots: {
        default: () => [
          h(Collapse, { modelValue: ['a'] }, { default: () => h(Item, { name: 'a', title: 'A' }, () => 'body') }),
          h(Sidebar, { modelValue: 0 }, { default: () => h(SideItem, { value: 0, label: 'zero' }) }),
          h(Pagination, { modelValue: 1, total: 20, showIcon: true })
        ]
      }
    })
    await flush()
    const style = (selector: string) => (wrapper.get(selector).element as HTMLElement).style
    expect(style('.wd-collapse-item__title').color).toBe('rgb(18, 52, 86)')
    expect(style('.wd-collapse-item__body').padding).toBe('3px 5px 7px 9px')
    expect(style('.wd-sidebar').width).toBe('130px')
    expect(style('.wd-sidebar-item__content').padding).toBe('1px 2px 3px 4px')
    expect(style('.wd-sidebar-item__label').color).toBe('rgb(18, 52, 86)')
    expect(style('.wd-pagination .wd-icon').width).toBe('28px')
    expect(style('.wd-pagination__separator').margin).toBe('1px 2px 3px 4px')
  })
})
