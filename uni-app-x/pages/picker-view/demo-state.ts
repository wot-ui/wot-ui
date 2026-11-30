import { ref, type Ref } from 'vue'
import type { PickerColumns, PickerOption, PickerValue, PickerViewChangePayload } from '../../uni_modules/wot-ui-x/components/wd-picker-view/types'

export const PICKER_VIEW_OPTIONS: PickerValue[] = ['选项1', '选项2', '选项3', '选项4', '选项5', '选项6', '选项7']

/** 旧 Demo 的禁用数据：第三项禁用。 */
export const PICKER_VIEW_DISABLED_OPTIONS: PickerOption[] = [
  { label: '选项1', value: '选项1' },
  { label: '选项2', value: '选项2' },
  { label: '选项3', value: '选项3', disabled: true },
  { label: '选项4', value: '选项4' },
  { label: '选项5', value: '选项5' },
  { label: '选项6', value: '选项6' },
  { label: '选项7', value: '选项7' }
]

export const PICKER_VIEW_UNIVERSITIES: PickerValue[] = ['中山大学', '中南大学', '华南理工大学']
export const PICKER_VIEW_MAJORS: PickerValue[] = ['计算机科学与技术', '软件工程', '通信工程', '法学', '经济学']

/** 旧 Demo 的北京/广东三级联动数据，逐项复制，不运行时引用旧 src。 */
export const PICKER_VIEW_CASCADE_COLUMNS: PickerColumns = [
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

/** 自定义字段数据。 */
export const PICKER_VIEW_CUSTOM_OPTIONS: PickerOption[] = [
  { id: 1, text: '选项一' },
  { id: 2, text: '选项二' },
  { id: 3, text: '选项三' }
]

export interface PickerViewDemoState {
  value1: Ref<PickerValue[]>
  columns1: PickerColumns
  value2: Ref<PickerValue[]>
  columns2: PickerColumns
  value3: Ref<PickerValue[]>
  changeMessage: Ref<string>
  value4: Ref<PickerValue[]>
  columns4: PickerColumns
  value5: Ref<PickerValue[]>
  cascadeColumns: PickerColumns
  value6: Ref<PickerValue[]>
  columns6: PickerColumns
  handleImmediateChange: (payload: PickerViewChangePayload) => void
}

/** 旧 src/subPages/pickerView/Index.vue 的六个示例状态与初值。 */
export function createPickerViewDemo(): PickerViewDemoState {
  const value1 = ref<PickerValue[]>(['选项1'])
  const columns1: PickerColumns = PICKER_VIEW_OPTIONS.slice()

  const value2 = ref<PickerValue[]>(['选项1'])
  const columns2: PickerColumns = PICKER_VIEW_DISABLED_OPTIONS.slice()

  const value3 = ref<PickerValue[]>(['选项1'])
  const changeMessage = ref('未触发')

  // 旧 Demo 用只读 computed 参与 v-model，写入不会生效；这里改为可写 ref 并保留旧初值。
  const value4 = ref<PickerValue[]>(['中南大学', '软件工程'])
  const columns4: PickerColumns = [PICKER_VIEW_UNIVERSITIES.slice(), PICKER_VIEW_MAJORS.slice()]

  const value5 = ref<PickerValue[]>(['110000', '110100', '110102'])

  const value6 = ref<PickerValue[]>([1])
  const columns6: PickerColumns = PICKER_VIEW_CUSTOM_OPTIONS.slice()

  function handleImmediateChange(payload: PickerViewChangePayload) {
    changeMessage.value = `${payload.selectedLabels.join(' / ')}（第 ${payload.columnIndex} 列）`
  }

  return {
    value1,
    columns1,
    value2,
    columns2,
    value3,
    changeMessage,
    value4,
    columns4,
    value5,
    cascadeColumns: PICKER_VIEW_CASCADE_COLUMNS,
    value6,
    columns6,
    handleImmediateChange
  }
}
