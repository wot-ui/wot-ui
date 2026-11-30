import type { ClosePosition } from '../../uni_modules/wot-ui-x/components/wd-curtain/types'

/**
 * 旧 `src/subPages/curtain/Index.vue` 的文案、顺序、初值与实例参数。
 * 本文件只承载可测试的静态描述，页面仍为九个真实 wd-curtain 实例。
 */

/** 旧 Demo 使用本地图片；副本放在本任务独占的 static/demo/curtain/，打包时随 static 一起进入各端产物。 */
export const CURTAIN_IMAGE_SRC = '/static/demo/curtain/black-mao-1.png'
/** 换图诊断使用的另一比例图片（仓库已有资源，只读引用）。 */
export const CURTAIN_IMAGE_SRC_LANDSCAPE = '/static/deepseek-round-4/01/black-mao.png'
/** 旧 Demo 的 to 指向首页；x 工程对应路由已存在。 */
export const CURTAIN_DEMO_LINK = '/pages/index/index'
export const CURTAIN_DEMO_WIDTH = 280

export interface CurtainDemoEntry {
  /** 对应页面上的 v1...v9。 */
  index: number
  /** 按钮文案，与旧 zh-CN 文案一致。 */
  label: string
}

export interface CurtainDemoItem {
  title: string
  entries: CurtainDemoEntry[]
}

export interface CurtainDemoGroup {
  title: string
  items: CurtainDemoItem[]
}

export interface CurtainDemoInstance {
  index: number
  closePosition: ClosePosition
  closeOnClickModal: boolean
  /** 是否使用 close 插槽替换默认按钮。 */
  customClose: boolean
  /** 图片点击跳转地址；空串表示不跳转。 */
  to: string
  width: number
}

/** 九个实例与旧页一一对应；初始值全部为 false。 */
export const CURTAIN_DEMO_INSTANCES: CurtainDemoInstance[] = [
  { index: 1, closePosition: 'inset', closeOnClickModal: false, customClose: false, to: CURTAIN_DEMO_LINK, width: CURTAIN_DEMO_WIDTH },
  { index: 2, closePosition: 'top-left', closeOnClickModal: false, customClose: false, to: CURTAIN_DEMO_LINK, width: CURTAIN_DEMO_WIDTH },
  { index: 3, closePosition: 'top', closeOnClickModal: false, customClose: false, to: CURTAIN_DEMO_LINK, width: CURTAIN_DEMO_WIDTH },
  { index: 4, closePosition: 'top-right', closeOnClickModal: false, customClose: false, to: CURTAIN_DEMO_LINK, width: CURTAIN_DEMO_WIDTH },
  { index: 5, closePosition: 'bottom-left', closeOnClickModal: false, customClose: false, to: CURTAIN_DEMO_LINK, width: CURTAIN_DEMO_WIDTH },
  { index: 6, closePosition: 'bottom', closeOnClickModal: false, customClose: false, to: CURTAIN_DEMO_LINK, width: CURTAIN_DEMO_WIDTH },
  { index: 7, closePosition: 'bottom-right', closeOnClickModal: false, customClose: false, to: CURTAIN_DEMO_LINK, width: CURTAIN_DEMO_WIDTH },
  { index: 8, closePosition: 'bottom-right', closeOnClickModal: true, customClose: false, to: CURTAIN_DEMO_LINK, width: CURTAIN_DEMO_WIDTH },
  { index: 9, closePosition: 'inset', closeOnClickModal: false, customClose: true, to: '', width: CURTAIN_DEMO_WIDTH }
]

/**
 * 旧页分组顺序：组件类型 → 组件样式 → 组件状态 → 特殊样式。
 * 迁移不重排；诊断项在页面中位于这四组之后。
 */
export const CURTAIN_DEMO_GROUPS: CurtainDemoGroup[] = [
  {
    title: '组件类型',
    items: [{ title: '基本用法', entries: [{ index: 1, label: '关闭按钮在内部' }] }]
  },
  {
    title: '组件样式',
    items: [
      {
        title: '修改按钮位置',
        entries: [
          { index: 2, label: '左上' },
          { index: 3, label: '顶部' },
          { index: 4, label: '右上' },
          { index: 5, label: '左下' },
          { index: 6, label: '底部' },
          { index: 7, label: '右下' }
        ]
      }
    ]
  },
  {
    title: '组件状态',
    items: [{ title: '点击遮罩关闭', entries: [{ index: 8, label: '点击遮罩关闭' }] }]
  },
  {
    title: '特殊样式',
    items: [{ title: '自定义关闭按钮', entries: [{ index: 9, label: '自定义关闭按钮' }] }]
  }
]

/** 旧页九个入口，用于测试入口数量不静默增减。 */
export const CURTAIN_DEMO_ENTRY_COUNT = CURTAIN_DEMO_GROUPS.reduce(
  (total, group) => total + group.items.reduce((sum, item) => sum + item.entries.length, 0),
  0
)

/** 旧页七个关闭位置，用于测试不遗漏。 */
export const CURTAIN_CLOSE_POSITIONS: ClosePosition[] = ['inset', 'top', 'bottom', 'top-left', 'top-right', 'bottom-left', 'bottom-right']
