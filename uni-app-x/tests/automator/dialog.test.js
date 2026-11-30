const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('dialog', [
  {
    id: 'dialog.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-dialog__content-text',
        expected: '确认内容'
      },
      {
        kind: 'tap',
        selector: '#cancel'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'cancel'
      }
    ]
  },
  {
    id: 'dialog.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-dialog__content-text',
        expected: '确认内容'
      },
      {
        kind: 'tap',
        selector: '#cancel'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'cancel'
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
        selector: '.wd-dialog__content-text',
        expected: '确认内容'
      },
      {
        kind: 'tap',
        selector: '#confirm'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'confirm'
      }
    ]
  }
])

describe('Dialog 异步确认拦截', () => {
  captureAfterEach('dialog-guard')
  testCase('[dialog.before-confirm] 异步拒绝保持对话框允许后才结算确认', async () => {
    const page = await openFixture('dialog')
    await steps(page, [
      { kind: 'tap', selector: '#show-guarded' },
      { kind: 'text', selector: '.wd-dialog__content-text', expected: '确认内容' },
      { kind: 'tap', selector: '#confirm' },
      { kind: 'text', selector: '#attempts', expected: 'attempts:1;allowed:false' },
      { kind: 'settle', ms: 200 },
      { kind: 'text', selector: '#result', expected: '' },
      { kind: 'laidOut', selector: '#confirm', expected: true },
      { kind: 'tap', selector: '#allow' },
      { kind: 'tap', selector: '#confirm' },
      { kind: 'text', selector: '#result', expected: 'confirm' }
    ])
  })
})
