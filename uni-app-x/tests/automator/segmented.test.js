const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('segmented', [
  {
    id: 'segmented.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-segmented__item-label',
        expected: 'A'
      }
    ]
  },
  {
    id: 'segmented.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-segmented__item-label',
        expected: 'A'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-segmented__item-label',
        expected: 'C'
      },
      {
        kind: 'tap',
        selector: '.wd-segmented__item'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:C'
      }
    ]
  }
])

describe('Segmented 对象状态与动态结构', () => {
  captureAfterEach('segmented-objects')
  testCase('[segmented.object-disabled] 对象payload保持数字类型局部全局禁用同项只发click及移除回退', async () => {
    const page = await openFixture('segmented')
    await steps(page, [
      { kind: 'tap', selector: '#objects' },
      { kind: 'text', selector: '#value', expected: 'value:0' },
      { kind: 'tap', selector: '.wd-segmented__item', index: 1 },
      { kind: 'settle', ms: 100 },
      { kind: 'text', selector: '#events', expected: 'changes:0;clicks:0;last:' },
      { kind: 'tap', selector: '#enable' },
      { kind: 'tap', selector: '.wd-segmented__item', index: 1 },
      { kind: 'text', selector: '#events', expected: 'changes:1;clicks:1;last:number:1:一' },
      { kind: 'tap', selector: '.wd-segmented__item', index: 1 },
      { kind: 'text', selector: '#events', expected: 'changes:1;clicks:2;last:number:1:一' },
      { kind: 'tap', selector: '#disabled' },
      { kind: 'tap', selector: '.wd-segmented__item', index: 0 },
      { kind: 'text', selector: '#value', expected: 'value:1' },
      { kind: 'text', selector: '#events', expected: 'changes:1;clicks:2;last:number:1:一' },
      { kind: 'tap', selector: '#disabled' },
      { kind: 'tap', selector: '#remove' },
      { kind: 'count', selector: '.wd-segmented__item', expected: 1 },
      { kind: 'text', selector: '#value', expected: 'value:0' },
      { kind: 'text', selector: '#events', expected: 'changes:2;clicks:2;last:number:0:零' },
      { kind: 'tap', selector: '#outline' },
      { kind: 'count', selector: '.wd-segmented__slider', expected: 0 }
    ])
  })
})
