/**
 * Form 六页 Demo 的共享展示 helper。
 * 旧页用 dayjs 格式化时间/日期；x 示例改为本地格式化，避免示例页引入额外日期依赖。
 */
function pad(value: number): string {
  return value < 10 ? `0${value}` : `${value}`
}

/** 时间展示：数字按 `YYYY-MM-DD HH:mm` 格式化，字符串原样保留，空值返回 ''。 */
export function formatFormDemoDateTime(value: number | string | null | undefined): string {
  if (!value) return ''
  if (typeof value === 'string') return value
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 日期展示：数字按 `YYYY-MM-DD` 格式化，空值返回 ''。 */
export function formatFormDemoDate(value: number | string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
