/** Fab 样式令牌由全局主题解析；此处保留布局与手势所需默认常量。 */
export const FAB_TRANSITION_DURATION = 300

/** 旧测量失败回退值为 56；它只是兜底，不代表触发器真实尺寸。 */
export const FAB_TRIGGER_FALLBACK_SIZE = 56
/** 四边默认间距；显式 0 仍然有效。 */
export const FAB_GAP_DEFAULT = 16
/** 单次 boundingClientRect 超时。 */
export const FAB_MEASURE_TIMEOUT = 500
/** 测量失败后的有限重试次数与间隔。 */
export const FAB_MEASURE_RETRIES = 2
export const FAB_RETRY_DELAY = 50
/** 拖动超过该距离才视为拖动，用于吞掉合成 click。 */
export const FAB_DRAG_THRESHOLD = 3
