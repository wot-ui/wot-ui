const { defineCases } = require('./helpers/assertions')
defineCases('cell-group', [
  {
    id: 'cell-group.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-cell-group__title-text',
        expected: '组 A'
      },
      {
        kind: 'count',
        selector: '.wd-cell',
        expected: 3
      }
    ]
  },
  {
    id: 'cell-group.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-cell-group__title-text',
        expected: '组 A'
      },
      {
        kind: 'count',
        selector: '.wd-cell',
        expected: 3
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-cell-group__title-text',
        expected: '组 B'
      },
      {
        kind: 'count',
        selector: '.wd-cell',
        expected: 4
      }
    ]
  },
  {
    id: 'cell-group.dynamic-border-inheritance',
    title: '动态成员顺序更新继承边框并保留子项覆盖',
    steps: [
      {
        kind: 'count',
        selector: '.wd-cell__border',
        expected: 0
      },
      {
        kind: 'tap',
        selector: '#toggle-border'
      },
      {
        kind: 'count',
        selector: '.wd-cell__border',
        expected: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-cell__border',
        expected: 2
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-cell__border',
        expected: 1
      }
    ]
  }
])
