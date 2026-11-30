let sequence = 0

/** 模块级稳定身份；注册、元素锚点和作用域查询共用同一个 id。 */
export function createDropMenuItemId() {
  return `wot-drop-item-x-${++sequence}-${Date.now().toString(36)}`
}
