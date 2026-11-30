/**
 * Sidebar 四个 Demo 的共享数据。
 * 文案、顺序、初始值和数据规模来自旧版 src/subPages/sidebar/{Index,demo1,demo2,demo3}.vue 与 zh-CN：
 * 七个分类的条目数为 [24,24,18,21,24,18,24]，每项固定「标题文字 / 这是描述这是描述」。
 * 页面局部数据集中在这里，便于契约测试逐项核对，不做共享 i18n。
 */

export interface SidebarDemoCell {
  title: string
  label: string
}

export interface SidebarDemoCategory {
  label: string
  title: string
  icon: string
  disabled: boolean
  items: SidebarDemoCell[]
}

export const SIDEBAR_DEMO_ITEM_TITLE = '标题文字'
export const SIDEBAR_DEMO_ITEM_LABEL = '这是描述这是描述'
export const SIDEBAR_DEMO_ITEM_COUNTS: readonly number[] = [24, 24, 18, 21, 24, 18, 24]
export const SIDEBAR_DEMO_CATEGORY_LABELS: readonly string[] = ['分类一', '分类二', '分类三', '分类四', '分类五', '分类六', '分类七']
export const SIDEBAR_DEMO_CATEGORY_TITLES: readonly string[] = ['标题一', '标题二', '标题三', '标题四', '标题五', '标题六', '标题七']
/** demo3 的七类自定义图标，顺序与旧版一致。 */
export const SIDEBAR_DEMO_ANCHOR_ICONS: readonly string[] = ['thumb-up', 'qrcode', 'location', 'desktop', 'code', 'cloud', 'mobile']
/** demo2 所有分类共用同一图标，最后一类禁用。 */
export const SIDEBAR_DEMO_PAGE_ICON = 'thumb-up'

/** 生成指定数量的单元格；旧版用同一个 fill 对象，这里按数量生成独立对象。 */
export function createSidebarDemoItems(count: number): SidebarDemoCell[] {
  return Array.from({ length: count }, () => ({ title: SIDEBAR_DEMO_ITEM_TITLE, label: SIDEBAR_DEMO_ITEM_LABEL }))
}

export interface SidebarDemoCategoryOptions {
  /** 统一图标名，或按分类下标给出的图标名数组。 */
  icons?: string | readonly string[]
  /** 是否禁用最后一类（demo2）。 */
  disableLast?: boolean
}

/** 七个分类：标题、条目数、图标与禁用状态可配置，其余保持旧演示数据。 */
export function createSidebarDemoCategories(options: SidebarDemoCategoryOptions = {}): SidebarDemoCategory[] {
  return SIDEBAR_DEMO_CATEGORY_LABELS.map((label, index) => {
    const icon = typeof options.icons === 'string' ? options.icons : options.icons?.[index] ?? ''
    return {
      label,
      title: SIDEBAR_DEMO_CATEGORY_TITLES[index],
      icon,
      disabled: options.disableLast === true && index === SIDEBAR_DEMO_ITEM_COUNTS.length - 1,
      items: createSidebarDemoItems(SIDEBAR_DEMO_ITEM_COUNTS[index])
    }
  })
}
