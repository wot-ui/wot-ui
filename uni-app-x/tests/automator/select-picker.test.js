const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('select-picker', [
  {
    id: 'select-picker.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      { kind: 'settle' },
      { kind: 'translate', selector: '.wd-transition', expected: { x: 0, y: 0 } },
      { kind: 'screen-occupied' },
      {
        kind: 'tap',
        selector: '.wd-checkbox'
      },
      {
        kind: 'tap',
        selector: '.wd-button__native'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'value:;confirmed:1'
      },
      { kind: 'screen-clear' }
    ]
  },
  {
    id: 'select-picker.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      { kind: 'settle' },
      { kind: 'translate', selector: '.wd-transition', expected: { x: 0, y: 0 } },
      { kind: 'screen-occupied' },
      {
        kind: 'tap',
        selector: '.wd-checkbox'
      },
      {
        kind: 'tap',
        selector: '.wd-button__native'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'value:;confirmed:1'
      },
      { kind: 'screen-clear' },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '#show'
      },
      { kind: 'settle' },
      { kind: 'translate', selector: '.wd-transition', expected: { x: 0, y: 0 } },
      {
        kind: 'tap',
        selector: '.wd-checkbox'
      },
      {
        kind: 'tap',
        selector: '.wd-button__native'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'value:a;confirmed:2'
      },
      { kind: 'screen-clear' }
    ]
  }
])

describe('SelectPicker 多选上限与单选假值', () => {
  captureAfterEach('select-picker-values')
  testCase('[select-picker.maximum] 多选最多两项第三项点击不加入提交值与选中项一致', async () => {
    const page = await openFixture('select-picker')
    await steps(page, [
      { kind: 'tap', selector: '#multiple' },
      { kind: 'tap', selector: '#show' },
      { kind: 'count', selector: '.wd-checkbox', expected: 3 },
      { kind: 'tap', selector: '.wd-checkbox', index: 0 },
      { kind: 'tap', selector: '.wd-checkbox', index: 1 },
      { kind: 'tap', selector: '.wd-checkbox', index: 2 },
      { kind: 'tap', selector: '.wd-button__native' },
      { kind: 'text', selector: '#result', expected: 'value:a,b;confirmed:1' },
      { kind: 'text', selector: '#payload', expected: '["a","b"];项目甲,项目乙' },
      { kind: 'screen-clear' }
    ])
  })
  testCase('[select-picker.radio-falsy] 单选零与false值保持原类型及对应选项', async () => {
    const page = await openFixture('select-picker')
    await steps(page, [
      { kind: 'tap', selector: '#radio' },
      { kind: 'tap', selector: '#show' },
      { kind: 'count', selector: '.wd-radio', expected: 2 },
      { kind: 'tap', selector: '.wd-button__native' },
      { kind: 'text', selector: '#payload', expected: '0;零值' },
      { kind: 'screen-clear' },
      { kind: 'tap', selector: '#show' },
      { kind: 'count', selector: '.wd-radio', expected: 2 },
      { kind: 'tap', selector: '.wd-radio', index: 1 },
      { kind: 'tap', selector: '.wd-button__native' },
      { kind: 'text', selector: '#result', expected: 'value:false;confirmed:2' },
      { kind: 'text', selector: '#payload', expected: 'false;否值' },
      { kind: 'screen-clear' }
    ])
  })
  testCase('[select-picker.confirm-rejection] 异步拒绝不提交草稿再次允许才更新模型', async () => {
    const page = await openFixture('select-picker')
    await steps(page, [
      { kind: 'tap', selector: '#guard' },
      { kind: 'tap', selector: '#show' },
      { kind: 'count', selector: '.wd-checkbox', expected: 3 },
      { kind: 'tap', selector: '.wd-checkbox', index: 0 },
      { kind: 'tap', selector: '.wd-button__native' },
      { kind: 'text', selector: '#attempts', expected: 'attempts:1;released:0' },
      { kind: 'settle', ms: 200 },
      { kind: 'text', selector: '#result', expected: 'value:;confirmed:0' },
      { kind: 'text', selector: '#visible', expected: 'visible:true' },
      { kind: 'tap', selector: '.wd-button__native' },
      { kind: 'text', selector: '#payload', expected: '["a"];项目甲' },
      { kind: 'text', selector: '#result', expected: 'value:a;confirmed:1' },
      { kind: 'screen-clear' }
    ])
  })
  testCase('[select-picker.closed-confirm] 关闭后旧异步允许不提交重开新选择可正常确认', async () => {
    const page = await openFixture('select-picker')
    await steps(page, [
      { kind: 'tap', selector: '#deferred' },
      { kind: 'tap', selector: '#show' },
      { kind: 'count', selector: '.wd-checkbox', expected: 3 },
      { kind: 'tap', selector: '.wd-checkbox', index: 0 },
      { kind: 'tap', selector: '.wd-button__native' },
      { kind: 'text', selector: '#attempts', expected: 'attempts:1;released:0' }
    ])
    const close = await page.$('.wd-action-sheet__close')
    await (await close.$('.wd-icon')).tap()
    await steps(page, [
      { kind: 'text', selector: '#visible', expected: 'visible:false' },
      { kind: 'screen-clear' },
      { kind: 'tap', selector: '#release' },
      { kind: 'text', selector: '#attempts', expected: 'attempts:1;released:1' },
      { kind: 'settle', ms: 150 },
      { kind: 'text', selector: '#result', expected: 'value:;confirmed:0' },
      { kind: 'tap', selector: '#show' },
      { kind: 'count', selector: '.wd-checkbox', expected: 3 },
      { kind: 'tap', selector: '.wd-checkbox', index: 1 },
      { kind: 'tap', selector: '.wd-button__native' },
      { kind: 'text', selector: '#payload', expected: '["b"];项目乙' },
      { kind: 'text', selector: '#result', expected: 'value:b;confirmed:1' },
      { kind: 'screen-clear' }
    ])
  })
})
