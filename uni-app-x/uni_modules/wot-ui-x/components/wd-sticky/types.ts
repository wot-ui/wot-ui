import type { ExtractPropTypes } from 'vue'
import { baseProps } from '../../common/props'
export const stickyProps = {
  ...baseProps,
  /** 层级，默认 1。 */ zIndex: { type: Number, default: 1 },
  /** 吸顶距离，默认 0px。 */ offsetTop: { type: Number, default: 0 }
}
export type StickyProps = ExtractPropTypes<typeof stickyProps>
export interface StickyState {
  position: string
  boxLeaved: boolean
  top: number
  height: number
  width: number
  state: string
}
