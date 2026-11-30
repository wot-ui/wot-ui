const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, textOf, captureAfterEach } = require('./helpers/page')
const { movePickerWheel } = require('./helpers/picker-gesture')
defineCases('datetime-picker-view', [
  {
    id: 'datetime-picker-view.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'count',
        selector: '.wd-picker-view__column',
        expected: 2
      },
      {
        kind: 'count',
        selector: '.wd-picker-view__column-item',
        expected: 3
      }
    ]
  },
  {
    id: 'datetime-picker-view.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'count',
        selector: '.wd-picker-view__column',
        expected: 2
      },
      {
        kind: 'count',
        selector: '.wd-picker-view__column-item',
        expected: 3
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-picker-view__column',
        expected: 3
      },
      {
        kind: 'count',
        selector: '.wd-picker-view__column-item',
        expected: 5
      }
    ]
  }
])

describe('DatetimePickerView 实际时间选择', () => {
  captureAfterEach('datetime-picker-view-wheel')
  testCase('[datetime-picker-view.minute-wheel] 分钟滚轮往返更新模型与完整原始列载荷', async () => {
    const page = await openFixture('datetime-picker-view')
    await movePickerWheel(page, 1, false)
    await steps(page, [
      { kind: 'text', selector: '#value', expected: '10:31' },
      { kind: 'text', selector: '#payload', expected: '10:31;hour:10;minute:30,31' }
    ])
    await page.waitFor(400)
    await movePickerWheel(page, 1, true)
    await steps(page, [
      { kind: 'text', selector: '#value', expected: '10:30' },
      { kind: 'text', selector: '#payload', expected: '10:30;hour:10;minute:30,31' }
    ])
    expect(await textOf(page, '#changes')).toBe('changes:2')
  })
  testCase('[datetime-picker-view.second-wheel] 动态启用秒列后实际滚轮保持时分并更新秒值', async () => {
    const page = await openFixture('datetime-picker-view')
    await steps(page, [
      { kind: 'tap', selector: '#change' },
      { kind: 'count', selector: '.wd-picker-view__column', expected: 3 },
      { kind: 'text', selector: '#value', expected: '10:31:15' }
    ])
    await movePickerWheel(page, 2, false)
    await steps(page, [
      { kind: 'text', selector: '#value', expected: '10:31:16' },
      { kind: 'text', selector: '#payload', expected: '10:31:16;hour:10;minute:30,31;second:15,16' }
    ])
    await page.waitFor(400)
    await movePickerWheel(page, 2, true)
    await steps(page, [
      { kind: 'text', selector: '#value', expected: '10:31:15' },
      { kind: 'text', selector: '#payload', expected: '10:31:15;hour:10;minute:30,31;second:15,16' }
    ])
    expect(await textOf(page, '#changes')).toBe('changes:2')
  })
})
