import assert from 'node:assert/strict'
import test from 'node:test'
import { componentCoverage, isTypeOnlySource } from '../coverage-summary'

test('组件覆盖率按计数加权，缺失文件和低函数覆盖不能被行覆盖掩盖', () => {
  const all = (total: number, covered: number) => ({ branches: { total, covered }, functions: { total, covered }, lines: { total, covered } })
  const summary = { a: all(1, 1), b: all(99, 79) }
  const combined = componentCoverage(['a', 'b'], summary)
  assert.equal(combined.metrics.lines.percent, 80)
  assert.equal(combined.meets80, true)
  assert.equal(combined.meets90, false)
  assert.equal(componentCoverage(['a', 'missing'], summary).meets80, false)
  assert.deepEqual(componentCoverage(['missing'], summary).missing, ['missing'])
  assert.equal(componentCoverage([], summary).meets80, false)
  assert.equal(componentCoverage(['a'], { a: { ...all(10, 10), functions: { total: 10, covered: 7 } } }).meets80, false)
  assert.throws(() => componentCoverage(['a'], { a: all(2, 3) }), /无效覆盖计数/)
})

test('仅排除无运行时代码的类型文件，不排除值导出或副作用导入', () => {
  assert.equal(isTypeOnlySource('import type { Theme } from "./theme"; export type Token = keyof Theme'), true)
  assert.equal(isTypeOnlySource('export interface Props { value: string }'), true)
  assert.equal(isTypeOnlySource('import "./register"; export type Token = string'), false)
  assert.equal(isTypeOnlySource('export const value = 1; export type Token = string'), false)
})
