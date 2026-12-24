import type { ComponentInternalInstance } from 'vue'

/**
 * 非 App 平台检测父组件是否绑定了 v-model:visible / @update:visible。
 * 仅只读 VNode 公开 props 键名，不访问实例私有字段；调用处通过条件编译与 App Vapor 隔离。
 * 微信小程序将 v-model:visible 编译到模板 bindupdateVisible，不进入 vnode.props，此处自然返回 false，
 * 避免误将单向 :visible 视为受控并破坏关闭行为。
 */
export function hasControlledVisibleListener(instance: ComponentInternalInstance | null): boolean {
  const vnodeProps = instance?.vnode?.props
  if (!vnodeProps) return false
  return Boolean(vnodeProps['onUpdate:visible'] || vnodeProps['onUpdateVisible'])
}
