const { defineCases } = require('./helpers/assertions')
defineCases('card', [
  {
    id: 'card.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-card__title-text',
        expected: '初始标题'
      },
      {
        kind: 'text',
        selector: '#body',
        expected: '正文'
      },
      {
        kind: 'text',
        selector: '#footer',
        expected: '底部'
      },
      {
        kind: 'count',
        selector: '.wd-card__content-border',
        expected: 0
      }
    ]
  },
  {
    id: 'card.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-card__title-text',
        expected: '初始标题'
      },
      {
        kind: 'text',
        selector: '#body',
        expected: '正文'
      },
      {
        kind: 'text',
        selector: '#footer',
        expected: '底部'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-card__title-text',
        expected: '新标题'
      },
      {
        kind: 'count',
        selector: '.wd-card__content-border',
        expected: 1
      },
      {
        kind: 'text',
        selector: '#body',
        expected: '正文'
      },
      {
        kind: 'text',
        selector: '#footer',
        expected: '底部'
      }
    ]
  }
])
