import { ref, type Ref } from 'vue'
import type { Dialog } from '../../uni_modules/wot-ui-x/components/wd-dialog/types'
import type { SortButtonValue } from '../../uni_modules/wot-ui-x/components/wd-sort-button/types'
import type { DropMenuItemBeforeToggle, DropMenuItemChange, DropMenuItemOption } from '../../uni_modules/wot-ui-x/components/wd-drop-menu-item/types'

/** 旧 Demo 的分组、条目标题与文案；x 页直接固定中文，不再引入 i18n。 */
export const DROP_MENU_GROUP_TITLES = ['组件类型', '组件状态', '组件变体', '组件样式', '特殊样式'] as const
export const DROP_MENU_ITEM_TITLES = ['基本用法', '禁用', '异步打开/关闭', '自定义菜单选项', '自定义菜单图标', '向上弹出', '自定义菜单内容'] as const

export const DROP_MENU_ALL = '全部商品'
export const DROP_MENU_NEW = '新款商品'
export const DROP_MENU_LONG = '这是比较长的筛选条件这是比较长的筛选条件'
export const DROP_MENU_TIP = '这是补充信息'
export const DROP_MENU_COMPREHENSIVE = '综合'
export const DROP_MENU_SALES = '销量'
export const DROP_MENU_LISTED_AT = '上架时间'
export const DROP_MENU_MAP = '地图'
export const DROP_MENU_FILTER = '筛选'
export const DROP_MENU_CELL_TITLE = '标题文字'
export const DROP_MENU_CELL_VALUE = '内容'
export const DROP_MENU_CELL_LABEL = '描述信息'
export const DROP_MENU_CONFIRM = '主要按钮'

/** 诊断用长选项，覆盖 0、空字符串和较大下标。 */
export const DROP_MENU_LONG_OPTIONS: DropMenuItemOption[] = [
  { label: '空字符串', value: '' },
  { label: '零', value: 0 },
  ...Array.from({ length: 10 }, (_, index) => ({ label: `长列表选项 ${index + 1}`, value: index + 1 }))
]

export interface DropMenuDemoOptions {
  dialog: Pick<Dialog, 'confirm'>
}

export interface DropMenuDemo {
  value1: Ref<number>
  value2: Ref<number>
  value3: Ref<number>
  value4: Ref<number>
  value5: Ref<SortButtonValue>
  value6: Ref<number>
  value7: Ref<number>
  value8: Ref<number>
  value9: Ref<number>
  value10: Ref<number>
  valuetest: Ref<number>
  portalValue: Ref<number>
  noModalValue: Ref<number>
  noCloseValue: Ref<number>
  longValue: Ref<string | number>
  option1: Ref<DropMenuItemOption[]>
  option2: Ref<DropMenuItemOption[]>
  lastChange: Ref<string>
  handleChange: (event: DropMenuItemChange) => void
  handleBeforeToggle: DropMenuItemBeforeToggle
}

/**
 * 复刻旧 src/subPages/dropMenu/Index.vue：
 * 基本双项 value1=1、其余正式示例初值 0，地图项不传 v-model，向上自定义内容 Slider=30。
 * 异步开关使用确认弹窗；确认 true 才切换，取消/关闭 false 保持原状态。
 */
export function createDropMenuDemo(options: DropMenuDemoOptions): DropMenuDemo {
  const value1 = ref(1)
  const value2 = ref(0)
  const value3 = ref(0)
  const value4 = ref(0)
  const value5 = ref<SortButtonValue>(0)
  const value6 = ref(0)
  const value7 = ref(0)
  const value8 = ref(0)
  const value9 = ref(0)
  const value10 = ref(0)
  const valuetest = ref(30)
  const portalValue = ref(0)
  const noModalValue = ref(0)
  const noCloseValue = ref(0)
  const longValue = ref<string | number>('')
  const lastChange = ref('暂无')

  const option1 = ref<DropMenuItemOption[]>([
    { label: DROP_MENU_ALL, value: 0 },
    { label: DROP_MENU_NEW, value: 1, tip: DROP_MENU_TIP },
    { label: DROP_MENU_LONG, value: 2 }
  ])
  const option2 = ref<DropMenuItemOption[]>([
    { label: DROP_MENU_COMPREHENSIVE, value: 0 },
    { label: DROP_MENU_SALES, value: 1 },
    { label: DROP_MENU_LISTED_AT, value: 2 }
  ])

  /** 保留旧 Demo 的 console.log，同时记录最近一次 change 便于页面与测试核对。 */
  const handleChange = ({ value }: DropMenuItemChange) => {
    console.log(value)
    lastChange.value = String(value)
  }

  const handleBeforeToggle: DropMenuItemBeforeToggle = ({ status }) => {
    return new Promise<boolean>((resolve) => {
      options.dialog
        .confirm({
          title: status ? '异步打开' : '异步关闭',
          msg: status ? '确定要打开下拉菜单吗？' : '确定要关闭下拉菜单吗？'
        })
        .then(() => resolve(true))
        .catch(() => resolve(false))
    })
  }

  return {
    value1,
    value2,
    value3,
    value4,
    value5,
    value6,
    value7,
    value8,
    value9,
    value10,
    valuetest,
    portalValue,
    noModalValue,
    noCloseValue,
    longValue,
    option1,
    option2,
    lastChange,
    handleChange,
    handleBeforeToggle
  }
}
