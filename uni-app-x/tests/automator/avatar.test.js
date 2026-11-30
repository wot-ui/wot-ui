const { defineCases } = require('./helpers/assertions')
defineCases('avatar', [
  {
    id: 'avatar.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-avatar__text',
        expected: 'A'
      },
      {
        kind: 'size',
        selector: '.wd-avatar',
        property: 'width',
        expected: 40,
        tolerance: 1
      }
    ]
  },
  {
    id: 'avatar.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-avatar__text',
        expected: 'A'
      },
      {
        kind: 'size',
        selector: '.wd-avatar',
        property: 'width',
        expected: 40,
        tolerance: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-avatar__text',
        expected: 'B'
      },
      {
        kind: 'size',
        selector: '.wd-avatar',
        property: 'width',
        expected: 64,
        tolerance: 1
      }
    ]
  }
])
