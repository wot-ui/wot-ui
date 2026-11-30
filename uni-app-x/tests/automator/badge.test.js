const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('badge', [
  {
    id: 'badge.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-badge__text',
        expected: '0'
      }
    ]
  },
  {
    id: 'badge.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-badge__text',
        expected: '0'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-badge__text',
        expected: '99+'
      }
    ]
  }
])

describe('Badge 显示边界与包裹定位', () => {
  captureAfterEach('badge-boundaries')
  testCase('[badge.visibility-types] 零值开关数字最大值字符串不截断点状隐藏及恢复', async () => {
    const page = await openFixture('badge')
    await steps(page, [
      { kind: 'tap', selector: '#zero' },
      { kind: 'count', selector: '.wd-badge__content', expected: 0 },
      { kind: 'tap', selector: '#zero' },
      { kind: 'text', selector: '.wd-badge__text', expected: '0' },
      { kind: 'tap', selector: '#change' },
      { kind: 'text', selector: '.wd-badge__text', expected: '99+' },
      { kind: 'tap', selector: '#string' },
      { kind: 'text', selector: '.wd-badge__text', expected: '120' },
      { kind: 'tap', selector: '#dot' },
      { kind: 'count', selector: '.wd-badge__text', expected: 0 },
      { kind: 'size', selector: '.wd-badge__content', property: 'width', expected: 6, tolerance: 1 },
      { kind: 'size', selector: '.wd-badge__content', property: 'height', expected: 6, tolerance: 1 },
      { kind: 'tap', selector: '#hide' },
      { kind: 'count', selector: '.wd-badge__content', expected: 0 },
      { kind: 'tap', selector: '#hide' },
      { kind: 'tap', selector: '#dot' },
      { kind: 'text', selector: '.wd-badge__text', expected: '120' }
    ])
  })
  testCase('[badge.wrapped-position] 包裹角标绝对定位偏移描边和显式背景落在真实节点', async () => {
    const page = await openFixture('badge')
    await steps(page, [
      { kind: 'tap', selector: '#zero' },
      { kind: 'tap', selector: '#wrapped' },
      { kind: 'text', selector: '.wd-badge__text', expected: '8' },
      { kind: 'style', selector: '.wd-badge__content', property: 'position', expected: 'absolute' },
      { kind: 'style', selector: '.wd-badge__content', property: 'top', expected: '10px' },
      { kind: 'style', selector: '.wd-badge__content', property: 'right', expected: '12px' },
      { kind: 'style', selector: '.wd-badge__content', property: 'border-top-width', expected: '1px' },
      { kind: 'style', selector: '.wd-badge__content', property: 'background-color', expected: '#2b9939' }
    ])
  })
})
