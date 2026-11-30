let swipeActionSequence = 0

/** 组件内唯一节点标识，只用于限定自身操作区查询。 */
export function nextSwipeActionUid() {
  return ++swipeActionSequence
}
