const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('progress', [
  {
    id: 'progress.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-progress__label',
        expected: '0%'
      }
    ]
  },
  {
    id: 'progress.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-progress__label',
        expected: '0%'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-progress__label',
        expected: '100%'
      }
    ]
  }
])

describe('Progress 实际几何与状态', () => {
  captureAfterEach('progress-boundaries')
  testCase('[progress.geometry-colors] 零四分之一四分之三满进度真实宽度及分段色对应', async () => {
    const page = await openFixture('progress')
    await steps(page, [
      { kind: 'ratio', selector: '.wd-progress__inner', parentSelector: '.wd-progress__outer', expected: 0, tolerance: 0.01 },
      { kind: 'tap', selector: '#segmented' },
      { kind: 'tap', selector: '#quarter' },
      { kind: 'text', selector: '.wd-progress__label', expected: '25%' },
      { kind: 'ratio', selector: '.wd-progress__inner', parentSelector: '.wd-progress__outer', expected: 0.25, tolerance: 0.01 },
      { kind: 'style', selector: '.wd-progress__inner', property: 'background-color', expected: '#2b9939' },
      { kind: 'tap', selector: '#three-quarter' },
      { kind: 'text', selector: '.wd-progress__label', expected: '75%' },
      { kind: 'ratio', selector: '.wd-progress__inner', parentSelector: '.wd-progress__outer', expected: 0.75, tolerance: 0.01 },
      { kind: 'style', selector: '.wd-progress__inner', property: 'background-color', expected: '#2b9939' },
      { kind: 'tap', selector: '#quarter' },
      { kind: 'ratio', selector: '.wd-progress__inner', parentSelector: '.wd-progress__outer', expected: 0.25, tolerance: 0.01 },
      { kind: 'style', selector: '.wd-progress__inner', property: 'background-color', expected: '#ed1122' },
      { kind: 'tap', selector: '#full' },
      { kind: 'ratio', selector: '.wd-progress__inner', parentSelector: '.wd-progress__outer', expected: 1, tolerance: 0.01 },
      { kind: 'tap', selector: '#zero' },
      { kind: 'ratio', selector: '.wd-progress__inner', parentSelector: '.wd-progress__outer', expected: 0, tolerance: 0.01 },
      { kind: 'text', selector: '.wd-progress__label', expected: '0%' }
    ])
  })
  testCase('[progress.label-status] 内外文字切换隐藏和状态图标均落在对应实际节点', async () => {
    const page = await openFixture('progress')
    await steps(page, [
      { kind: 'tap', selector: '#quarter' },
      { kind: 'tap', selector: '#inner' },
      { kind: 'text', selector: '.wd-progress__label--inner', expected: '25%' },
      { kind: 'count', selector: '.wd-progress__label', expected: 1 },
      { kind: 'tap', selector: '#hide' },
      { kind: 'count', selector: '.wd-progress__label', expected: 0 },
      { kind: 'tap', selector: '#danger' },
      { kind: 'laidOut', selector: '.wd-progress__icon', expected: true },
      { kind: 'tap', selector: '#inner' },
      { kind: 'laidOut', selector: '.wd-progress__icon', expected: true },
      { kind: 'tap', selector: '#hide' },
      { kind: 'text', selector: '.wd-progress__label', expected: '25%' },
      { kind: 'count', selector: '.wd-progress__icon', expected: 0 }
    ])
  })
})
