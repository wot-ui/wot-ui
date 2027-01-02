import type { InjectionKey } from 'vue'

/** 标记节点位于 wd-fab 展开动作区（default 插槽）内，用于解除 wd-button 默认 align-self: flex-start 对交叉轴居中的覆盖。 */
export const fabActionsKey: InjectionKey<boolean> = Symbol('wd-fab-actions')
