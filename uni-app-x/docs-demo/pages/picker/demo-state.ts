import { ref, type Ref } from 'vue'
import type { PickerConfirmPayload } from '../../uni_modules/wot-ui-x/components/wd-picker/types'
import type { PickerColumns, PickerOption, PickerValue } from '../../uni_modules/wot-ui-x/components/wd-picker-view/types'

/** 旧 Demo 首个选项即为超长文本，用于验证单列省略与滚动宽度。 */
export const PICKER_LONG_OPTION = '选项1'.repeat(13)

export const PICKER_SINGLE_OPTIONS: PickerValue[] = [PICKER_LONG_OPTION, '选项2', '选项3', '选项4', '选项5', '选项6', '选项7']

export const PICKER_TITLE_OPTIONS: PickerValue[] = ['选项1', '选项2', '选项3', '选项4', '选项5', '选项6', '选项7']

export const PICKER_UNIVERSITIES: PickerValue[] = ['中山大学', '中南大学', '华南理工大学']
export const PICKER_MAJORS: PickerValue[] = ['计算机科学与技术', '软件工程', '通信工程', '法学', '经济学']

/** 旧 Demo 的北京/广东三级联动数据，逐项复制，不运行时引用旧 src。 */
export const PICKER_CASCADE_COLUMNS: PickerColumns = [
  {
    label: '北京',
    value: '110000',
    children: [
      {
        label: '北京',
        value: '110100',
        children: [
          { label: '东城区', value: '110101' },
          { label: '西城区', value: '110102' },
          { label: '朝阳区', value: '110105' },
          { label: '丰台区', value: '110106' },
          { label: '石景山区', value: '110107' }
        ]
      }
    ]
  },
  {
    label: '广东省',
    value: '440000',
    children: [
      {
        label: '广州市',
        value: '440100',
        children: [
          { label: '荔湾区', value: '440103' },
          { label: '越秀区', value: '440104' },
          { label: '海珠区', value: '440105' }
        ]
      },
      {
        label: '韶关市',
        value: '440200',
        children: [{ label: '武江区', value: '440203' }]
      },
      {
        label: '深圳市',
        value: '440300',
        children: [
          { label: '罗湖区', value: '440303' },
          { label: '福田区', value: '440304' }
        ]
      },
      {
        label: '珠海市',
        value: '440400',
        children: [
          { label: '香洲区', value: '440402' },
          { label: '斗门区', value: '440403' },
          { label: '金湾区', value: '440404' }
        ]
      },
      {
        label: '汕头市',
        value: '440500',
        children: [
          { label: '龙湖区', value: '440507' },
          { label: '金平区', value: '440511' }
        ]
      }
    ]
  }
]

/** 旧 Demo 中会被 beforeConfirm 拒绝的选项。 */
export const PICKER_CONFIRM_BLOCKED_LABELS = ['选项2', '选项3']
/** 旧 Demo 固定 2 秒的校验等待。 */
export const PICKER_BEFORE_CONFIRM_DELAY = 2000

/** 与旧 Demo 相同的展示格式化：多列用 `-` 连接。 */
export function formatPickerSelectedItems(items: PickerOption[]): string {
  return items.map((item) => item.label).join('-')
}

/** 用于测试与页面共用的校验判定：首列选项 2/3 不通过。 */
export function isPickerBeforeConfirmRejected(value: PickerValue[]): boolean {
  return value.length > 0 && PICKER_CONFIRM_BLOCKED_LABELS.indexOf(String(value[0])) > -1
}

function options(list: PickerValue[]): PickerOption[] {
  return list.map((value) => ({ value, label: value }))
}

export interface PickerDemoState {
  show0: Ref<boolean>
  show4: Ref<boolean>
  show5: Ref<boolean>
  show6: Ref<boolean>
  show7: Ref<boolean>
  show9: Ref<boolean>
  show13: Ref<boolean>
  show14: Ref<boolean>
  columns0: PickerColumns
  value0: Ref<PickerValue[]>
  columns4: PickerColumns
  value4: Ref<PickerValue[]>
  displayValue4: Ref<string>
  cascadeColumns: PickerColumns
  value5: Ref<PickerValue[]>
  displayValue5: Ref<string>
  columns6: PickerColumns
  value6: Ref<PickerValue[]>
  displayValue6: Ref<string>
  columns7: PickerColumns
  value9: Ref<PickerValue[]>
  value13: Ref<PickerValue[]>
  value14: Ref<PickerValue[]>
  value7: Ref<PickerValue[]>
  handleConfirm4: (payload: PickerConfirmPayload) => void
  handleConfirm5: (payload: PickerConfirmPayload) => void
  handleConfirm6: (payload: PickerConfirmPayload) => void
}

/** 旧 src/subPages/picker/Index.vue 的八个示例状态与初值。 */
export function createPickerDemo(): PickerDemoState {
  const show0 = ref(false)
  const show4 = ref(false)
  const show5 = ref(false)
  const show6 = ref(false)
  const show7 = ref(false)
  const show9 = ref(false)
  const show13 = ref(false)
  const show14 = ref(false)

  const columns0 = options(PICKER_SINGLE_OPTIONS)
  const value0 = ref<PickerValue[]>([])

  const columns4: PickerColumns = [options(PICKER_UNIVERSITIES), options(PICKER_MAJORS)]
  const value4 = ref<PickerValue[]>([])
  const displayValue4 = ref('')

  const value5 = ref<PickerValue[]>(['110000', '110100', '110102'])
  const displayValue5 = ref('北京 - 北京 - 西城区')

  const columns6: PickerColumns = [options(PICKER_UNIVERSITIES), options(PICKER_MAJORS)]
  const value6 = ref<PickerValue[]>(['中南大学', '软件工程'])
  const displayValue6 = ref('中南大学-软件工程')

  const columns7 = options(PICKER_TITLE_OPTIONS)
  const value9 = ref<PickerValue[]>(['选项1'])

  const value13 = ref<PickerValue[]>(['选项3'])
  const value14 = ref<PickerValue[]>(['选项3'])
  const value7 = ref<PickerValue[]>([])

  function handleConfirm4(payload: PickerConfirmPayload) {
    displayValue4.value = payload.selectedItems.map((item) => item.label).join(', ')
  }

  function handleConfirm5(payload: PickerConfirmPayload) {
    displayValue5.value = payload.selectedItems.map((item) => item.label).join(' - ')
  }

  function handleConfirm6(payload: PickerConfirmPayload) {
    displayValue6.value = formatPickerSelectedItems(payload.selectedItems)
  }

  return {
    show0,
    show4,
    show5,
    show6,
    show7,
    show9,
    show13,
    show14,
    columns0,
    value0,
    columns4,
    value4,
    displayValue4,
    cascadeColumns: PICKER_CASCADE_COLUMNS,
    value5,
    displayValue5,
    columns6,
    value6,
    displayValue6,
    columns7,
    value9,
    value13,
    value14,
    value7,
    handleConfirm4,
    handleConfirm5,
    handleConfirm6
  }
}
