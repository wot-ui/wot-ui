const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, textOf, captureAfterEach } = require('./helpers/page')
defineCases('transition', [
  {
    id: 'transition.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'count',
        selector: '.wd-transition',
        expected: 0
      }
    ]
  },
  {
    id: 'transition.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'count',
        selector: '.wd-transition',
        expected: 0
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '#body',
        expected: '动画内容'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'before-enter,enter,after-enter'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'before-enter,enter,after-enter,before-leave,leave,after-leave'
      },
      {
        kind: 'style',
        selector: '.wd-transition',
        property: 'display',
        expected: 'none'
      }
    ]
  }
])

describe('Transition 真实时长与切换竞态', () => {
  captureAfterEach('transition-lifecycle')
  testCase('[transition.timed-events] 非零时长完成后按顺序发事件离场最终隐藏', async () => {
    const page = await openFixture('transition')
    await steps(page, [
      { kind: 'tap', selector: '#timed' },
      { kind: 'tap', selector: '#change' },
      { kind: 'text', selector: '#events', expected: 'before-enter,enter,after-enter' },
      { kind: 'style', selector: '.wd-transition', property: 'opacity', expected: '1' }
    ])
    const elapsed = Number(await textOf(page, '#elapsed'))
    expect(elapsed).toBeGreaterThanOrEqual(100)
    expect(elapsed).toBeLessThan(5000)
    await steps(page, [
      { kind: 'tap', selector: '#change' },
      { kind: 'text', selector: '#events', expected: 'before-enter,enter,after-enter,before-leave,leave,after-leave' },
      { kind: 'style', selector: '.wd-transition', property: 'display', expected: 'none' }
    ])
    console.log('transition actual enter elapsed', elapsed)
  })
  testCase('[transition.rapid-final] 快速开关丢弃过期完成回调最终显示且仅一次入场完成', async () => {
    const page = await openFixture('transition')
    await steps(page, [
      { kind: 'tap', selector: '#rapid' },
      { kind: 'text', selector: '#cycles', expected: '1' },
      { kind: 'style', selector: '.wd-transition', property: 'opacity', expected: '1' },
      { kind: 'style', selector: '.wd-transition', property: 'display', expected: 'flex' }
    ])
    await page.waitFor(300)
    const events = (await textOf(page, '#events')).split(',')
    console.log('transition rapid events', JSON.stringify(events))
    expect(events.filter((event) => event === 'after-enter')).toHaveLength(1)
    expect(events.slice(events.lastIndexOf('before-enter'))).toEqual(['before-enter', 'enter', 'after-enter'])
  })
})
