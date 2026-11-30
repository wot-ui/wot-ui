const { defineCases } = require('./helpers/assertions')
defineCases('table-column', [
  {
    id: 'table-column.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-table__header-text',
        expected: '姓名'
      },
      {
        kind: 'text',
        selector: '.wd-table__value',
        expected: '张三'
      },
      {
        kind: 'count',
        selector: '.wd-table__value',
        expected: 2
      }
    ]
  },
  {
    id: 'table-column.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-table__header-text',
        expected: '姓名'
      },
      {
        kind: 'text',
        selector: '.wd-table__value',
        expected: '张三'
      },
      {
        kind: 'count',
        selector: '.wd-table__value',
        expected: 2
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-table__header-text',
        expected: '新姓名'
      },
      {
        kind: 'text',
        selector: '.wd-table__value',
        expected: '李四'
      },
      {
        kind: 'count',
        selector: '.wd-table__value',
        expected: 1
      }
    ]
  }
])
