const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('pagination', [
  {
    id: 'pagination.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-pagination__current',
        expected: '1'
      },
      {
        kind: 'text',
        selector: '.wd-pagination__total',
        expected: '3'
      }
    ]
  },
  {
    id: 'pagination.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-pagination__current',
        expected: '1'
      },
      {
        kind: 'text',
        selector: '.wd-pagination__total',
        expected: '3'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-pagination',
        expected: 0
      }
    ]
  }
])

describe('Pagination 首尾边界与作用域', () => {
  captureAfterEach('pagination-boundaries')
  testCase('[pagination.boundaries] 首尾点击不越界页数变化不主动回写且零页不隐藏', async () => {
    const page = await openFixture('pagination')
    await steps(page, [
      { kind: 'tap', selector: '.wd-button__native', index: 0 },
      { kind: 'text', selector: '#events', expected: 'value:1;changes:0;last:0' },
      { kind: 'tap', selector: '.wd-button__native', index: 1 },
      { kind: 'text', selector: '#events', expected: 'value:2;changes:1;last:2' },
      { kind: 'tap', selector: '.wd-button__native', index: 1 },
      { kind: 'text', selector: '#events', expected: 'value:3;changes:2;last:3' },
      { kind: 'tap', selector: '.wd-button__native', index: 1 },
      { kind: 'text', selector: '#events', expected: 'value:3;changes:2;last:3' },
      { kind: 'tap', selector: '.wd-button__native', index: 0 },
      { kind: 'text', selector: '#events', expected: 'value:2;changes:3;last:2' },
      { kind: 'tap', selector: '#page-size' },
      { kind: 'text', selector: '.wd-pagination__total', expected: '2' },
      { kind: 'text', selector: '#events', expected: 'value:2;changes:3;last:2' },
      { kind: 'tap', selector: '#invalid' },
      { kind: 'text', selector: '.wd-pagination__total', expected: '0' },
      { kind: 'count', selector: '.wd-pagination', expected: 1 },
      { kind: 'tap', selector: '.wd-button__native', index: 1 },
      { kind: 'text', selector: '#events', expected: 'value:2;changes:3;last:2' },
      { kind: 'tap', selector: '#page-size' },
      { kind: 'text', selector: '.wd-pagination__total', expected: '3' },
      { kind: 'tap', selector: '#change' },
      { kind: 'count', selector: '.wd-pagination', expected: 0 },
      { kind: 'text', selector: '#events', expected: 'value:2;changes:3;last:2' }
    ])
  })
  testCase('[pagination.slot-scope] 自定义size与message收到实时页码总页数总条数和每页数', async () => {
    const page = await openFixture('pagination')
    await steps(page, [
      { kind: 'tap', selector: '#slotted' },
      { kind: 'text', selector: '#slot-size', expected: '1;3;30;10' },
      { kind: 'text', selector: '#slot-message', expected: 'message:1;3;30;10' },
      { kind: 'count', selector: '.wd-pagination__current', expected: 0 },
      { kind: 'tap', selector: '.wd-button__native', index: 1 },
      { kind: 'text', selector: '#slot-size', expected: '2;3;30;10' },
      { kind: 'tap', selector: '#page-size' },
      { kind: 'text', selector: '#slot-size', expected: '2;2;30;20' },
      { kind: 'text', selector: '#slot-message', expected: 'message:2;2;30;20' }
    ])
  })
})
