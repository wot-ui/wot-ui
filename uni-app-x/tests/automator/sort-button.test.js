const { defineCases } = require('./helpers/assertions')
defineCases('sort-button', [
  {
    id: 'sort-button.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-sort-button__text',
        expected: '排序'
      }
    ]
  },
  {
    id: 'sort-button.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-sort-button__text',
        expected: '排序'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-sort-button__text',
        expected: '价格'
      },
      {
        kind: 'tap',
        selector: '.wd-sort-button'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:1'
      }
    ]
  }
])
