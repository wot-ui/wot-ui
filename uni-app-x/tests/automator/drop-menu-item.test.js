const { defineCases } = require('./helpers/assertions')
defineCases('drop-menu-item', [
  {
    id: 'drop-menu-item.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-drop-menu__option'
      },
      {
        kind: 'count',
        selector: '.wd-drop-item__option',
        expected: 0
      }
    ]
  },
  {
    id: 'drop-menu-item.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-drop-menu__option'
      },
      {
        kind: 'count',
        selector: '.wd-drop-item__option',
        expected: 0
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '.wd-drop-menu__option'
      },
      {
        kind: 'text',
        selector: '.wd-drop-item__title-text',
        expected: '选项乙'
      },
      {
        kind: 'tap',
        selector: '.wd-drop-item__option'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'b'
      },
      {
        kind: 'text',
        selector: '#selection',
        expected: 'b:选项乙'
      }
    ]
  }
])
