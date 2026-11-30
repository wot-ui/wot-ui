import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { LoadingProps } from '../wd-loading/types'

/**
 * 加载状态。
 * - loading: 加载中
 * - error: 加载失败
 * - finished: 加载完成
 */
export type LoadMoreState = 'loading' | 'error' | 'finished'

export const loadmoreProps = {
  ...baseProps,
  /**
   * 加载状态；未指定或非法值时不渲染状态内容，也不会自动进入 loading。
   * 可选值: 'loading' | 'error' | 'finished'
   * 默认值: undefined
   */
  state: { type: String as PropType<LoadMoreState> },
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
