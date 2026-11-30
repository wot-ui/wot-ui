import type { ExtractPropTypes } from 'vue'
export const portalHostProps = {
  /** 宿主与页面内容直接兄弟间的层级。默认值: 1000 */
  zIndex: { type: Number, default: 1000 }
}
export type PortalHostProps = ExtractPropTypes<typeof portalHostProps>
