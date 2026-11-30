/**
 * 页内 DropMenu 互斥组。
 * 不新建共享 queue，也不跨组件类型扩展：每个 DropMenu 注册一个“关闭当前展开项”的句柄，
 * 标题点击前按当前页面过滤并依次请求关闭；关闭钩子拒绝时返回 false，调用方必须放弃本次展开。
 * 句柄在组件卸载时移除，隐藏页面的菜单不会被下一个页面误关。
 */
declare const getCurrentPages: undefined | (() => unknown[])

interface MenuMember {
  page: object | null
  close: () => Promise<boolean>
}

const members = new Set<MenuMember>()

/** 当前页面对象只用于隔离，不保存路由名，避免同路由多实例被合并。 */
function currentPage(): object | null {
  try {
    if (typeof getCurrentPages !== 'function') return null
    const pages = getCurrentPages()
    return pages.length > 0 && pages[pages.length - 1] && typeof pages[pages.length - 1] === 'object' ? (pages[pages.length - 1] as object) : null
  } catch {
    return null
  }
}

/** 注册当前菜单的关闭句柄；返回幂等清理函数。 */
export function registerMenuCloser(close: () => Promise<boolean>): () => void {
  const member: MenuMember = { page: currentPage(), close }
  members.add(member)
  return () => {
    members.delete(member)
  }
}

/**
 * 关闭当前页其他（含同菜单内）已展开项。
 * 返回 false 表示至少一个关闭钩子拒绝，调用方不得再打开新面板，
 * 从而在异步拒绝下仍保持“最多一个展开项”的可解释状态。
 */
export async function closeOtherMenus(): Promise<boolean> {
  const page = currentPage()
  const targets = Array.from(members).filter((member) => member.page === null || page === null || member.page === page)
  for (const member of targets) {
    let closed = false
    try {
      closed = await member.close()
    } catch {
      closed = false
    }
    if (!closed) return false
  }
  return true
}

/** 同页标题操作串行执行，关闭决议与随后展开必须处于同一事务。 */
const pageOperations = new Map<object | null, Promise<void>>()
export async function runMenuOperation(operation: () => Promise<void>): Promise<void> {
  const page = currentPage()
  const previous = pageOperations.get(page) ?? Promise.resolve()
  const next = previous.catch(() => {}).then(operation)
  pageOperations.set(page, next)
  try {
    await next
  } finally {
    if (pageOperations.get(page) === next) pageOperations.delete(page)
  }
}
