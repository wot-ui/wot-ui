const { defineCases } = require('./helpers/assertions')
defineCases('tab', [
  {
    id: 'tab.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '#panel-a',
        expected: '面板甲'
      },
      {
        kind: 'laidOut',
        selector: '#panel-b',
        expected: false
      }
    ]
  },
  {
    id: 'tab.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '#panel-a',
        expected: '面板甲'
      },
      {
        kind: 'laidOut',
        selector: '#panel-b',
        expected: false
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '#panel-b',
        expected: '面板乙'
      },
      {
        kind: 'laidOut',
        selector: '#panel-b',
        expected: true
      }
    ]
  }
])
