const { defineCases } = require('./helpers/assertions')
defineCases('sidebar', [
  {
    id: 'sidebar.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-sidebar-item',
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
    id: 'sidebar.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-sidebar-item',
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
        selector: '.wd-sidebar-item',
        index: 1
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:b'
      },
      {
        kind: 'count',
        selector: '.wd-sidebar-item__indicator',
        expected: 1
      }
    ]
  }
])
