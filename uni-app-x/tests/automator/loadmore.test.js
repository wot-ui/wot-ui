const { defineCases } = require('./helpers/assertions')
defineCases('loadmore', [
  {
    id: 'loadmore.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-loadmore__text',
        expected: '加载中'
      },
      {
        kind: 'tap',
        selector: '.wd-loadmore'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'reloads:0'
      }
    ]
  },
  {
    id: 'loadmore.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-loadmore__text',
        expected: '加载中'
      },
      {
        kind: 'tap',
        selector: '.wd-loadmore'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'reloads:0'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-loadmore__text',
        expected: '加载失败'
      },
      {
        kind: 'tap',
        selector: '.wd-loadmore'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'reloads:1'
      }
    ]
  },
  {
    id: 'loadmore.error-finished-empty-state',
    title: '失败态重试仅派发事件且完成与无状态正确呈现',
    steps: [
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '.wd-loadmore'
      },
      {
        kind: 'tap',
        selector: '.wd-loadmore'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'reloads:2'
      },
      {
        kind: 'text',
        selector: '.wd-loadmore__text',
        expected: '加载失败'
      },
      {
        kind: 'tap',
        selector: '#finished'
      },
      {
        kind: 'text',
        selector: '.wd-loadmore__text',
        expected: '全部加载完成'
      },
      {
        kind: 'tap',
        selector: '.wd-loadmore'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'reloads:2'
      },
      {
        kind: 'tap',
        selector: '#empty-state'
      },
      {
        kind: 'count',
        selector: '.wd-loadmore__text',
        expected: 0
      }
    ]
  }
])
