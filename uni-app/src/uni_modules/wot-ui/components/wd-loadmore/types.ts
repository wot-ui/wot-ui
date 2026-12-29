import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps, makeStringProp } from '../../common/props'
import type { LoadingProps } from '../wd-loading/types'

/**
 * loadmore 组件的加载状态
 * - loading: 加载中
 * - error: 加载失败
 * - finished: 加载完成
 * - more: 空闲且还有更多数据
 */
export type LoadMoreState = 'loading' | 'error' | 'finished' | 'more'

/**
 * state 为 more 时的交互模式
 * - action: 可点击触发 load 事件（Web 端支持键盘激活），默认显示“加载更多”
 * - hint: 仅作静态提示，不响应点击与键盘激活，默认显示“上拉加载更多”
 */
export type LoadMoreMode = 'action' | 'hint'

export const loadmoreProps = {
  ...baseProps,
  /**
   * 加载状态
   * 可选值: 'loading' | 'error' | 'finished' | 'more'
   * 默认值: undefined
   */
  state: String as PropType<LoadMoreState>,
  /**
   * state 为 more 时的展示与交互模式
   * 可选值: 'action' | 'hint'
   * 默认值: 'action'
   */
  moreMode: makeStringProp<LoadMoreMode>('action'),
  /**
   * state 为 more 时的自定义提示文案；空字符串回退到对应模式的国际化文案
   * 默认值: action 模式为“加载更多”，hint 模式为“上拉加载更多”
   */
  moreText: String,
  /**
   * 加载中的提示文案
   * 默认值: 国际化文案
   */
  loadingText: String,
  /**
   * 加载完成的提示文案
   * 默认值: 国际化文案
   */
  finishedText: String,
  /**
   * 加载失败的提示文案
   * 默认值: 国际化文案
   */
  errorText: String,
  /**
   * Loading 组件配置属性
   * 类型: Partial<LoadingProps>
   * 默认值: {}
   */
  loadingProps: Object as PropType<Partial<LoadingProps>>
}

export type LoadmoreProps = ExtractPropTypes<typeof loadmoreProps>
