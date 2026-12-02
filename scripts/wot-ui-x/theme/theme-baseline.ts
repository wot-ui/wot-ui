export function normalizeThemeBaseline(values: Record<string, string>): Record<string, string> {
  const normalized = { ...values }
  const gradient = normalized['table-shadow-gradient']
  if (gradient !== undefined) normalized['table-shadow-gradient'] = gradient.replace(/^linear-gradient\(to left,/, 'linear-gradient(270deg,')
  return normalized
}

/** 经典版 Tabs 新增项的冻结默认表达式，只用于校验，独立于 X Schema。 */
export const classicTabsAdditions: Record<string, string> = {
  'tabs-duration': '0.3s',
  'tabs-map-arrow-color': '$icon-secondary',
  'tabs-map-arrow-size': '$n-16',
  'tabs-map-body-bg': '$filled-oppo',
  'tabs-map-body-padding': '$padding-loose $padding-extra-loose',
  'tabs-map-btn-before-bg': 'linear-gradient(270deg, $filled-oppo 0%, $base-transparent 100%)',
  'tabs-map-btn-height': '$n-44',
  'tabs-map-btn-width': '$n-44',
  'tabs-map-color': '$text-main',
  'tabs-map-header-font-size': '$typography-body-size-extra-large',
  'tabs-map-header-line-height': '$typography-body-line-height-size-extra-large',
  'tabs-map-header-padding': '$padding-main $padding-extra-loose',
  'tabs-map-modal-bg': '$opac-7_55',
  'tabs-map-nav-btn-bg': '$filled-bottom',
  'tabs-map-nav-btn-color': '$text-main',
  'tabs-map-nav-btn-disabled-opacity': '$opacity-disabled',
  'tabs-map-nav-btn-font-size': '$typography-body-size-ultra-large',
  'tabs-map-nav-btn-gap': '$spacing-main',
  'tabs-map-nav-btn-line-height': '$typography-body-line-height-size-ultra-large',
  'tabs-map-nav-btn-padding': '$padding-tight $padding-extra-loose',
  'tabs-map-nav-btn-radius': '$radius-main',
  'tabs-nav-sticky-width': '100vw'
}

export function withClassicTabsDefaults(historical: Record<string, string>): Record<string, string> {
  const values = { ...historical }
  for (const [name, expression] of Object.entries(classicTabsAdditions)) {
    values[name] = expression.replace(/\$([\w-]+)/g, (_, dependency: string) => {
      if (!Object.prototype.hasOwnProperty.call(historical, dependency)) throw new Error('缺少经典 Tabs 主题依赖：' + dependency)
      return historical[dependency]
    })
  }
  return values
}
