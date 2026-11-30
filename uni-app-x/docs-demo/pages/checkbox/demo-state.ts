import { ref, type Ref } from 'vue'
import type { CheckboxGroupInstance, CheckboxGroupToggleAllOptions } from '../../uni_modules/wot-ui-x/components/wd-checkbox-group/types'

/** 旧 zh-CN `duo-xuan-duo-xuan...` 文案：15 个“多选”。 */
export const CHECKBOX_LONG_TEXT = '多选'.repeat(15)

/**
 * Checkbox 演示页状态。
 * 初值、共享关系与旧 src/subPages/checkbox/Index.vue 一一对应：
 * 多数值为 [1]，value11=[1,2]，value15=[]，standalone=false，standaloneTrueValue='no'，
 * check=false 且 indeterminate=true；value14 由 Cell 行点击直接修改页面数组（不伪造组件 change）。
 */
export interface CheckboxDemo {
  value1: Ref<number[]>
  value2: Ref<number[]>
  value4: Ref<number[]>
  value5: Ref<number[]>
  value6: Ref<number[]>
  value7: Ref<number[]>
  value8: Ref<number[]>
  value9: Ref<number[]>
  value10: Ref<number[]>
  value11: Ref<number[]>
  value12: Ref<number[]>
  value13: Ref<number[]>
  value14: Ref<number[]>
  value15: Ref<number[]>
  standaloneCheck: Ref<boolean>
  standaloneTrueValue: Ref<string>
  check: Ref<boolean>
  indeterminate: Ref<boolean>
  groupRef: Ref<CheckboxGroupInstance | null>
  longText: string
  /** Cell 行点击：直接改页面数组，与旧 Demo 的 toggle 相同。 */
  toggleCell: (value: number) => void
  /** 半选示例点击后取消半选。 */
  handleIndeterminateChange: () => void
  /** 五个按钮共用入口；ref 尚未就绪时不做任何事。 */
  toggleAll: (options?: CheckboxGroupToggleAllOptions) => void
}

export function createCheckboxDemo(): CheckboxDemo {
  const value1 = ref<number[]>([1])
  const value2 = ref<number[]>([1])
  const value4 = ref<number[]>([1])
  const value5 = ref<number[]>([1])
  const value6 = ref<number[]>([1])
  const value7 = ref<number[]>([1])
  const value8 = ref<number[]>([1])
  const value9 = ref<number[]>([1])
  const value10 = ref<number[]>([1])
  const value11 = ref<number[]>([1, 2])
  const value12 = ref<number[]>([1])
  const value13 = ref<number[]>([1])
  const value14 = ref<number[]>([1])
  const value15 = ref<number[]>([])
  const standaloneCheck = ref<boolean>(false)
  const standaloneTrueValue = ref<string>('no')
  const check = ref<boolean>(false)
  const indeterminate = ref<boolean>(true)
  const groupRef = ref<CheckboxGroupInstance | null>(null)

  function toggleCell(value: number) {
    const index = value14.value.indexOf(value)
    if (index > -1) {
      value14.value.splice(index, 1)
    } else {
      value14.value.push(value)
    }
  }

  function handleIndeterminateChange() {
    indeterminate.value = false
  }

  function toggleAll(options?: CheckboxGroupToggleAllOptions) {
    groupRef.value?.toggleAll(options)
  }

  return {
    value1,
    value2,
    value4,
    value5,
    value6,
    value7,
    value8,
    value9,
    value10,
    value11,
    value12,
    value13,
    value14,
    value15,
    standaloneCheck,
    standaloneTrueValue,
    check,
    indeterminate,
    groupRef,
    longText: CHECKBOX_LONG_TEXT,
    toggleCell,
    handleIndeterminateChange,
    toggleAll
  }
}
