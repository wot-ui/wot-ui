const { defineCases } = require('./helpers/assertions')
defineCases('checkbox', [
  {
    id: 'checkbox.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-checkbox'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:false'
      }
    ]
  },
  {
    id: 'checkbox.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-checkbox'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:false'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '.wd-checkbox'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:true'
      },
      {
        kind: 'tap',
        selector: '.wd-checkbox'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:false'
      }
    ]
  }
])
