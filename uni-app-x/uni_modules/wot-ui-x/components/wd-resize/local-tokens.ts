/**
 * Resize 的测量时序常量。
 *
 * `resize-container-min-size` 与 `resize-wrapper-z-index` 已进入 X 主题 Schema，
 * 由组件直接读取 `useGlobalConfig().tokens` 的具体值内联，并由生成的
 * `styles/generated/variable.scss` 提供同值样式表兜底；这里不再保存同名局部默认值，
 * 避免两处默认值漂移，也不输出 `var()` 或嵌套变量。
 */

/** 单次 boundingClientRect 超时；超时按查询失败处理，避免布局未就绪时永久等待。 */
export const RESIZE_MEASURE_TIMEOUT = 400
/** 首次测量失败或零尺寸时的额外重试次数与间隔。 */
export const RESIZE_MEASURE_RETRIES = 2
export const RESIZE_RETRY_DELAY = 60
/** 观察目标尚未挂载时，有界重试创建公开 observer。 */
export const RESIZE_OBSERVER_RETRIES = 2
export const RESIZE_OBSERVER_RETRY_DELAY = 60

/** 微信局部传感器：扩张方向使用固定大占位，收缩方向使用容器比例占位。 */
export const RESIZE_EXPAND_PLACEHOLDER = 100000
export const RESIZE_SHRINK_PLACEHOLDER_RATIO = 2.5
/** 原生滚动位置与预期位置的容差；用于忽略组件自身重置造成的滚动反馈。 */
export const RESIZE_SENSOR_TOLERANCE = 1
