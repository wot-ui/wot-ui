import type { InjectionKey, ExtractPropTypes } from 'vue'
import { baseProps } from '../../common/props'
export const stickyBoxProps = { ...baseProps }
export type StickyBoxProps = ExtractPropTypes<typeof stickyBoxProps>
export interface StickyBoxRect {
  top: number
  bottom: number
  height: number
  width: number
  left: number
  right: number
}
/** 最近容器只提供公开矩形读取；不传 Vue 实例或内部字段。 */
export interface StickyBoxContext {
  read: () => Promise<StickyBoxRect | null>
}
export const STICKY_BOX_KEY: InjectionKey<StickyBoxContext> = '__WOT_X_STICKY_BOX__' as unknown as InjectionKey<StickyBoxContext>
