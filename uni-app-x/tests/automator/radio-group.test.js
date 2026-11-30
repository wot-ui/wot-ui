const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
defineCases('radio-group', [
  {
    id: 'radio-group.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-radio',
        index: 1
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:a'
      }
    ]
  },
  {
    id: 'radio-group.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-radio',
        index: 1
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:a'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '.wd-radio',
        index: 1
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:b'
      },
      {
        kind: 'tap',
        selector: '.wd-radio',
        index: 0
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:a'
      }
    ]
  }
])

describe('RadioGroup 原始值与显式覆盖', () => {
  captureAfterEach('radio-group-types')
  testCase('[radio-group.typed-uncheck] 数字零字符串零false严格区分允许取消及子项覆盖组禁用只读', async () => {
    const page = await openFixture('radio-group')
    await steps(page, [
      { kind: 'tap', selector: '#typed-mode' },
      { kind: 'text', selector: '#typed', expected: 'number:0' },
      { kind: 'tap', selector: '.wd-radio', index: 0 },
      { kind: 'text', selector: '#typed', expected: 'null' },
      { kind: 'text', selector: '#events', expected: 'changes:1;last:null' },
      { kind: 'tap', selector: '.wd-radio', index: 1 },
      { kind: 'text', selector: '#typed', expected: 'string:0' },
      { kind: 'tap', selector: '.wd-radio', index: 0 },
      { kind: 'text', selector: '#typed', expected: 'number:0' },
      { kind: 'text', selector: '#events', expected: 'changes:3;last:number:0' },
      { kind: 'tap', selector: '#change' },
      { kind: 'tap', selector: '.wd-radio', index: 1 },
      { kind: 'text', selector: '#events', expected: 'changes:3;last:number:0' },
      { kind: 'tap', selector: '.wd-radio', index: 2 },
      { kind: 'text', selector: '#typed', expected: 'boolean:false' },
      { kind: 'text', selector: '#events', expected: 'changes:4;last:boolean:false' },
      { kind: 'tap', selector: '#change' },
      { kind: 'tap', selector: '#readonly' },
      { kind: 'tap', selector: '.wd-radio', index: 0 },
      { kind: 'text', selector: '#typed', expected: 'boolean:false' },
      { kind: 'tap', selector: '.wd-radio', index: 2 },
      { kind: 'text', selector: '#typed', expected: 'null' },
      { kind: 'text', selector: '#events', expected: 'changes:5;last:null' },
      { kind: 'tap', selector: '#readonly' },
      { kind: 'tap', selector: '.wd-radio', index: 1 },
      { kind: 'text', selector: '#typed', expected: 'string:0' },
      { kind: 'text', selector: '#events', expected: 'changes:6;last:string:0' }
    ])
  })
})
