const { defineCases } = require('./helpers/assertions')
defineCases('grid-item', [
  {
    id: 'grid-item.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-grid-item__text',
        expected: '旧网格'
      }
    ]
  },
  {
    id: 'grid-item.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-grid-item__text',
        expected: '旧网格'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-grid-item__text',
        expected: '新网格'
      }
    ]
  },
  {
    id: 'grid-item.parent-clickable-update',
    title: '父级 clickable 动态控制子项点击事件',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-grid-item'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'clicks:0'
      },
      {
        kind: 'tap',
        selector: '#toggle-clickable'
      },
      {
        kind: 'tap',
        selector: '.wd-grid-item'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'clicks:1'
      },
      {
        kind: 'tap',
        selector: '#toggle-clickable'
      },
      {
        kind: 'tap',
        selector: '.wd-grid-item'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'clicks:1'
      }
    ]
  }
])
