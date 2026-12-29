import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { LoadingProps } from '../wd-loading/types'

/**
 * 加载状态。
 * - loading: 加载中
 * - error: 加载失败
 * - finished: 加载完成
 * - more: 空闲且还有更多数据
 */
export type LoadMoreState = 'loading' | 'error' | 'finished' | 'more'

/**
 * state 为 more 时的交互模式。
 * - action: 可点击触发 load 事件（Web 端支持键盘激活），默认显示“加载更多”
 * - hint: 仅作静态提示，不响应点击与键盘激活，默认显示“上拉加载更多”
 */
export type LoadMoreMode = 'action' | 'hint'

export const loadmoreProps = {
  ...baseProps,
  /**
   * 加载状态；未指定或非法值时不渲染状态内容，也不会自动进入 loading。
   * 可选值: 'loading' | 'error' | 'finished' | 'more'
   * 默认值: undefined
   */
  state: { type: String as PropType<LoadMoreState> },
  /**
   * state 为 more 时的展示与交互模式；不根据文案猜测交互行为。
   * 可选值: 'action' | 'hint'
   * 默认值: 'action'
   */
  moreMode: { type: String as PropType<LoadMoreMode>, default: 'action' },
  /**
   * state 为 more 时的自定义提示文案；空字符串回退到对应模式的默认文案。
   * 默认值: action 模式为本地中文“加载更多”，hint 模式为本地中文“上拉加载更多”
   */
  moreText: { type: String },
  /**
   * 加载中的提示文案；空字符串回退到默认文案。
   * 默认值: 本地中文“正在努力加载中...”
   */
  loadingText: { type: String },
  /**
   * 加载完成的提示文案；空字符串回退到默认文案。
   * 默认值: 本地中文“已加载完毕”
   */
  finishedText: { type: String },
  /**
   * 加载失败的提示文案；空字符串回退到默认文案。
   * 默认值: 本地中文“加载失败”
   */
  errorText: { type: String },
  /**
   * Loading 组件配置属性；不修改调用者对象，未定义的字段会被过滤。
   * 类型: Partial<LoadingProps>
   * 默认值: undefined
   */
  loadingProps: { type: Object as PropType<Partial<LoadingProps>> }
}

export type LoadmoreProps = ExtractPropTypes<typeof loadmoreProps>
