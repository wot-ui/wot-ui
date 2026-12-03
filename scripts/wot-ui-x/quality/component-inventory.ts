import { readdirSync } from 'node:fs'
import { getDocsComponentSidebar } from '../../../uni-app/src/config/component-catalog'

export const childComponents: Record<string, string[]> = {
  avatar: ['wd-avatar-group'],
  cell: ['wd-cell-group'],
  checkbox: ['wd-checkbox-group'],
  collapse: ['wd-collapse-item'],
  'drop-menu': ['wd-drop-menu-item'],
  form: ['wd-form-item'],
  grid: ['wd-grid-item'],
  'index-bar': ['wd-index-anchor'],
  layout: ['wd-col'],
  navbar: ['wd-navbar-capsule'],
  radio: ['wd-radio-group'],
  sidebar: ['wd-sidebar-item'],
  steps: ['wd-step'],
  sticky: ['wd-sticky-box'],
  swiper: ['wd-swiper-nav'],
  tabbar: ['wd-tabbar-item'],
  table: ['wd-table-column'],
  tabs: ['wd-tab']
}

export const internalComponents: Record<string, string> = {
  'wd-portal-host': 'RootPortal、Overlay 等页面级浮层的运行时宿主，无经典版公开文档页，也不供业务页面直接使用'
}

export const catalogSlugs = getDocsComponentSidebar('zh-CN')
  .flatMap((group) => group.items.map((item) => item.link.replace('/component/', '')))
  .filter((slug) => !slug.startsWith('use-'))
  .sort()

export const expectedPublicComponents = catalogSlugs
  .flatMap((slug) => [slug === 'layout' ? 'wd-row' : `wd-${slug}`, ...(childComponents[slug] ?? [])])
  .sort()
export const expectedDirectories = [...expectedPublicComponents, ...Object.keys(internalComponents)].sort()

export function listComponentDirectories(path: string) {
  return readdirSync(path, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
}
