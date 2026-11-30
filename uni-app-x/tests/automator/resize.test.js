const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, textOf, captureAfterEach } = require('./helpers/page')
defineCases('resize', [
  {
    id: 'resize.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '#height',
        expected: 'height:40'
      },
      {
        kind: 'size',
        selector: '.wd-resize',
        property: 'height',
        expected: 40,
        tolerance: 1
      }
    ]
  },
  {
    id: 'resize.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '#height',
        expected: 'height:40'
      },
      {
        kind: 'size',
        selector: '.wd-resize',
        property: 'height',
        expected: 40,
        tolerance: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '#height',
        expected: 'height:80'
      },
      {
        kind: 'size',
        selector: '.wd-resize',
        property: 'height',
        expected: 80,
        tolerance: 1
      }
    ]
  }
])

describe('Resize 六字段边框盒测量', () => {
  captureAfterEach('resize-border-box')
  testCase('[resize.border-box] 内边距和边框尺寸包含在事件六字段矩形且收缩可恢复', async () => {
    const page = await openFixture('resize')
    await steps(page, [
      { kind: 'text', selector: '#height', expected: 'height:40' },
      { kind: 'tap', selector: '#padding' },
      { kind: 'text', selector: '#height', expected: 'height:80' },
      { kind: 'size', selector: '.wd-resize', property: 'width', expected: 120, tolerance: 1 }
    ])
    const rect = JSON.parse(await textOf(page, '#rect'))
    expect(Object.keys(rect).sort()).toEqual(['bottom', 'height', 'left', 'right', 'top', 'width'])
    for (const value of Object.values(rect)) expect(Number.isFinite(value)).toBe(true)
    expect(Math.abs(rect.right - rect.left - rect.width)).toBeLessThan(1)
    expect(Math.abs(rect.bottom - rect.top - rect.height)).toBeLessThan(1)
    expect(Math.abs(rect.width - 120)).toBeLessThan(1)
    expect(Math.abs(rect.height - 80)).toBeLessThan(1)
    console.log('resize actual border box', JSON.stringify(rect))
    await steps(page, [
      { kind: 'tap', selector: '#padding' },
      { kind: 'text', selector: '#height', expected: 'height:40' },
      { kind: 'size', selector: '.wd-resize', property: 'width', expected: 100, tolerance: 1 }
    ])
  })
  testCase('[resize.instance-isolation] 第二实例改变与卸载不影响首实例测量后续仍可更新', async () => {
    const page = await openFixture('resize')
    await steps(page, [
      { kind: 'text', selector: '#height', expected: 'height:40' },
      { kind: 'tap', selector: '#multiple' },
      { kind: 'text', selector: '#second', expected: 'height:30' },
      { kind: 'count', selector: '.wd-resize', expected: 2 },
      { kind: 'tap', selector: '#second-change' },
      { kind: 'text', selector: '#second', expected: 'height:90' },
      { kind: 'text', selector: '#height', expected: 'height:40' },
      { kind: 'tap', selector: '#multiple' },
      { kind: 'count', selector: '.wd-resize', expected: 1 },
      { kind: 'tap', selector: '#change' },
      { kind: 'text', selector: '#height', expected: 'height:80' }
    ])
  })
})
