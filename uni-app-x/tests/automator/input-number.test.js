const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')

async function expectInputValue(page, expected) {
  const deadline = Date.now() + 6000
  let actual
  while (Date.now() < deadline) {
    actual = await (await page.$('.wd-input-number__input')).value()
    if (actual === expected) return
    await page.waitFor(100)
  }
  throw new Error(`原生计数器输入值预期 ${expected}，实际 ${actual}`)
}
defineCases('input-number', [
  {
    id: 'input-number.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-input-number__add'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:1'
      },
      {
        kind: 'tap',
        selector: '.wd-input-number__add'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:1'
      }
    ]
  },
  {
    id: 'input-number.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-input-number__add'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:1'
      },
      {
        kind: 'tap',
        selector: '.wd-input-number__add'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:1'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '.wd-input-number__add'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:2'
      },
      {
        kind: 'tap',
        selector: '.wd-input-number__sub'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:1'
      }
    ]
  }
])

describe('InputNumber 精度边界与异步拦截', () => {
  captureAfterEach('input-number-contract')
  testCase('[input-number.decimal-bounds] 小数步长精确到上下界端点再点击不越界', async () => {
    const page = await openFixture('input-number')
    await steps(page, [
      { kind: 'tap', selector: '#decimal' },
      { kind: 'text', selector: '#value', expected: 'value:0.1' },
      { kind: 'tap', selector: '.wd-input-number__add' },
      { kind: 'text', selector: '#value', expected: 'value:0.2' },
      { kind: 'tap', selector: '.wd-input-number__add' },
      { kind: 'text', selector: '#value', expected: 'value:0.3' },
      { kind: 'tap', selector: '.wd-input-number__add' },
      { kind: 'text', selector: '#value', expected: 'value:0.3' },
      { kind: 'tap', selector: '.wd-input-number__sub' },
      { kind: 'tap', selector: '.wd-input-number__sub' },
      { kind: 'tap', selector: '.wd-input-number__sub' },
      { kind: 'text', selector: '#value', expected: 'value:0' },
      { kind: 'tap', selector: '.wd-input-number__sub' },
      { kind: 'text', selector: '#value', expected: 'value:0' }
    ])
    await expectInputValue(page, '0.0')
  })
  testCase('[input-number.before-change] 异步拒绝保留已接受值再次允许才更新原生输入', async () => {
    const page = await openFixture('input-number')
    await steps(page, [
      { kind: 'tap', selector: '#guard' },
      { kind: 'tap', selector: '.wd-input-number__add' },
      { kind: 'text', selector: '#attempts', expected: 'attempts:1;target:1' },
      { kind: 'settle', ms: 200 },
      { kind: 'text', selector: '#value', expected: 'value:0' },
      { kind: 'tap', selector: '.wd-input-number__add' },
      { kind: 'text', selector: '#attempts', expected: 'attempts:2;target:1' },
      { kind: 'text', selector: '#value', expected: 'value:1' }
    ])
    await expectInputValue(page, '1')
  })
})
