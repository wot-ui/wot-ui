const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('loading', [
  {
    id: 'loading.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'count',
        selector: '.wd-loading__dot',
        expected: 3
      },
      {
        kind: 'text',
        selector: '.wd-loading__text',
        expected: '加载 A'
      }
    ]
  },
  {
    id: 'loading.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'count',
        selector: '.wd-loading__dot',
        expected: 3
      },
      {
        kind: 'text',
        selector: '.wd-loading__text',
        expected: '加载 A'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-loading__dot',
        expected: 0
      },
      {
        kind: 'count',
        selector: '.wd-loading__wave-bar',
        expected: 4
      },
      {
        kind: 'text',
        selector: '.wd-loading__text',
        expected: '加载 B'
      },
      {
        kind: 'size',
        selector: '.wd-loading__spinner',
        property: 'width',
        expected: 36,
        tolerance: 1
      }
    ]
  }
])

describe('Loading 形态与布局', () => {
  captureAfterEach('loading-layout')
  testCase('[loading.types-layout] spinner原生圆形显式颜色与横纵排列实际尺寸正确', async () => {
    const page = await openFixture('loading')
    await steps(page, [
      { kind: 'tap', selector: '#spinner' },
      { kind: 'count', selector: '.wd-loading__spoke', expected: 12 },
      { kind: 'count', selector: '.wd-loading__dot', expected: 0 },
      { kind: 'tap', selector: '#color' },
      { kind: 'style', selector: '.wd-loading__text', property: 'color', expected: '#ed1122' },
      { kind: 'style', selector: '.wd-loading__bar', property: 'background-color', expected: '#ed1122' },
      { kind: 'style', selector: '.wd-loading', property: 'flex-direction', expected: 'column' },
      { kind: 'tap', selector: '#horizontal' },
      { kind: 'style', selector: '.wd-loading', property: 'flex-direction', expected: 'row' },
      { kind: 'tap', selector: '#circular' },
      { kind: 'count', selector: '.wd-loading__spoke', expected: 0 },
      { kind: 'laidOut', selector: '.wd-loading__native', expected: true },
      { kind: 'size', selector: '.wd-loading__spinner', property: 'width', expected: 24, tolerance: 1 },
      { kind: 'tap', selector: '#change' },
      { kind: 'size', selector: '.wd-loading__spinner', property: 'width', expected: 36, tolerance: 1 },
      { kind: 'text', selector: '.wd-loading__text', expected: '加载 B' }
    ])
  })
})
