// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import type { ThemeRoleMap } from '../../styles/theme-role'

export const signatureTheme = {
  border: { token: 'signature-border', consumer: 'signature.content', property: 'border', selector: '.wd-signature__content' },
  'footer-margin-top': {
    token: 'signature-footer-margin-top',
    consumer: 'signature.footer',
    property: 'margin-top',
    selector: '.wd-signature__footer'
  },
  radius: { token: 'signature-radius', consumer: 'signature.content', property: 'border-radius', selector: '.wd-signature__content' }
} as const satisfies ThemeRoleMap
