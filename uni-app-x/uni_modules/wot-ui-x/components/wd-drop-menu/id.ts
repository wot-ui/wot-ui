let sequence = 0

/** 模块级稳定身份，避免每个实例重置计数导致同一页面 id 冲突。 */
export function createDropMenuId() {
  return `wot-drop-menu-x-${++sequence}-${Date.now().toString(36)}`
}
