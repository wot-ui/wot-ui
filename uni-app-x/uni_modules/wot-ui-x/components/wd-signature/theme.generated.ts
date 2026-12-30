// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。
import { decodeThemeRoles } from '../../styles/theme-role-core'

export const signatureTheme = decodeThemeRoles(
  'signature-',
  '.wd-signature--',
  ['signature.content', 'signature.footer'],
  ['border', 'margin-top', 'border-radius'],
  {
    border: [0, 0, '', '.wd-signature__content'],
    'footer-margin-top': [1, 1, '', '.wd-signature__footer'],
    radius: [0, 2, '', '.wd-signature__content']
  }
)
