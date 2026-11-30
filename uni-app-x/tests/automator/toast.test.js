const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')

async function toastState(page, index, expected) {
  await steps(page, [{ kind: 'style', selector: '.wd-transition', index, property: 'display', expected }])
}
defineCases('toast', [
  {
    id: 'toast.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-toast__msg',
        expected: '第一条'
      }
    ]
  },
  {
    id: 'toast.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-toast__msg',
        expected: '第一条'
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
        selector: '.wd-toast__msg',
        expected: '第二条'
      },
      {
        kind: 'tap',
        selector: '#close'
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

describe('Toast 通道隔离和自动关闭', () => {
  captureAfterEach('toast-lifecycle')
  testCase('[toast.selector-isolation] 两个selector同时显示关闭一个不影响另一个', async () => {
    const page = await openFixture('toast')
    await steps(page, [
      { kind: 'tap', selector: '#show' },
      { kind: 'tap', selector: '#show-other' },
      { kind: 'text', selector: '.wd-toast__msg', index: 0, expected: '第一条' },
      { kind: 'text', selector: '.wd-toast__msg', index: 1, expected: '独立通道' }
    ])
    await toastState(page, 0, 'flex')
    await toastState(page, 1, 'flex')
    await steps(page, [{ kind: 'tap', selector: '#close' }])
    await toastState(page, 0, 'none')
    await toastState(page, 1, 'flex')
    await steps(page, [{ kind: 'tap', selector: '#close-other' }])
    await toastState(page, 1, 'none')
  })
  testCase('[toast.auto-close] 定时显示经真实入场回调自动离场且closed仅一次', async () => {
    const page = await openFixture('toast')
    await steps(page, [
      { kind: 'tap', selector: '#timed' },
      { kind: 'text', selector: '.wd-toast__msg', expected: '定时消息' },
      { kind: 'text', selector: '#timed-events', expected: 'opened:1;closed:0' },
      { kind: 'text', selector: '#timed-events', expected: 'opened:1;closed:1' }
    ])
    await toastState(page, 0, 'none')
    await page.waitFor(300)
    await steps(page, [{ kind: 'text', selector: '#timed-events', expected: 'opened:1;closed:1' }])
  })
})
