const { defineCases } = require('./helpers/assertions')
defineCases('notice-bar', [
  {
    id: 'notice-bar.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-notice-bar__text',
        expected: '第一条公告'
      }
    ]
  },
  {
    id: 'notice-bar.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-notice-bar__text',
        expected: '第一条公告'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-notice-bar__text',
        expected: '第二条公告'
      },
      {
        kind: 'tap',
        selector: '.wd-notice-bar__close'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'closed:1'
      },
      {
        kind: 'count',
        selector: '.wd-notice-bar',
        expected: 0
      }
    ]
  },
  {
    id: 'notice-bar.click-payload',
    title: '点击正文返回当前项索引与文案',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-notice-bar__content'
      },
      {
        kind: 'text',
        selector: '#click-event',
        expected: 'click:0:第一条公告'
      }
    ]
  }
])
