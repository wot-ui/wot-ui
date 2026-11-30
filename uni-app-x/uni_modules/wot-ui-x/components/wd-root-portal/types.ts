import type { ExtractPropTypes } from 'vue'
import { baseProps } from '../../common/props'
export const rootPortalProps = {
  ...baseProps,
  /** 是否外移到当前页面（Web/App 使用配置的页面根布局，小程序使用原生页面根）；false 按页内模式渲染。默认值: true */
  rootPortal: { type: Boolean, default: true },
  /** 同一页面外移目标内各 RootPortal 之间的相对层级。默认值: 0 */
  zIndex: { type: Number, default: 0 }
}
export type RootPortalProps = ExtractPropTypes<typeof rootPortalProps>
