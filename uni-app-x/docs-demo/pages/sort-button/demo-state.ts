import { ref, type Ref } from 'vue'
import type { SortButtonChangeDetail, SortButtonValue } from '../../uni_modules/wot-ui-x/components/wd-sort-button/types'

/** 旧 Demo 的 `$t('jia-ge')` 文案在当前 x 页直接固定为中文。 */
export const SORT_BUTTON_PRICE = '价格'

/** 诊断用长标题：验证 nowrap 下划线与 48px 点击区不被裁切。 */
export const SORT_BUTTON_LONG_TITLE = '超长价格标题用于验证下划线与点击区不会被裁切-价格'

/** 页面局部主题覆盖：只替换主色，验证组件消费的是可覆盖令牌而不是硬编码颜色。 */
export const SORT_BUTTON_LOCAL_THEME_VARS = { primary6: '#7C3AED' }

export interface SortButtonDemo {
  value1: Ref<SortButtonValue>
  value2: Ref<SortButtonValue>
  value3: Ref<SortButtonValue>
  value4: Ref<SortButtonValue>
  bothValue: Ref<SortButtonValue>
  externalValue: Ref<SortButtonValue>
  rejectedValue: Ref<SortButtonValue>
  rejectedNext: Ref<string>
  rejectCount: Ref<number>
  longValue: Ref<SortButtonValue>
  darkValue: Ref<SortButtonValue>
  themedValue: Ref<SortButtonValue>
  lastChange: Ref<string>
  recordChange: (detail: SortButtonChangeDetail) => void
  handleRejectUpdate: (value: SortButtonValue) => void
  resetExternal: () => void
}

/**
 * 复刻旧 src/subPages/sortButton/Index.vue：
 * 四个正式示例初值都是 0，价格文案一致；诊断示例排在正式示例之后，不改变旧布局。
 */
export function createSortButtonDemo(): SortButtonDemo {
  const value1 = ref<SortButtonValue>(0)
  const value2 = ref<SortButtonValue>(0)
  const value3 = ref<SortButtonValue>(0)
  const value4 = ref<SortButtonValue>(0)
  const bothValue = ref<SortButtonValue>(0)
  const externalValue = ref<SortButtonValue>(0)
  const rejectedValue = ref<SortButtonValue>(0)
  const rejectedNext = ref('暂无')
  const rejectCount = ref(0)
  const longValue = ref<SortButtonValue>(1)
  const darkValue = ref<SortButtonValue>(1)
  const themedValue = ref<SortButtonValue>(-1)
  const lastChange = ref('暂无')

  /** 保留旧 Demo 的 console.log，同时把值写到页面面板，便于三端核对事件顺序。 */
  const recordChange = ({ value }: SortButtonChangeDetail) => {
    console.log(value)
    lastChange.value = String(value)
  }

  /** 父级拒绝更新：只记录请求，不回写 rejectedValue，验证组件仍完全受控。 */
  const handleRejectUpdate = (value: SortButtonValue) => {
    rejectCount.value += 1
    rejectedNext.value = String(value)
  }

  const resetExternal = () => {
    externalValue.value = 0
  }

  return {
    value1,
    value2,
    value3,
    value4,
    bothValue,
    externalValue,
    rejectedValue,
    rejectedNext,
    rejectCount,
    longValue,
    darkValue,
    themedValue,
    lastChange,
    recordChange,
    handleRejectUpdate,
    resetExternal
  }
}
