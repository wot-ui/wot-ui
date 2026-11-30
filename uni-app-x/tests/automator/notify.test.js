const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('notify', [
  {
    id: 'notify.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-notify__text',
        expected: '通知 A'
      }
    ]
  },
  {
    id: 'notify.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-notify__text',
        expected: '通知 A'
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
        kind: 'text',
        selector: '.wd-notify__text',
        expected: '通知 B'
      },
      {
        kind: 'tap',
        selector: '.wd-notify__close'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'closed:1'
      }
    ]
  }
])

describe('Notify 自动关闭生命周期', () => {
  captureAfterEach('notify-lifecycle')
  testCase('[notify.auto-close] 实际显示后计时关闭通知且入离场回调各一次', async () => {
    const page = await openFixture('notify')
    await steps(page, [
      { kind: 'tap', selector: '#timed' },
      { kind: 'text', selector: '.wd-notify__text', expected: '定时通知' },
      { kind: 'text', selector: '#opened', expected: 'opened:1' },
      { kind: 'text', selector: '#events', expected: 'closed:1' },
      { kind: 'style', selector: '.wd-popup__panel', property: 'display', expected: 'none' }
    ])
    await page.waitFor(300)
    await steps(page, [{ kind: 'text', selector: '#events', expected: 'closed:1' }])
  })
})
