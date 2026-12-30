import type { ThemeTokenValues } from '../../styles/theme-value'

/**
 * `wd-watermark` 的透明度令牌解析。
 *
 * `watermark-opacity` 已由 X 主题 Schema 产出（默认引用 `$opacity-dimmer`），
 * 组件优先消费该组件令牌；令牌缺失或取到非 0~1 的非法值时，回退到基础令牌
 * `opacity-dimmer` 的具体值，再兜底 0.6。全程只输出具体值，不把 `var()`
 * 透传到原生样式。
 */
const WATERMARK_OPACITY_TOKEN = 'watermark-opacity'
const OPACITY_DIMMER_TOKEN = 'opacity-dimmer'
/** 旧 `$opacity-dimmer` 的兜底值；仅在主题令牌也缺失时使用。 */
const FALLBACK_OPACITY = '0.6'

export interface WatermarkTokens {
  /** 根节点最终透明度，始终是可直接输出的具体值。 */
  opacity: string
}

/** 读取主题里的组件/基础令牌；只返回具体值，不把 `var()` 透传到原生样式。 */
export function resolveWatermarkTokens(theme: ThemeTokenValues): WatermarkTokens {
  const values = theme as unknown as Record<string, string | undefined>
  const direct = normalizeOpacity(values[WATERMARK_OPACITY_TOKEN])
  if (direct) return { opacity: direct }
  return { opacity: normalizeOpacity(values[OPACITY_DIMMER_TOKEN]) ?? FALLBACK_OPACITY }
}

/** 只接受有限的 0~1 数值字符串；非法令牌回退到下一条依赖。 */
function normalizeOpacity(value: string | undefined): string | null {
  if (typeof value !== 'string' || value.length === 0) return null
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) return null
  return value
}
