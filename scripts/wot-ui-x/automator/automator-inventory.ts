import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import ts from 'typescript'
import { parse } from 'vue/compiler-sfc'
import { type Component, coverageCatalog, projectRoot } from './automator-catalog'

// 只提取公开声明候选，不自动声称某契约覆盖某 API。映射与审查状态由人工核实。
const read = (file: string) => ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
const key = (node: ts.PropertyName | undefined) =>
  node && (ts.isIdentifier(node) || ts.isStringLiteral(node) || ts.isNumericLiteral(node)) ? node.text : undefined

export function collectComponentApi(component: Component) {
  const directory = path.dirname(path.join(projectRoot, component.source))
  const candidates: { kind: string; name: string; source: string; scenarios: string[]; contracts: string[] }[] = []
  const add = (kind: string, name: string | undefined, file: string) => {
    if (name && !candidates.some((entry) => entry.kind === kind && entry.name === name))
      candidates.push({ kind, name, source: path.relative(projectRoot, file), scenarios: [], contracts: [] })
  }
  const props = (file: string) => {
    if (!fs.existsSync(file)) return
    const visit = (node: ts.Node) => {
      if (
        ts.isVariableDeclaration(node) &&
        /Props$/.test(node.name.getText()) &&
        node.initializer &&
        ts.isObjectLiteralExpression(node.initializer)
      ) {
        for (const property of node.initializer.properties) if (ts.isPropertyAssignment(property)) add('prop', key(property.name), file)
      }
      ts.forEachChild(node, visit)
    }
    visit(read(file))
  }
  props(path.join(projectRoot, 'uni_modules/wot-ui-x/common/props.ts'))
  props(path.join(directory, 'types.ts'))
  const sourceFile = path.join(projectRoot, component.source)
  const { descriptor } = parse(fs.readFileSync(sourceFile, 'utf8'))
  const script = ts.createSourceFile('component.ts', descriptor.scriptSetup?.content || '', ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && node.expression.getText(script) === 'defineEmits') {
      const argument = node.arguments[0]
      if (argument && ts.isArrayLiteralExpression(argument))
        for (const element of argument.elements) if (ts.isStringLiteral(element)) add('event', element.text, sourceFile)
      const type = node.typeArguments?.[0]
      if (type && ts.isTypeLiteralNode(type)) {
        for (const member of type.members) {
          if (ts.isPropertySignature(member)) add('event', key(member.name), sourceFile)
          if (ts.isCallSignatureDeclaration(member)) {
            const event = member.parameters[0]?.type
            if (event && ts.isLiteralTypeNode(event) && ts.isStringLiteral(event.literal)) add('event', event.literal.text, sourceFile)
          }
        }
      }
    }
    if (ts.isCallExpression(node) && node.expression.getText(script) === 'defineExpose') {
      const argument = node.arguments[0]
      if (argument && ts.isObjectLiteralExpression(argument))
        for (const property of argument.properties) if ('name' in property) add('method', key(property.name), sourceFile)
    }
    ts.forEachChild(node, visit)
  }
  visit(script)
  for (const match of (descriptor.template?.content || '').matchAll(/<slot\b([^>]*?)(?:\/?>)/g)) {
    const name = match[1].match(/\bname="([^"]+)"/)?.[1] || 'default'
    add('slot', name, sourceFile)
  }
  return candidates.map((candidate) => component.api.find((entry) => entry.kind === candidate.kind && entry.name === candidate.name) || candidate)
}

if (createRequire(__filename).main === module) {
  for (const component of coverageCatalog.components) component.api = collectComponentApi(component)
  fs.writeFileSync(path.join(projectRoot, 'tests/automator/catalog.json'), JSON.stringify(coverageCatalog, null, 2) + '\n')
  console.log(`提取 ${coverageCatalog.components.length} 个组件的公开 API 候选；未自动改变 apiReviewed 或完整覆盖状态。`)
}
