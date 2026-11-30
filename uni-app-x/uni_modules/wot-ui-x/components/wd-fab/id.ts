let fabSequence = 0

/** 组件内唯一节点标识，只用于限定自身 trigger 查询，不暴露实例内部字段。 */
export function nextFabUid() {
  return ++fabSequence
}
