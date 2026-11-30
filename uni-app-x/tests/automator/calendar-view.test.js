const { defineCases, element, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')

async function tapDay(page, day) {
  const cells = await page.$$('.wd-month__day')
  for (const cell of cells) {
    const text = await cell.$('.wd-month__day-text')
    if (text && (await text.text()) === String(day)) {
      await cell.tap()
      return
    }
  }
  throw new Error(`缺少实际日期格 ${day}`)
}
defineCases('calendar-view', [
  {
    id: 'calendar-view.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-month__day-text',
        expected: '1'
      },
      {
        kind: 'count',
        selector: '.wd-month',
        expected: 1
      }
    ]
  },
  {
    id: 'calendar-view.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-month__day-text',
        expected: '1'
      },
      {
        kind: 'count',
        selector: '.wd-month',
        expected: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-month',
        expected: 0
      },
      {
        kind: 'count',
        selector: '.wd-year',
        expected: 1
      }
    ]
  }
])

describe('CalendarView 实际日期选择', () => {
  captureAfterEach('calendar-view-selection')
  testCase('[calendar-view.range] 范围起止选择同日起点不结束完整范围后重选起点', async () => {
    const page = await openFixture('calendar-view')
    await steps(page, [{ kind: 'tap', selector: '#range' }])
    await tapDay(page, 10)
    await steps(page, [
      { kind: 'text', selector: '#selected', expected: '10,null' },
      { kind: 'text', selector: '#events', expected: 'changes:1' }
    ])
    await tapDay(page, 10)
    await steps(page, [{ kind: 'text', selector: '#events', expected: 'changes:1' }])
    await tapDay(page, 15)
    await steps(page, [
      { kind: 'text', selector: '#selected', expected: '10,15' },
      { kind: 'text', selector: '#events', expected: 'changes:2' }
    ])
    await tapDay(page, 20)
    await steps(page, [
      { kind: 'text', selector: '#selected', expected: '20,null' },
      { kind: 'text', selector: '#events', expected: 'changes:3' }
    ])
  })
  testCase('[calendar-view.multiple] 多日期选择和取消仅更新被点击日期', async () => {
    const page = await openFixture('calendar-view')
    await steps(page, [{ kind: 'tap', selector: '#dates' }])
    await tapDay(page, 10)
    await tapDay(page, 15)
    await steps(page, [{ kind: 'text', selector: '#selected', expected: '10,15' }])
    await tapDay(page, 10)
    await steps(page, [
      { kind: 'text', selector: '#selected', expected: '15' },
      { kind: 'text', selector: '#events', expected: 'changes:3' }
    ])
  })
})

async function tapMonthArrow(page, direction) {
  const controls = await element(page, '.wd-month-panel__controls', true)
  const icons = process.env.UNI_PLATFORM === 'h5' ? await page.$$('.wd-month-panel__control .wd-icon') : await controls.$$('.wd-icon')
  if (icons.length !== 2) throw new Error(`按月切换应有前后两个箭头，实际 ${icons.length} 个`)
  await icons[direction === 'next' ? 1 : 0].tap()
}

async function expectExtraSelection(page, date, eventCount) {
  await steps(page, [
    { kind: 'text', selector: '#extra-model', expected: `model:${date}` },
    { kind: 'text', selector: '#extra-last-change', expected: `change:${eventCount ? date : '-'}` },
    { kind: 'text', selector: '#extra-events', expected: `updates:${eventCount};changes:${eventCount}` }
  ])
}

describe('CalendarView 单选日期边界', () => {
  captureAfterEach('calendar-view-date-edges')

  testCase('[calendar-view.leap-month] 单选闰日后跨月浏览并选择次月首日', async () => {
    const page = await openFixture('calendar-view')
    await steps(page, [
      { kind: 'tap', selector: '#leap-month' },
      { kind: 'text', selector: '.wd-month-panel__controls-title', expected: '2024年2月' }
    ])
    await tapDay(page, 29)
    await expectExtraSelection(page, '2024-02-29', 1)
    await tapDay(page, 29)
    await expectExtraSelection(page, '2024-02-29', 1)

    await tapMonthArrow(page, 'next')
    await steps(page, [
      { kind: 'text', selector: '.wd-month-panel__controls-title', expected: '2024年3月' },
      { kind: 'count', selector: '.wd-month__day', expected: 31 }
    ])
    await expectExtraSelection(page, '2024-02-29', 1)
    await tapDay(page, 1)
    await expectExtraSelection(page, '2024-03-01', 2)

    await tapMonthArrow(page, 'prev')
    await steps(page, [{ kind: 'text', selector: '.wd-month-panel__controls-title', expected: '2024年2月' }])
    await expectExtraSelection(page, '2024-03-01', 2)
  })

  testCase('[calendar-view.date-bounds] 单选日期边界拦截区间外点击并允许两个端点', async () => {
    const page = await openFixture('calendar-view')
    await steps(page, [
      { kind: 'tap', selector: '#date-bounds' },
      { kind: 'text', selector: '.wd-month-panel__title-text', expected: '2024年4月' }
    ])

    await tapDay(page, 9)
    await expectExtraSelection(page, '2024-04-17', 0)
    await tapDay(page, 10)
    await expectExtraSelection(page, '2024-04-10', 1)

    await tapDay(page, 21)
    await expectExtraSelection(page, '2024-04-10', 1)
    await tapDay(page, 20)
    await expectExtraSelection(page, '2024-04-20', 2)
  })
})
