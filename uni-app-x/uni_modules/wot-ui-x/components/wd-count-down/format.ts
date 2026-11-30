import type { CountdownCurrent } from './countdown-timer'

/**
 * 旧版 `wd-count-down/utils.ts` 的纯函数移植：不引用旧 src 的 `common/util`。
 * 支持 DD / HH / mm / ss / S / SS / SSS；高位 token 缺省时把该高位累计到下一级，
 * 与旧实现逐字一致（DD→HH→mm→ss→毫秒）。
 */

export type CountDownTime = Pick<CountdownCurrent, 'days' | 'hours' | 'minutes' | 'seconds' | 'milliseconds'>

/** 前置补零；输入已由计时内核归一化为非负整数。 */
export function padZero(value: number | string, length = 2): string {
  let text = String(value)
  while (text.length < length) text = `0${text}`
  return text
}

export function parseCountDownFormat(format: string, time: CountDownTime): string {
  let result = format
  let { hours, minutes, seconds, milliseconds } = time

  if (result.includes('DD')) {
    result = result.replace('DD', padZero(time.days))
  } else {
    hours += time.days * 24
  }

  if (result.includes('HH')) {
    result = result.replace('HH', padZero(hours))
  } else {
    minutes += hours * 60
  }

  if (result.includes('mm')) {
    result = result.replace('mm', padZero(minutes))
  } else {
    seconds += minutes * 60
  }

  if (result.includes('ss')) {
    result = result.replace('ss', padZero(seconds))
  } else {
    milliseconds += seconds * 1000
  }

  if (result.includes('S')) {
    const ms = padZero(milliseconds, 3)
    if (result.includes('SSS')) {
      result = result.replace('SSS', ms)
    } else if (result.includes('SS')) {
      result = result.replace('SS', ms.slice(0, 2))
    } else {
      result = result.replace('S', ms.charAt(0))
    }
  }

  return result
}
