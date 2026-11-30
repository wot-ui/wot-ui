const { defineCases } = require('./helpers/assertions')
defineCases('steps', [
  {
    id: 'steps.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-step__title',
        expected: '第一步'
      },
      {
        kind: 'count',
        selector: '.wd-step',
        expected: 2
      }
    ]
  },
  {
    id: 'steps.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-step__title',
        expected: '第一步'
      },
      {
        kind: 'count',
        selector: '.wd-step',
        expected: 2
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-step__title',
        expected: '已完成'
      },
      {
        kind: 'count',
        selector: '.wd-step',
        expected: 2
      }
    ]
  }
])
