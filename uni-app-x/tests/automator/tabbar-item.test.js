const { defineCases } = require('./helpers/assertions')
defineCases('tabbar-item', [
  {
    id: 'tabbar-item.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-tabbar-item',
        index: 1
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:b'
      }
    ]
  },
  {
    id: 'tabbar-item.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-tabbar-item',
        index: 1
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:b'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '.wd-tabbar-item',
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
