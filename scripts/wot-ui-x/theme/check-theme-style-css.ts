/** 编译后的单层消费与准入双向核对；使用工作区已锁定的 Vite/PostCSS 和 Vue 编译器。 */
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import type { AnalysedThemeSchema } from './theme-schema'
import type { ComponentStyleToken } from './component-css-tokens'
import { themeStyleUseKey, type ThemeStyleUse } from './theme-style-assets'

interface CssNode {
  type: string
  selector?: string
  prop?: string
  value?: string
  text?: string
  nodes?: CssNode[]
}
interface TemplateNode {
  type: number
  tag?: string
  props?: { type: number; name: string; value?: { content: string }; arg?: { content: string }; exp?: { content: string } }[]
  children?: TemplateNode[]
}
const requireModule = createRequire(__filename)
const requireBuild = createRequire(requireModule.resolve('vite'))
const postcss = requireBuild('postcss') as { parse(source: string): CssNode }
const compilerDom = requireBuild('@vue/compiler-dom') as { parse(source: string): TemplateNode }
const compilerSfc = requireBuild('@vue/compiler-sfc') as {
  parse(source: string): {
    descriptor: { template?: { content: string }; scriptSetup?: { content: string }; styles?: { content: string; src?: string }[] }
  }
}
const flatBem = /^\.wd-[a-z\d]+(?:-[a-z\d]+)*(?:__[a-z\d]+(?:-[a-z\d]+)*)?(?:--[a-z\d]+(?:-[a-z\d]+)*)?$/
const normal = (value: string) => value.replace(/\s+/g, ' ').trim()
function fail(message: string): never {
  throw new Error('SCSS 消费：' + message)
}

/** 内部 SFC 必须由主组件静态导入并实际出现在模板，不能用未挂载的假模板满足准入。 */
export function reachableThemeTemplates(moduleRoot: string, owner: string): Set<string> {
  const directory = path.resolve(moduleRoot, 'components', owner)
  const realDirectory = fs.realpathSync(directory)
  const reachable = new Set<string>()
  function visit(filename: string) {
    const relative = path.relative(directory, filename)
    if (relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) return
    const name = relative.split(path.sep).join('/')
    if (reachable.has(name)) return
    const realRelative = path.relative(realDirectory, fs.realpathSync(filename))
    if (realRelative.startsWith('..' + path.sep) || path.isAbsolute(realRelative)) return
    reachable.add(name)
    const descriptor = compilerSfc.parse(fs.readFileSync(filename, 'utf8')).descriptor
    const tags = new Set<string>()
    function walk(node: TemplateNode) {
      if (node.type === 1) tags.add(node.tag!)
      for (const child of node.children ?? []) walk(child)
    }
    walk(compilerDom.parse(descriptor.template?.content ?? ''))
    const script = ts.createSourceFile(filename, descriptor.scriptSetup?.content ?? '', ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
    for (const statement of script.statements) {
      if (
        !ts.isImportDeclaration(statement) ||
        !ts.isStringLiteral(statement.moduleSpecifier) ||
        !statement.importClause?.name ||
        statement.importClause.isTypeOnly
      )
        continue
      const name = statement.importClause.name.text
      if (!tags.has(name) && !tags.has(name.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase())) continue
      if (/^\.\.?\//.test(statement.moduleSpecifier.text) && statement.moduleSpecifier.text.endsWith('.vue'))
        visit(path.resolve(path.dirname(filename), statement.moduleSpecifier.text))
    }
  }
  visit(path.join(directory, owner + '.vue'))
  return reachable
}

/** 内层样式只从真实渲染链的 SFC 及其显式 index.scss 引用收集，不扫描未使用的子目录。 */
export function reachableThemeStylesheets(moduleRoot: string, owner: string, templates = reachableThemeTemplates(moduleRoot, owner)): Set<string> {
  const directory = path.resolve(moduleRoot, 'components', owner)
  const result = new Set<string>()
  if (fs.existsSync(path.join(directory, 'index.scss'))) result.add('index.scss')
  for (const template of templates) {
    if (!template.includes('/')) continue
    const descriptor = compilerSfc.parse(fs.readFileSync(path.join(directory, template), 'utf8')).descriptor
    if (!descriptor.styles?.some((style) => style.src === './index.scss' || /@(?:use|import)\s+(['"])\.\/index(?:\.scss)?\1/.test(style.content)))
      continue
    const stylesheet = path.posix.join(path.posix.dirname(template), 'index.scss')
    if (!fs.existsSync(path.join(directory, stylesheet))) fail('内部模板引用的样式不存在：' + owner + '/' + stylesheet)
    const realRelative = path.relative(fs.realpathSync(directory), fs.realpathSync(path.join(directory, stylesheet)))
    if (realRelative.startsWith('..' + path.sep) || path.isAbsolute(realRelative)) fail('内部样式越过组件目录：' + owner + '/' + stylesheet)
    result.add(stylesheet)
  }
  return result
}

/** 状态修饰仍由运行期和平台证据核对；静态检查要求相应基础类落在声明的真实节点。 */
export function checkThemeStyleNodes(source: string, uses: ThemeStyleUse[], context?: { filename: string; moduleRoot: string }) {
  const descriptor = compilerSfc.parse(source).descriptor
  const template = descriptor.template?.content
  if (!template && uses.length) fail('组件缺少 template')
  const nodes: TemplateNode[] = []
  function visit(node: TemplateNode) {
    if (node.type === 1) nodes.push(node)
    for (const child of node.children ?? []) visit(child)
  }
  visit(compilerDom.parse(template ?? ''))
  const bound = (node: TemplateNode, name: string) =>
    node.props?.some((prop) => prop.type === 7 && prop.name === 'bind' && prop.arg?.content === name)
  const matching = (selector: string, customClass = false) => {
    const base = selector.slice(1).split('--')[0]
    const anchor = new RegExp('(^|[^a-zA-Z0-9_-])' + base + '(?![a-zA-Z0-9_-])')
    const script = descriptor.scriptSetup?.content ?? ''
    /** 计算类函数的返回数组不直接出现在模板；把其函数体/常量定义并入匹配文本。 */
    const withComputed = (value: string) => {
      let text = value
      for (let pass = 0; pass < 3; pass++) {
        let added = ''
        for (const name of new Set(text.match(/\b[A-Za-z_$][\w$]*\b/g) ?? [])) {
          const constant = new RegExp(`(?:const|let|var)\\s+${name}\\s*=\\s*([\\s\\S]*?)(?=\\n(?:const|let|var|function)\\s|$)`)
          const constantMatch = constant.exec(script)
          if (constantMatch) added += '\n' + constantMatch[1]
          const fn = new RegExp(`function\\s+${name}\\s*\\([^)]*\\)[^{]*\\{([\\s\\S]*?)\\n\\}`)
          const fnMatch = fn.exec(script)
          if (fnMatch) added += '\n' + fnMatch[1]
        }
        if (!added) break
        text += added
      }
      return text
    }
    return nodes.filter((node) =>
      node.props?.some((prop) => {
        const value =
          prop.type === 6 && prop.name === (customClass ? 'custom-class' : 'class')
            ? prop.value?.content
            : !customClass && prop.type === 7 && prop.name === 'bind' && prop.arg?.content === 'class'
            ? prop.exp?.content
            : undefined
        return value !== undefined && anchor.test(withComputed(value))
      })
    )
  }
  function forwardedTags(filename: string, customClass = false) {
    if (!context) fail('适配节点检查缺少源码上下文')
    const tags = new Set<string>()
    const script = ts.createSourceFile(context.filename, descriptor.scriptSetup?.content ?? '', ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
    for (const statement of script.statements) {
      if (
        ts.isImportDeclaration(statement) &&
        ts.isStringLiteral(statement.moduleSpecifier) &&
        statement.importClause?.name &&
        !statement.importClause.isTypeOnly &&
        path.resolve(path.dirname(context.filename), statement.moduleSpecifier.text) === filename
      ) {
        const name = statement.importClause.name.text
        tags.add(name)
        tags.add(name.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase())
      }
    }
    const resolver = compilerSfc.parse(fs.readFileSync(filename, 'utf8')).descriptor
    const roots = compilerDom.parse(resolver.template?.content ?? '').children?.filter((node) => node.type === 1)
    if (roots?.length !== 1 || roots[0].tag !== 'view' || /inheritAttrs\s*:\s*false/.test(resolver.scriptSetup?.content ?? ''))
      fail('样式接收组件不再是透传样式的单一 view：' + filename)
    if (customClass) {
      const binding = roots[0].props?.find((prop) => prop.type === 7 && prop.name === 'bind' && prop.arg?.content === 'class')?.exp?.content
      let forwards = false
      if (binding) {
        const expression = ts.createSourceFile(filename + '.class.ts', '(' + binding + ')', ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
        const visit = (node: ts.Node) => {
          if (
            ts.isPropertyAccessExpression(node) &&
            ts.isIdentifier(node.expression) &&
            node.expression.text === 'props' &&
            node.name.text === 'customClass'
          )
            forwards = true
          ts.forEachChild(node, visit)
        }
        visit(expression)
      }
      if (!forwards) fail('接收组件根节点未显式绑定 props.customClass：' + filename)
    }
    return tags
  }
  const resolverTags = uses.some((use) => use.via === 'style-resolver')
    ? forwardedTags(path.join(context?.moduleRoot ?? '', 'styles/style-resolver.vue'))
    : new Set<string>()
  for (const use of uses) {
    const componentTags =
      use.via === 'component-root'
        ? forwardedTags(path.join(context?.moduleRoot ?? '', 'components', use.component!, use.component! + '.vue'))
        : new Set<string>()
    const found = matching(use.selector).some((node) =>
      use.via === 'style-resolver'
        ? resolverTags.has(node.tag!) && bound(node, 'key') && bound(node, 'revision')
        : use.via === 'component-root'
        ? componentTags.has(node.tag!)
        : node.tag === use.node
    )
    const forwardedCustomClass =
      !found &&
      use.via === 'component-root' &&
      matching(use.selector, true).some((node) =>
        forwardedTags(path.join(context?.moduleRoot ?? '', 'components', use.component!, use.component! + '.vue'), true).has(node.tag!)
      )
    if (!found && !forwardedCustomClass) fail('基础类未落在真实节点：' + use.node + '/' + use.selector)
    for (const output of use.outputs ?? []) {
      const owner = use.selector.slice(1).split(/__|--/)[0]
      if (output.template && (!context || !reachableThemeTemplates(context.moduleRoot, owner).has(output.template)))
        fail('内部输出模板不在真实挂载链：' + output.template)
      const outputFile = output.template
        ? path.join(context!.moduleRoot, 'components', owner, output.template)
        : path.join(context?.moduleRoot ?? '', 'components', output.node, output.node + '.vue')
      const outputTags = output.kind === 'component-prop' ? forwardedTags(outputFile) : new Set([output.node])
      const direct = matching(output.selector).some((node) => outputTags.has(node.tag!) && bound(node, output.property))
      const custom =
        !direct &&
        output.kind === 'component-prop' &&
        matching(output.selector, true).some((node) => forwardedTags(outputFile, true).has(node.tag!) && bound(node, output.property))
      if (!direct && !custom) fail('适配输出缺少实际节点/绑定属性：' + output.selector + '/' + output.property)
    }
  }
}

export function checkThemeStyleCss(
  css: string,
  owner: string,
  analysed: AnalysedThemeSchema,
  rows: ComponentStyleToken[],
  expected: ThemeStyleUse[]
) {
  const declared = new Set<string>()
  const consumed = new Set<string>()
  const expectedKeys = new Set(expected.map(themeStyleUseKey))
  function walk(parent: CssNode) {
    const nodes = parent.nodes ?? []
    for (let index = 0; index < nodes.length; index++) {
      const node = nodes[index]
      if (node.type === 'comment' && /!?\s*wot-theme-(?:use|css)\s/.test(node.text ?? '')) {
        const match = node.text!.match(/^!?\s*wot-theme-(use|css)\s+(.+?)\s*$/)
        if (!match) fail('无法识别的消费标记')
        const [consumer, tokenName, property, selector, ...extra] = match[2].split('|')
        const row = rows.find((row) => row.name === tokenName)
        const token = analysed.schema.tokens[tokenName]
        if (
          extra.length ||
          !row ||
          row.owner !== owner ||
          !token ||
          !row.consumers?.some((use) => use.id === consumer && use.properties.includes(property))
        )
          fail('标记引用了未声明的消费：' + match[2])
        if (!flatBem.test(selector) || parent.type !== 'rule' || parent.selector !== selector) fail('错误的平坦选择器落点：' + selector)
        const declaration = nodes[index + 1]
        if (!declaration || declaration.type !== 'decl' || declaration.prop !== property) fail('标记丢失属性声明：' + match[2])
        const concrete = analysed.defaults.light[tokenName]
        const expectedValue = match[1] === 'use' ? concrete : `var(${token.cssVar}, ${concrete})`
        if (normal(declaration.value ?? '') !== normal(expectedValue)) fail('错误的回退或嵌套变量：' + match[2])
        const selected = match[1] === 'use' ? declared : consumed
        if (selected.has(match[2])) fail('重复消费：' + match[2])
        selected.add(match[2])
        if (match[1] === 'css' && !expectedKeys.has(match[2])) fail('未准入的 CSS 消费：' + match[2])
      }
      if (node.type === 'decl' && /var\s*\(\s*--wot-/.test(node.value ?? '')) {
        if (nodes[index - 1]?.type !== 'comment' || !/^!?\s*wot-theme-css\s/.test(nodes[index - 1].text ?? ''))
          fail('绕过公共 mixin 的 CSS 变量：' + node.prop)
      }
      if (node.nodes) walk(node)
    }
  }
  walk(postcss.parse(css))
  for (const key of consumed) if (!declared.has(key)) fail('CSS 消费缺少具体默认值落点：' + key)
  for (const key of expectedKeys) if (!consumed.has(key)) fail('准入缺少实际消费：' + key)
  return { declared: [...declared].sort(), consumed: [...consumed].sort() }
}
