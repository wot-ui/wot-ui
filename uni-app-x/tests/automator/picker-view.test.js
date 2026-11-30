const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, textOf, captureAfterEach } = require('./helpers/page')
const { movePickerWheel } = require('./helpers/picker-gesture')
defineCases('picker-view', [
  {
    id: 'picker-view.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'count',
        selector: '.wd-picker-view__column-item',
        expected: 2
      },
      {
        kind: 'tap',
        selector: '#read'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: '甲'
      }
    ]
  },
  {
    id: 'picker-view.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'count',
        selector: '.wd-picker-view__column-item',
        expected: 2
      },
      {
        kind: 'tap',
        selector: '#read'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: '甲'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '#read'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: '乙'
      }
    ]
  }
])

describe('PickerView 实际滚轮选择', () => {
  captureAfterEach('picker-view-wheel')
  testCase('[picker-view.wheel-selection] 滚轮往返更新真实值完整事件载荷与公开选中方法', async () => {
    const page = await openFixture('picker-view')
    await steps(page, [{ kind: 'text', selector: '#value', expected: '[1]' }])
    await movePickerWheel(page, 0, false)
    await steps(page, [
      { kind: 'text', selector: '#value', expected: '[2]' },
      { kind: 'text', selector: '#payload', expected: '[2];乙;[1];0' },
      { kind: 'tap', selector: '#read' },
      { kind: 'text', selector: '#result', expected: '乙' }
    ])
    await page.waitFor(400)
    await movePickerWheel(page, 0, true)
    await steps(page, [
      { kind: 'text', selector: '#value', expected: '[1]' },
      { kind: 'text', selector: '#payload', expected: '[1];甲;[0];0' },
      { kind: 'tap', selector: '#read' },
      { kind: 'text', selector: '#result', expected: '甲' }
    ])
    expect(await textOf(page, '#events')).toMatch(/^changes:2;starts:\d+;ends:\d+$/)
    console.log('picker wheel events', await textOf(page, '#events'))
  })
})
