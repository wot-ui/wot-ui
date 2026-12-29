import { defineThemeContract } from '../../styles/theme-contract'

export default defineThemeContract({
  roles: {
    height: { token: 'loadmore-height', property: 'min-height', consumer: 'loadmore.root' },
    'color-root': { token: 'loadmore-color', property: 'color', consumer: 'loadmore.root' },
    'color-text': { token: 'loadmore-color', property: 'color', consumer: 'loadmore.root' },
    'font-size-refresh': { token: 'loadmore-font-size', property: 'font-size', consumer: 'loadmore.root' },
    'font-size-text': { token: 'loadmore-font-size', property: 'font-size', consumer: 'loadmore.root' },
    'line-height-refresh': { token: 'loadmore-line-height', property: 'line-height', consumer: 'loadmore.root' },
    'line-height-text': { token: 'loadmore-line-height', property: 'line-height', consumer: 'loadmore.root' },
    'loading-size-width': { token: 'loadmore-loading-size', property: 'width', consumer: 'loadmore.loading' },
    'loading-size-height': { token: 'loadmore-loading-size', property: 'height', consumer: 'loadmore.loading' },
    'refresh-font-size': { token: 'loadmore-refresh-font-size', property: 'font-size', consumer: 'loadmore.refresh' },
    // more 状态 action 模式复用主色令牌突出可点击语义，新增落点通过具体值动态主题回退
    'more-action-color': {
      token: 'loadmore-refresh-color',
      property: 'color',
      consumer: 'loadmore.more-action',
      concreteOnly: true
    }
  }
})
