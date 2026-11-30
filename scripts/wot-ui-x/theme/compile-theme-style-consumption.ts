import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { compileString } from 'sass'
import { initPreContext, preUVueCss } from '@dcloudio/uni-cli-shared'
import type { AnalysedThemeSchema } from './theme-schema'
import type { ComponentStyleToken } from './component-css-tokens'
import { themeVariablesPath, themeVariablesUrl, useInMemoryThemeVariables } from './compile-theme-schema'
import { checkThemeStyleCss, checkThemeStyleNodes, reachableThemeTemplates, reachableThemeStylesheets } from './check-theme-style-css'
import { type ThemeStyleAcceptance, type ThemeStyleCandidate, type ThemeStyleTarget } from './theme-style-assets'

/** 内存编译正在准备的 Sass 开关，不能用磁盘上的上一版生成物核对候选。 */
export function checkCompiledThemeStyles(
  moduleRoot: string,
  outputs: Record<string, string>,
  analysed: AnalysedThemeSchema,
  rows: ComponentStyleToken[],
  accepted: ThemeStyleAcceptance[],
  candidates: ThemeStyleCandidate[] = [],
  all = false
) {
  const components = path.join(moduleRoot, 'components')
  const tokenOwners = new Map(rows.map((row) => [row.name, row.owner]))
  const ownerOf = (name: string) => tokenOwners.get(name)!
  const acceptedByOwner = new Map<string, ThemeStyleAcceptance[]>()
  const candidatesByOwner = new Map<string, ThemeStyleCandidate[]>()
  for (const use of accepted) {
    const owner = ownerOf(use.token)
    if (!acceptedByOwner.has(owner)) acceptedByOwner.set(owner, [])
    acceptedByOwner.get(owner)!.push(use)
  }
  for (const use of candidates) {
    const owner = ownerOf(use.token)
    if (!candidatesByOwner.has(owner)) candidatesByOwner.set(owner, [])
    candidatesByOwner.get(owner)!.push(use)
  }
  const owners = new Set([...acceptedByOwner.keys(), ...candidatesByOwner.keys()])
  for (const owner of fs.readdirSync(components).filter((owner) => owner.startsWith('wd-'))) {
    const stylesheets = reachableThemeStylesheets(moduleRoot, owner)
    const containsTokens = [...stylesheets].some((file) =>
      /theme-use|var\s*\(\s*--wot-/.test(fs.readFileSync(path.join(components, owner, file), 'utf8'))
    )
    if (stylesheets.size && (all || containsTokens)) owners.add(owner)
  }
  const cases: {
    target?: ThemeStyleTarget
    platform: 'h5' | 'app' | 'mp-weixin' | 'app-harmony'
    uts?: 'app-ios' | 'app-android'
    vapor: boolean
  }[] = [
    { target: 'web-vdom', platform: 'h5', vapor: false },
    { target: 'web-vapor', platform: 'h5', vapor: true },
    { target: 'ios-vapor', platform: 'app', uts: 'app-ios', vapor: true },
    { target: 'android-vapor', platform: 'app', uts: 'app-android', vapor: true },
    { platform: 'app', uts: 'app-ios', vapor: false },
    { platform: 'mp-weixin', vapor: false },
    { platform: 'app-harmony', vapor: true }
  ]
  const result: { owner: string; target: string; declared: string[]; consumed: string[] }[] = []
  for (const owner of [...owners].sort()) {
    const reachable = reachableThemeTemplates(moduleRoot, owner)
    const stylesheets = reachableThemeStylesheets(moduleRoot, owner, reachable)
    if (!stylesheets.size) throw new Error('SCSS 准入没有组件样式文件：' + owner)
    const ownerAccepted = acceptedByOwner.get(owner) ?? []
    const ownerCandidates = candidatesByOwner.get(owner) ?? []
    for (const sample of cases) {
      const previousUniAppX = process.env.UNI_APP_X
      const previousDom2 = process.env.UNI_APP_X_DOM2
      let css: string
      try {
        // The installed uni compiler selects Vapor preprocessing through environment flags,
        // not the pre-context object alone. Keep compile checks aligned with HBuilder's build path.
        process.env.UNI_APP_X = 'true'
        process.env.UNI_APP_X_DOM2 = String(sample.vapor)
        initPreContext(sample.platform, { VUE3_VAPOR: sample.vapor }, sample.uts, true)
        const preprocess = (source: string, file: string) => preUVueCss(source, file)
        css = [...stylesheets]
          .map((stylesheet) => {
            const file = path.join(components, owner, stylesheet)
            const source = useInMemoryThemeVariables(fs.readFileSync(file, 'utf8')).replace(
              /(@use\s*['"])[^'"]*\btheme-role(['"])/g,
              '$1wot:theme-role$2'
            )
            return compileString(preprocess(source, file), {
              url: new URL(pathToFileURL(file).href),
              importers: [
                {
                  canonicalize(url) {
                    if (url === 'wot:theme-role' || url === themeVariablesUrl) return new URL(url)
                    const generated = /^(?:wot:|\.\/)?generated\/(theme-(?:role|style)\.generated)$/.exec(url)
                    return generated ? new URL('wot:' + generated[1]) : null
                  },
                  load(url) {
                    if (url.href === themeVariablesUrl) {
                      const variables = outputs[themeVariablesPath]
                      if (variables === undefined) throw new Error('缺少内存 Sass 默认值')
                      return { contents: preprocess(variables, url.href), syntax: 'scss' }
                    }
                    const content =
                      url.href === 'wot:theme-role'
                        ? fs.readFileSync(path.join(moduleRoot, 'styles/_theme-role.scss'), 'utf8')
                        : url.href === 'wot:theme-role.generated'
                        ? fs.readFileSync(path.join(moduleRoot, 'styles/generated/_theme-role.generated.scss'), 'utf8')
                        : outputs['styles/generated/_theme-style.generated.scss']
                    if (content === undefined) throw new Error('缺少内存 Sass 消费表')
                    return { contents: preprocess(content, url.href), syntax: 'scss' }
                  }
                }
              ]
            }).css
          })
          .join('\n')
      } finally {
        if (previousUniAppX === undefined) delete process.env.UNI_APP_X
        else process.env.UNI_APP_X = previousUniAppX
        if (previousDom2 === undefined) delete process.env.UNI_APP_X_DOM2
        else process.env.UNI_APP_X_DOM2 = previousDom2
      }
      const expected = [
        ...ownerAccepted.filter((use) => use.target === sample.target),
        ...ownerCandidates.filter((use) => sample.target && use.targets.includes(sample.target))
      ]
      const templates = new Set(expected.map((use) => use.template ?? owner + '.vue'))
      for (const template of templates) {
        if (!reachable.has(template)) throw new Error('SCSS 准入内部模板不在真实渲染链：' + owner + '/' + template)
        const filename = path.join(components, owner, template)
        checkThemeStyleNodes(
          fs.readFileSync(filename, 'utf8'),
          expected.filter((use) => (use.template ?? owner + '.vue') === template),
          { filename, moduleRoot }
        )
      }
      result.push({
        owner,
        target: sample.target ?? [sample.platform, sample.uts, sample.vapor].join('/'),
        ...checkThemeStyleCss(css, owner, analysed, rows, expected)
      })
    }
  }
  return result
}
