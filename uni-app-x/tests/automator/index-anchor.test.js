const { defineCases } = require('./helpers/assertions')
defineCases('index-anchor', [
  {
    id: 'index-anchor.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-index-anchor__text',
        expected: 'A'
      },
      {
        kind: 'count',
        selector: '.wd-index-bar__index',
        expected: 1
      }
    ]
  },
  {
    id: 'index-anchor.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-index-anchor__text',
        expected: 'A'
      },
      {
        kind: 'count',
        selector: '.wd-index-bar__index',
        expected: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-index-anchor__text',
        expected: 'B'
      },
      {
        kind: 'count',
        selector: '.wd-index-bar__index',
        expected: 2
      }
    ]
  }
])
