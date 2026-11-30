const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('skeleton', [
  {
    id: 'skeleton.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'count',
        selector: '.wd-skeleton__row',
        expected: 2
      },
      {
        kind: 'count',
        selector: '.wd-skeleton__slot',
        expected: 0
      }
    ]
  },
  {
    id: 'skeleton.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'count',
        selector: '.wd-skeleton__row',
        expected: 2
      },
      {
        kind: 'count',
        selector: '.wd-skeleton__slot',
        expected: 0
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-skeleton__slot',
        expected: 1
      },
      {
        kind: 'text',
        selector: '#content',
        expected: '已加载内容'
      }
    ]
  }
])

describe('Skeleton 结构与恢复', () => {
  captureAfterEach('skeleton-layout')
  testCase('[skeleton.rows-theme] 自定义列几何无动画稳定加载恢复并切换主题结构', async () => {
    const page = await openFixture('skeleton')
    await steps(page, [
      { kind: 'tap', selector: '#custom' },
      { kind: 'count', selector: '.wd-skeleton__row', expected: 2 },
      { kind: 'count', selector: '.wd-skeleton__col', expected: 3 },
      { kind: 'size', selector: '.wd-skeleton__col', index: 0, property: 'width', expected: 40, tolerance: 1 },
      { kind: 'size', selector: '.wd-skeleton__col', index: 0, property: 'height', expected: 40, tolerance: 1 },
      { kind: 'size', selector: '.wd-skeleton__col', index: 1, property: 'width', expected: 80, tolerance: 1 },
      { kind: 'size', selector: '.wd-skeleton__col', index: 1, property: 'height', expected: 24, tolerance: 1 },
      { kind: 'size', selector: '.wd-skeleton__col', index: 2, property: 'width', expected: 140, tolerance: 1 },
      { kind: 'count', selector: '.wd-skeleton__gradient', expected: 0 },
      { kind: 'count', selector: '.wd-skeleton__flashed-layer', expected: 0 },
      { kind: 'tap', selector: '#change' },
      { kind: 'text', selector: '#content', expected: '已加载内容' },
      { kind: 'count', selector: '.wd-skeleton__col', expected: 0 },
      { kind: 'tap', selector: '#change' },
      { kind: 'count', selector: '.wd-skeleton__col', expected: 3 },
      { kind: 'tap', selector: '#avatar' },
      { kind: 'count', selector: '.wd-skeleton__row', expected: 1 },
      { kind: 'count', selector: '.wd-skeleton__col', expected: 1 },
      { kind: 'laidOut', selector: '.wd-skeleton__col', expected: true }
    ])
  })
})
