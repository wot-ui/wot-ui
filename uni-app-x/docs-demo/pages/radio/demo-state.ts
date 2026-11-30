import { ref, type Ref } from 'vue'
import type { RadioValue } from '../../uni_modules/wot-ui-x/components/wd-radio/types'

/** 一次 change 事件的内存记录，替代旧 Demo 的 console.log。 */
export interface RadioChangeRecord {
  source: string
  value: RadioValue | null
}

/** RadioGroup change 的事件载荷；allowUncheck 取消后 value 为 null。 */
export interface RadioChangePayload {
  value: RadioValue | null
}

export interface RadioDemo {
  valueBasic: Ref<number>
  valueButton: Ref<number>
  valueDisabled: Ref<number>
  valueReadonly: Ref<number>
  valueAllowUncheck: Ref<number | null>
  valuePlacement: Ref<number>
  valuePlacementRight: Ref<number>
  valueCheckedColor: Ref<number>
  valueCheckedColorDot: Ref<number>
  valueUnchecked: Ref<number>
  valuePriority: Ref<number>
  valueCell: Ref<number>
  valueCustom: Ref<number>
  valueHorizontal: Ref<number>
  valueHorizontalDot: Ref<number>
  valueHorizontalSquare: Ref<number>
  changes: Ref<RadioChangeRecord[]>
  handleChange: (source: string, payload: RadioChangePayload) => void
}

/** 初值与旧 src/subPages/radio/Index.vue 逐一对应，16 个绑定值全部从 1 开始。 */
export function createRadioDemo(): RadioDemo {
  const valueBasic = ref(1)
  const valueButton = ref(1)
  const valueDisabled = ref(1)
  const valueReadonly = ref(1)
  const valueAllowUncheck = ref<number | null>(1)
  const valuePlacement = ref(1)
  const valuePlacementRight = ref(1)
  const valueCheckedColor = ref(1)
  const valueCheckedColorDot = ref(1)
  const valueUnchecked = ref(1)
  const valuePriority = ref(1)
  const valueCell = ref(1)
  const valueCustom = ref(1)
  const valueHorizontal = ref(1)
  const valueHorizontalDot = ref(1)
  const valueHorizontalSquare = ref(1)
  const changes = ref<RadioChangeRecord[]>([])

  function handleChange(source: string, payload: RadioChangePayload) {
    changes.value.push({ source, value: payload.value })
  }

  return {
    valueBasic,
    valueButton,
    valueDisabled,
    valueReadonly,
    valueAllowUncheck,
    valuePlacement,
    valuePlacementRight,
    valueCheckedColor,
    valueCheckedColorDot,
    valueUnchecked,
    valuePriority,
    valueCell,
    valueCustom,
    valueHorizontal,
    valueHorizontalDot,
    valueHorizontalSquare,
    changes,
    handleChange
  }
}
