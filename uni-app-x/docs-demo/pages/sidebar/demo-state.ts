import { nextTick, ref } from 'vue'

/** demo2 的 0.3s 页面切换由内容容器的 transition 负责，这里只管选中值。 */
export const SIDEBAR_PAGE_TRANSITION = '300ms'

/**
 * demo2 的切页状态：切换选中项后把每个分类的 scroll-view 归零。
 * 旧版先写 -1 再在 nextTick 写 0，用来强制原生 scroll-view 重新应用 scrollTop；
 * 该行为保留，测试只验证写入顺序，真实滚动复位仍需目标验收。
 */
export function createSidebarPageSwitch(initial = 1) {
  const active = ref(initial)
  const scrollTop = ref(0)

  async function select(value: number) {
    active.value = value
    scrollTop.value = -1
    await nextTick()
    scrollTop.value = 0
  }

  return { active, scrollTop, select }
}
