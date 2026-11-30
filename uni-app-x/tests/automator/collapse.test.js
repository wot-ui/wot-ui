const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('collapse', [
  {
    id: 'collapse.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-collapse-item__header'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:'
      }
    ]
  },
  {
    id: 'collapse.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-collapse-item__header'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '.wd-collapse-item__header'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:a'
      },
      {
        kind: 'tap',
        selector: '.wd-collapse-item__header'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:'
      }
    ]
  }
])

describe('Collapse 整组操作与拦截', () => {
  captureAfterEach('collapse-group')
  testCase('[collapse.toggle-all] 整组展开收起跳过禁用项并同步实际正文高度', async () => {
    const page = await openFixture('collapse')
    await steps(page, [
      { kind: 'tap', selector: '#multi' },
      { kind: 'count', selector: '.wd-collapse-item', expected: 3 },
      { kind: 'tap', selector: '#all' },
      { kind: 'text', selector: '#value', expected: 'value:a,b' },
      { kind: 'laidOut', selector: '.wd-collapse-item__wrapper', index: 0, expected: true },
      { kind: 'laidOut', selector: '.wd-collapse-item__wrapper', index: 1, expected: true },
      { kind: 'size', selector: '.wd-collapse-item__wrapper', index: 2, property: 'height', expected: 0, tolerance: 1 },
      { kind: 'tap', selector: '#none' },
      { kind: 'text', selector: '#value', expected: 'value:' },
      { kind: 'size', selector: '.wd-collapse-item__wrapper', index: 0, property: 'height', expected: 0, tolerance: 1 },
      { kind: 'size', selector: '.wd-collapse-item__wrapper', index: 1, property: 'height', expected: 0, tolerance: 1 }
    ])
  })
  testCase('[collapse.accordion] 手风琴点击第二项收起首项且toggleAll不改变当前项', async () => {
    const page = await openFixture('collapse')
    await steps(page, [
      { kind: 'tap', selector: '#accordion' },
      { kind: 'count', selector: '.wd-collapse-item', expected: 3 },
      { kind: 'tap', selector: '.wd-collapse-item__header', index: 0 },
      { kind: 'text', selector: '#value', expected: 'value:a' },
      { kind: 'tap', selector: '.wd-collapse-item__header', index: 1 },
      { kind: 'text', selector: '#value', expected: 'value:b' },
      { kind: 'size', selector: '.wd-collapse-item__wrapper', index: 0, property: 'height', expected: 0, tolerance: 1 },
      { kind: 'laidOut', selector: '.wd-collapse-item__wrapper', index: 1, expected: true },
      { kind: 'tap', selector: '#all' },
      { kind: 'text', selector: '#value', expected: 'value:b' },
      { kind: 'tap', selector: '.wd-collapse-item__header', index: 2 },
      { kind: 'text', selector: '#value', expected: 'value:b' }
    ])
  })
  testCase('[collapse.before-expand] 异步拒绝不展开再次允许后才显示正文', async () => {
    const page = await openFixture('collapse')
    await steps(page, [
      { kind: 'tap', selector: '#guard' },
      { kind: 'tap', selector: '.wd-collapse-item__header' },
      { kind: 'text', selector: '#attempts', expected: 'attempts:1' },
      { kind: 'settle', ms: 200 },
      { kind: 'text', selector: '#value', expected: 'value:' },
      { kind: 'size', selector: '.wd-collapse-item__wrapper', property: 'height', expected: 0, tolerance: 1 },
      { kind: 'tap', selector: '.wd-collapse-item__header' },
      { kind: 'text', selector: '#attempts', expected: 'attempts:2' },
      { kind: 'text', selector: '#value', expected: 'value:a' },
      { kind: 'laidOut', selector: '.wd-collapse-item__wrapper', expected: true }
    ])
  })
})
