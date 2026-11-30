let sequence = 0

/** 稳定身份：只在组件实例创建时生成一次，动态重排与 key 复用都不改变。 */
export function createIndexBarId(prefix: 'bar' | 'content' | 'anchor'): string {
  return 'wot-index-bar-' + prefix + '-' + ++sequence
}
