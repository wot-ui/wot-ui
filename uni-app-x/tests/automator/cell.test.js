const { defineCases } = require('./helpers/assertions')
defineCases('cell', [
  {
    id: 'cell.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-cell__value',
        expected: '旧值'
      },
      {
        kind: 'tap',
        selector: '.wd-cell'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'clicks:0'
      }
    ]
  },
  {
    id: 'cell.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-cell__value',
        expected: '旧值'
      },
      {
        kind: 'tap',
        selector: '.wd-cell'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'clicks:0'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-cell__value',
        expected: '新值'
      },
      {
        kind: 'tap',
        selector: '.wd-cell'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'clicks:1'
      }
    ]
  },
  {
    id: 'cell.is-link-update',
    title: 'isLink 动态切换箭头与点击事件',
    steps: [
      {
        kind: 'count',
        selector: '.wd-cell__arrow',
        expected: 0
      },
      {
        kind: 'tap',
        selector: '.wd-cell'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'clicks:0'
      },
      {
        kind: 'tap',
        selector: '#toggle-link'
      },
      {
        kind: 'count',
        selector: '.wd-cell__arrow',
        expected: 1
      },
      {
        kind: 'tap',
        selector: '.wd-cell'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'clicks:1'
      },
      {
        kind: 'tap',
        selector: '#toggle-link'
      },
      {
        kind: 'count',
        selector: '.wd-cell__arrow',
        expected: 0
      },
      {
        kind: 'tap',
        selector: '.wd-cell'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'clicks:1'
      }
    ]
  }
])
