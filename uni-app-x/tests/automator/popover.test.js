const { defineCases } = require('./helpers/assertions')
defineCases('popover', [
  {
    id: 'popover.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-popover__target'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'open:false'
      }
    ]
  },
  {
    id: 'popover.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-popover__target'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'open:false'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '.wd-popover__target'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'open:true'
      },
      {
        kind: 'text',
        selector: '.wd-popover__inner',
        expected: '提示内容'
      },
      {
        kind: 'tap',
        selector: '.wd-popover__close'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'open:false'
      }
    ]
  }
])
