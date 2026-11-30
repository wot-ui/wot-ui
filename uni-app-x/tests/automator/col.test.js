const { defineCases } = require('./helpers/assertions')
defineCases('col', [
  {
    id: 'col.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'ratio',
        selector: '.wd-col',
        parentSelector: '.wd-row',
        expected: 0.5,
        tolerance: 0.01
      },
      {
        kind: 'offsetRatio',
        selector: '.wd-col',
        parentSelector: '.wd-row',
        expected: 0.25,
        tolerance: 0.01
      }
    ]
  },
  {
    id: 'col.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'ratio',
        selector: '.wd-col',
        parentSelector: '.wd-row',
        expected: 0.5,
        tolerance: 0.01
      },
      {
        kind: 'offsetRatio',
        selector: '.wd-col',
        parentSelector: '.wd-row',
        expected: 0.25,
        tolerance: 0.01
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'ratio',
        selector: '.wd-col',
        parentSelector: '.wd-row',
        expected: 1,
        tolerance: 0.01
      },
      {
        kind: 'offsetRatio',
        selector: '.wd-col',
        parentSelector: '.wd-row',
        expected: 0,
        tolerance: 0.01
      }
    ]
  },
  {
    id: 'col.gutter-update',
    title: 'Row gutter 动态更新为列分配真实左右留白',
    steps: [
      {
        kind: 'tap',
        selector: '#toggle-gutter'
      },
      {
        kind: 'style',
        selector: '.wd-col',
        property: 'padding-left',
        expected: '10px'
      },
      {
        kind: 'style',
        selector: '.wd-col',
        property: 'padding-right',
        expected: '10px'
      }
    ]
  }
])
