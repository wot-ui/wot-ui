const { defineCases } = require('./helpers/assertions')
defineCases('swiper-nav', [
  {
    id: 'swiper-nav.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-swiper-nav__fraction-text',
        expected: '1/3'
      },
      {
        kind: 'tap',
        selector: '.wd-swiper-nav__btn--next'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'next'
      }
    ]
  },
  {
    id: 'swiper-nav.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-swiper-nav__fraction-text',
        expected: '1/3'
      },
      {
        kind: 'tap',
        selector: '.wd-swiper-nav__btn--next'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'next'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-swiper-nav__fraction-text',
        expected: '2/3'
      },
      {
        kind: 'tap',
        selector: '.wd-swiper-nav__btn--prev'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'prev'
      }
    ]
  }
])
