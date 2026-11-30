/** 统一计算内容顶边与容器底边，消除两个观察者回调互相覆盖的竞态。 */
export function resolveStickyPosition(top: number, height: number, offset: number, box: { top: number; bottom: number; height: number } | null) {
  if (box && height >= box.height) return { position: 'absolute', top: 0, boxLeaved: false, state: 'normal' }
  if (box && box.bottom <= height + offset) return { position: 'absolute', top: box.bottom - top - height, boxLeaved: true, state: 'sticky' }
  if (top <= offset) return { position: 'fixed', top: offset, boxLeaved: false, state: 'sticky' }
  return { position: 'absolute', top: 0, boxLeaved: false, state: 'normal' }
}
