import type { ExtractPropTypes } from 'vue'
import { baseProps } from '../../common/props'

/**
 * 导航栏胶囊属性；旧版只继承公共外观属性，没有额外 props。
 */
export const navbarCapsuleProps = {
  ...baseProps
}

export type NavbarCapsuleProps = ExtractPropTypes<typeof navbarCapsuleProps>
