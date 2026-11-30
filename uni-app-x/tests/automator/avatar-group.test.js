const { defineCases } = require('./helpers/assertions')
defineCases('avatar-group', [
  {
    id: 'avatar-group.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'count',
        selector: '.wd-avatar__text',
        expected: 2
      },
      {
        kind: 'text',
        selector: '.wd-avatar__text',
        index: 1,
        expected: '更多'
      },
      {
        kind: 'count',
        selector: '.wd-avatar__group-item',
        expected: 3
      }
    ]
  },
  {
    id: 'avatar-group.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'count',
        selector: '.wd-avatar__text',
        expected: 2
      },
      {
        kind: 'text',
        selector: '.wd-avatar__text',
        index: 1,
        expected: '更多'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-avatar__text',
        expected: 3
      },
      {
        kind: 'count',
        selector: '.wd-avatar__group-item',
        expected: 3
      }
    ]
  }
])
