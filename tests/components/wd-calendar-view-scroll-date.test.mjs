import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as classic from '../../uni-app/src/uni_modules/wot-ui/components/wd-calendar-view/scroll-date.ts'
import * as vapor from '../../uni-app-x/uni_modules/wot-ui-x/components/wd-calendar-view/scroll-date.ts'

const at = (year, month, day) => new Date(year, month - 1, day, 12).getTime()
const minDate = at(2026, 1, 10)
const maxDate = at(2026, 12, 20)
const today = at(2026, 6, 15)
const before = at(2025, 1, 1)
const after = at(2027, 1, 1)

for (const [framework, { resolveScrollDate, isValidDateRange }] of Object.entries({ classic, vapor })) {
  test(`${framework}: 仅归一化滚动目标，空值、非法值和越界值先回退今天`, (context) => {
    context.mock.method(Date, 'now', () => today)
    const cases = [
      ['undefined', undefined, today],
      ['null', null, today],
      ['NaN', NaN, today],
      ['Infinity', Infinity, today],
      ['-Infinity', -Infinity, today],
      ['超出 Date 范围的有限值', Number.MAX_VALUE, today],
      ['最小日期之前', before, today],
      ['最大日期之后', after, today],
      ['最小日期', minDate, minDate],
      ['最大日期', maxDate, maxDate],
      ['范围内选中值', at(2026, 9, 10), at(2026, 9, 10)],
      ['空数组', [], today],
      ['全空数组', [null, undefined], today],
      ['全非法数组', [NaN, Infinity, -Infinity, Number.MAX_VALUE], today],
      ['忽略空值与非法项', [null, NaN, Infinity, at(2026, 9, 10)], at(2026, 9, 10)],
      ['无序数组取最早时间戳', [at(2026, 9, 10), at(2026, 3, 8)], at(2026, 3, 8)],
      ['最早项越界时回退今天', [at(2026, 9, 10), before], today],
      ['全部晚于范围', [after, at(2028, 1, 1)], today],
      ['不以超出范围的末项覆盖合法首项', [after, at(2026, 3, 8)], at(2026, 3, 8)]
    ]

    for (const [label, value, expected] of cases) {
      if (Array.isArray(value)) Object.freeze(value)
      assert.equal(resolveScrollDate(value, minDate, maxDate), expected, label)
    }
  })

  test(`${framework}: 今天在范围外时按今天夹取，保留合法的选中值`, (context) => {
    for (const [now, expected] of [
      [before, minDate],
      [after, maxDate]
    ]) {
      context.mock.method(Date, 'now', () => now)
      for (const value of [undefined, null, NaN, Infinity, before, after, [before, after]]) {
        assert.equal(resolveScrollDate(value, minDate, maxDate), expected)
      }
      assert.equal(resolveScrollDate(today, minDate, maxDate), today)
      context.mock.restoreAll()
    }
  })

  test(`${framework}: 时间戳 0、单日范围及动态范围`, (context) => {
    context.mock.method(Date, 'now', () => today)
    assert.equal(resolveScrollDate(0, -1, 1), 0)
    assert.equal(resolveScrollDate([null, 0, NaN], -1, 1), 0)
    assert.equal(resolveScrollDate(null, minDate, minDate), minDate)
    assert.equal(resolveScrollDate(today, minDate, maxDate), today)
    assert.equal(resolveScrollDate(today, at(2026, 9, 1), maxDate), at(2026, 9, 1))
    assert.equal(resolveScrollDate(today, minDate, at(2026, 3, 1)), at(2026, 3, 1))
  })

  test(`${framework}: 非法或反向边界没有可滚动目标`, () => {
    for (const [min, max] of [
      [NaN, maxDate],
      [minDate, Infinity],
      [-Infinity, maxDate],
      [maxDate, minDate],
      [minDate, Number.MAX_VALUE]
    ]) {
      assert.equal(isValidDateRange(min, max), false)
      assert.equal(resolveScrollDate(today, min, max), null)
    }
  })
}
