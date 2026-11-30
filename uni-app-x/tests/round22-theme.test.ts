import { describe, expect, it } from 'vitest'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { resolveWatermarkTokens } from '../uni_modules/wot-ui-x/components/wd-watermark/local-tokens'

describe('第二十二轮主题令牌消费', () => {
  it.each(['light', 'dark'] as const)('%s 主题支持六个组件令牌覆盖并输出具体值', (mode) => {
    const theme = resolveTheme(mode, {
      signatureBg: '#123456',
      signatureRadius: '9px',
      signatureBorder: '2px solid #abcdef',
      signatureFooterMarginTop: '13px',
      signatureButtonMarginLeft: '17px',
      watermarkOpacity: '0'
    })
    expect(Object.fromEntries(Object.entries(theme).filter(([name]) => name.startsWith('signature-')))).toEqual({
      'signature-bg': '#123456',
      'signature-radius': '9px',
      'signature-border': '2px solid #abcdef',
      'signature-footer-margin-top': '13px',
      'signature-button-margin-left': '17px'
    })
    expect(resolveWatermarkTokens(theme)).toEqual({ opacity: '0' })
  })
})
