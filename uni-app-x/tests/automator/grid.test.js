const { defineCases } = require('./helpers/assertions')
defineCases('grid', [
  {
    id: 'grid.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'count',
        selector: '.wd-grid-item',
        expected: 4
      },
      {
        kind: 'ratio',
        selector: '.wd-grid-item',
        index: 0,
        parentSelector: '#grid-column',
        expected: 0.5,
        tolerance: 0.01
      },
      {
        kind: 'ratio',
        selector: '.wd-grid-item',
        index: 1,
        parentSelector: '#grid-column',
        expected: 0.5,
        tolerance: 0.01
      }
    ]
  },
  {
    id: 'grid.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'count',
        selector: '.wd-grid-item',
        expected: 4
      },
      {
        kind: 'ratio',
        selector: '.wd-grid-item',
        index: 0,
        parentSelector: '#grid-column',
        expected: 0.5,
        tolerance: 0.01
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'ratio',
        selector: '.wd-grid-item',
        index: 0,
        parentSelector: '#grid-column',
        expected: 1,
        tolerance: 0.01
      },
      {
        kind: 'ratio',
        selector: '.wd-grid-item',
        index: 1,
        parentSelector: '#grid-column',
        expected: 1,
        tolerance: 0.01
      }
    ]
  },
  {
    id: 'grid.dynamic-member-count',
    title: '成员增删后按实时数量重算列宽',
    steps: [
      {
        kind: 'count',
        selector: '.wd-grid-item',
        expected: 4
      },
      {
        kind: 'ratio',
        selector: '.wd-grid-item',
        index: 2,
        parentSelector: '#grid-auto',
        expected: 0.5,
        tolerance: 0.01
      },
      {
        kind: 'tap',
        selector: '#toggle-third'
      },
      {
        kind: 'count',
        selector: '.wd-grid-item',
        expected: 5
      },
      {
        kind: 'ratio',
        selector: '.wd-grid-item',
        index: 2,
        parentSelector: '#grid-auto',
        expected: 1 / 3,
        tolerance: 0.01
      },
      {
        kind: 'ratio',
        selector: '.wd-grid-item',
        index: 4,
        parentSelector: '#grid-auto',
        expected: 1 / 3,
        tolerance: 0.01
      },
      {
        kind: 'tap',
        selector: '#toggle-third'
      },
      {
        kind: 'count',
        selector: '.wd-grid-item',
        expected: 4
      },
      {
        kind: 'ratio',
        selector: '.wd-grid-item',
        index: 2,
        parentSelector: '#grid-auto',
        expected: 0.5,
        tolerance: 0.01
      }
    ]
  }
])
