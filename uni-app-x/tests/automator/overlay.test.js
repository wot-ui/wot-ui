const { defineCases } = require('./helpers/assertions')
defineCases('overlay', [
  {
    id: 'overlay.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'count',
        selector: '.wd-overlay',
        expected: 0
      }
    ]
  },
  {
    id: 'overlay.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'count',
        selector: '.wd-overlay',
        expected: 0
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-overlay',
        expected: 1
      },
      { kind: 'style', selector: '.wd-overlay', property: 'opacity', expected: '1' },
      { kind: 'style', selector: '.wd-overlay', property: 'z-index', expected: '20' },
      { kind: 'laidOut', selector: '.wd-overlay', expected: true },
      { kind: 'laidOut', selector: '#content', expected: true },
      {
        kind: 'tap',
        selector: '#content'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'clicks:0'
      },
      {
        kind: 'count',
        selector: '.wd-overlay',
        expected: 1
      },
      {
        kind: 'tap',
        selector: '.wd-overlay'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'clicks:1'
      },
      {
        kind: 'count',
        selector: '.wd-overlay',
        expected: 0
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-overlay',
        expected: 1
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'clicks:1'
      }
    ]
  }
])
