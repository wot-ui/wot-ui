/** 旧组件 SCSS 的局部令牌映射。公共生成接管后同名键优先，不伪造已生成状态。 */
export function resolveFloatingAppearance(tokens: Record<string, string>, name: 'popover' | 'tooltip') {
  const value = (suffix: string, dependency: string, fallback: string) => tokens[`${name}-${suffix}`] ?? tokens[dependency] ?? fallback
  const shadow = '0 12px 48px 16px rgba(39, 43, 59, 0.03), 0 9px 28px 8px rgba(39, 43, 59, 0.05), 0 5px 12px 4px rgba(39, 43, 59, 0.06)'
  const arrowShadow = value('arrow-box-shadow', '', shadow)
  return {
    bg: value('bg', 'filled-oppo', '#ffffff'),
    color: value('color', 'text-secondary', '#595959'),
    radius: value('radius', 'radius-main', '4px'),
    fontSize: value('font-size', 'typography-body-size-main', '14px'),
    lineHeight: value('line-height', 'typography-body-line-height-size-main', '22px'),
    padding: value('padding', 'padding-loose', '16px'),
    zIndex: value('z-index', '', '500'),
    arrowSize: value('arrow-size', 'n-8', '8px'),
    shadow: value('box-shadow', '', shadow),
    // CSS 边框三角形的阴影按矩形绘制。默认仅用面板阴影，保留主题显式配置。
    arrowShadow: arrowShadow === shadow ? 'none' : arrowShadow,
    closeSize: value('close-icon-size', 'n-12', '12px'),
    closeColor: value('close-icon-color', 'icon-secondary', '#595959'),
    closePadding: value('close-icon-padding', 'padding-super-tight', '4px'),
    menuIconSize: tokens['popover-menu-icon-size'] ?? tokens['n-18'] ?? '18px',
    menuIconMargin: tokens['popover-menu-icon-margin-right'] ?? tokens['spacing-super-tight'] ?? '4px',
    borderColor: tokens['popover-border-color'] ?? tokens['border-main'] ?? '#ebedf0'
  }
}
