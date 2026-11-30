import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdCheckbox from '../uni_modules/wot-ui-x/components/wd-checkbox/wd-checkbox.vue'
import WdCheckboxGroup from '../uni_modules/wot-ui-x/components/wd-checkbox-group/wd-checkbox-group.vue'

const refs = vi.hoisted(() => [] as Array<{ value: unknown }>)
vi.mock('vue', async (importOriginal) => {
  const vue = await importOriginal<typeof import('vue')>()
  return {
    ...vue,
    shallowRef(value: unknown) {
      const result = vue.shallowRef(value)
      if (vue.getCurrentInstance()?.type.name === 'wd-checkbox-group') refs.push(result)
      return result
    }
  }
})
afterEach(() => {
  refs.length = 0
  document.body.innerHTML = ''
})

describe('CheckboxGroup 自有引用清理', () => {
  it('卸载后释放已计算的子项顺序', async () => {
    const wrapper = mount(
      {
        components: { WdCheckbox, WdCheckboxGroup },
        template: '<wd-checkbox-group><wd-checkbox :name="1">一</wd-checkbox><wd-checkbox :name="2">二</wd-checkbox></wd-checkbox-group>'
      },
      { attachTo: document.body }
    )
    for (let index = 0; index < 12; index++) await nextTick()
    const order = refs.find(
      (value) => Array.isArray(value.value) && value.value.length === 2 && value.value.every((item) => typeof item === 'string')
    )
    expect(order).toBeDefined()
    wrapper.unmount()
    expect(order?.value).toEqual([])
  })
})
