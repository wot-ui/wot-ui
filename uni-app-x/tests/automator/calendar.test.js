const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')

async function tapDay(page, day) {
  const deadline = Date.now() + 6000
  while (Date.now() < deadline) {
    for (const cell of await page.$$('.wd-month__day')) {
      const text = await cell.$('.wd-month__day-text')
      if (text && (await text.text()) === String(day)) {
        await cell.tap()
        return
      }
    }
    await page.waitFor(100)
  }
  throw new Error(`缺少实际日期格 ${day}`)
}
defineCases('calendar', [
  {
    id: 'calendar.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-month__day-text',
        expected: '1'
      },
      {
        kind: 'tap',
        selector: '.wd-button__native'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'value:1;confirmed:1'
      }
    ]
  },
  {
    id: 'calendar.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-month__day-text',
        expected: '1'
      },
      {
        kind: 'tap',
        selector: '.wd-button__native'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'value:1;confirmed:1'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'count',
        selector: '.is-disabled',
        expected: 9,
        atLeast: true
      },
      { kind: 'tap', selector: '.wd-month__day-text', index: 1 },
      { kind: 'text', selector: '#changes', expected: 'changes:0' },
      {
        kind: 'tap',
        selector: '.wd-month__day-text',
        index: 14
      },
      { kind: 'text', selector: '#changes', expected: 'changes:1' },
      {
        kind: 'tap',
        selector: '.wd-button__native'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'value:15;confirmed:2'
      }
    ]
  }
])

describe('Calendar 完整选择与确认拦截', () => {
  captureAfterEach('calendar-confirm')
  testCase('[calendar.range-limit] 范围草稿不提前提交且maxRange裁剪后确认完整载荷', async () => {
    const page = await openFixture('calendar')
    await steps(page, [
      { kind: 'tap', selector: '#range' },
      { kind: 'tap', selector: '#show' }
    ])
    await tapDay(page, 10)
    await steps(page, [
      { kind: 'text', selector: '#draft', expected: 'draft:10,null' },
      { kind: 'tap', selector: '.wd-button__native' },
      { kind: 'text', selector: '#life', expected: 'open:true;cancelled:0;confirmed:0;calls:0' },
      { kind: 'text', selector: '#selection', expected: 'selected:' }
    ])
    await tapDay(page, 20)
    await steps(page, [
      { kind: 'text', selector: '#draft', expected: 'draft:10,12' },
      { kind: 'tap', selector: '.wd-button__native' },
      { kind: 'text', selector: '#selection', expected: 'selected:10,12' },
      { kind: 'text', selector: '#payload', expected: 'daterange:10,12' },
      { kind: 'text', selector: '#life', expected: 'open:false;cancelled:0;confirmed:1;calls:0' },
      { kind: 'settle', ms: 300 },
      { kind: 'tap', selector: '#show' }
    ])
    await tapDay(page, 15)
    await tapDay(page, 16)
    await steps(page, [
      { kind: 'tap', selector: '.wd-button__native' },
      { kind: 'text', selector: '#payload', expected: 'daterange:15,16' },
      { kind: 'text', selector: '#life', expected: 'open:false;cancelled:0;confirmed:2;calls:0' }
    ])
  })

  testCase('[calendar.auto-confirm] 无确认按钮模式实际选日期自动提交且可重开', async () => {
    const page = await openFixture('calendar')
    await steps(page, [
      { kind: 'tap', selector: '#auto' },
      { kind: 'tap', selector: '#show' }
    ])
    await tapDay(page, 15)
    await steps(page, [
      { kind: 'text', selector: '#payload', expected: 'date:15' },
      { kind: 'text', selector: '#life', expected: 'open:false;cancelled:0;confirmed:1;calls:0' },
      { kind: 'settle', ms: 300 },
      { kind: 'tap', selector: '#show' }
    ])
    await tapDay(page, 20)
    await steps(page, [
      { kind: 'text', selector: '#payload', expected: 'date:20' },
      { kind: 'text', selector: '#selection', expected: 'selected:20' },
      { kind: 'text', selector: '#life', expected: 'open:false;cancelled:0;confirmed:2;calls:0' }
    ])
  })

  testCase('[calendar.async-confirm] 异步重复点击去重拒绝恢复以及关闭后迟到允许不提交', async () => {
    const page = await openFixture('calendar')
    await steps(page, [
      { kind: 'tap', selector: '#async' },
      { kind: 'tap', selector: '#show' }
    ])
    await tapDay(page, 15)
    await steps(page, [
      { kind: 'tap', selector: '.wd-button__native' },
      { kind: 'tap', selector: '.wd-button__native' },
      { kind: 'text', selector: '#life', expected: 'open:true;cancelled:0;confirmed:0;calls:1' },
      { kind: 'tap', selector: '#gate-deny' },
      { kind: 'text', selector: '#selection', expected: 'selected:1' },
      { kind: 'tap', selector: '.wd-button__native' },
      { kind: 'text', selector: '#life', expected: 'open:true;cancelled:0;confirmed:0;calls:2' },
      { kind: 'tap', selector: '#gate-close' },
      { kind: 'text', selector: '#life', expected: 'open:false;cancelled:1;confirmed:0;calls:2' },
      { kind: 'settle', ms: 300 },
      { kind: 'tap', selector: '#show' },
      { kind: 'tap', selector: '#gate-allow' },
      { kind: 'settle', ms: 100 },
      { kind: 'text', selector: '#life', expected: 'open:true;cancelled:1;confirmed:0;calls:2' },
      { kind: 'text', selector: '#selection', expected: 'selected:1' }
    ])
    await tapDay(page, 20)
    await steps(page, [
      { kind: 'tap', selector: '.wd-button__native' },
      { kind: 'text', selector: '#life', expected: 'open:true;cancelled:1;confirmed:0;calls:3' },
      { kind: 'tap', selector: '#gate-allow' },
      { kind: 'text', selector: '#payload', expected: 'date:20' },
      { kind: 'text', selector: '#life', expected: 'open:false;cancelled:1;confirmed:1;calls:3' }
    ])
  })
})
