const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('action-sheet', [
  {
    id: 'action-sheet.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-action-sheet__name',
        expected: '操作'
      },
      {
        kind: 'tap',
        selector: '.wd-action-sheet__action'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'open:true;selected:0;cancelled:0'
      },
      {
        kind: 'tap',
        selector: '.wd-action-sheet__cancel'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'open:false;selected:0;cancelled:1'
      }
    ]
  },
  {
    id: 'action-sheet.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '.wd-action-sheet__name',
        expected: '操作'
      },
      {
        kind: 'tap',
        selector: '.wd-action-sheet__action'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'open:true;selected:0;cancelled:0'
      },
      {
        kind: 'tap',
        selector: '.wd-action-sheet__cancel'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'open:false;selected:0;cancelled:1'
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
        kind: 'tap',
        selector: '.wd-action-sheet__action'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'open:false;selected:1;cancelled:1'
      }
    ]
  }
])

describe('ActionSheet 加载与宫格载荷', () => {
  captureAfterEach('action-sheet-details')
  testCase('[action-sheet.loading-keep] 加载项不选择普通项完整载荷保留打开标题关闭不派发取消', async () => {
    const page = await openFixture('action-sheet')
    await steps(page, [
      { kind: 'tap', selector: '#loading' },
      { kind: 'tap', selector: '#show' },
      { kind: 'laidOut', selector: '.wd-action-sheet__action-loading', expected: true },
      { kind: 'tap', selector: '.wd-action-sheet__action', index: 0 },
      { kind: 'text', selector: '#events', expected: 'open:true;selected:0;cancelled:0' },
      { kind: 'text', selector: '.wd-action-sheet__description', expected: '附加说明' },
      { kind: 'tap', selector: '.wd-action-sheet__action', index: 1 },
      { kind: 'text', selector: '#events', expected: 'open:true;selected:1;cancelled:0' },
      { kind: 'text', selector: '#payload', expected: 'action:1:第二项:second' }
    ])
    const close = await page.$('.wd-action-sheet__close')
    await (await close.$('.wd-icon')).tap()
    await steps(page, [
      { kind: 'text', selector: '#events', expected: 'open:false;selected:1;cancelled:0' },
      { kind: 'text', selector: '#closed', expected: 'closed:1' },
      { kind: 'tap', selector: '#show' },
      { kind: 'tap', selector: '.wd-action-sheet__cancel' },
      { kind: 'text', selector: '#events', expected: 'open:false;selected:1;cancelled:1' },
      { kind: 'text', selector: '#closed', expected: 'closed:1' }
    ])
  })
  testCase('[action-sheet.panel-coordinates] 单行回传index二维回传rowIndex和colIndex且选择后关闭', async () => {
    const page = await openFixture('action-sheet')
    await steps(page, [
      { kind: 'tap', selector: '#row' },
      { kind: 'tap', selector: '#show' },
      { kind: 'count', selector: '.wd-action-sheet__panel', expected: 2 },
      { kind: 'tap', selector: '.wd-action-sheet__panel', index: 1 },
      { kind: 'text', selector: '#payload', expected: 'row:1:分享' },
      { kind: 'text', selector: '#events', expected: 'open:false;selected:1;cancelled:0' },
      { kind: 'tap', selector: '#grid' },
      { kind: 'tap', selector: '#show' },
      { kind: 'count', selector: '.wd-action-sheet__panels', expected: 2 },
      { kind: 'count', selector: '.wd-action-sheet__panel', expected: 3 },
      { kind: 'tap', selector: '.wd-action-sheet__panel', index: 2 },
      { kind: 'text', selector: '#payload', expected: 'grid:1:1:分享' },
      { kind: 'text', selector: '#events', expected: 'open:false;selected:2;cancelled:0' }
    ])
  })
})
