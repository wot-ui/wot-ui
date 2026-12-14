function isValidDate(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(new Date(value).getTime())
}

export function isValidDateRange(minDate: number, maxDate: number): boolean {
  return isValidDate(minDate) && isValidDate(maxDate) && minDate <= maxDate
}

export function resolveScrollDate(value: number | (number | null | undefined)[] | null | undefined, minDate: number, maxDate: number): number | null {
  if (!isValidDateRange(minDate, maxDate)) return null

  let activeDate: number | null = null
  const values = Array.isArray(value) ? value : [value]
  for (const date of values) {
    if (isValidDate(date) && (activeDate === null || date < activeDate)) activeDate = date
  }

  if (activeDate === null || activeDate < minDate || activeDate > maxDate) activeDate = Date.now()

  return Math.min(Math.max(activeDate, minDate), maxDate)
}
