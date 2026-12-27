import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { buttonProps } from '../uni_modules/wot-ui-x/components/wd-button/types'

const buttonDir = path.resolve(__dirname, '../uni_modules/wot-ui-x/components/wd-button')
const buttonVuePath = path.join(buttonDir, 'wd-button.vue')
const buttonTypesPath = path.join(buttonDir, 'types.ts')

// 与 HBuilderV EasycomService.fetchVueComponentInfo 一致的解析格式。
const PROPERTY_WITH_VALUES_RE = /^\s*\{([^}]+)\}\s+(\w+)\s*=\s*\[([^\]]+)\]\s+(\S.*)$/
const PROPERTY_SIMPLE_RE = /^\s*\{([^}]+)\}\s+(\w+)\s+(\S.*)$/
const EVENT_RE = /^\s*\{([^}]+)\}\s+(\w+)\s+(\S.*)$/

interface ParsedVueDocProperty {
  name: string
  type: string
  values?: string[]
  description: string
}

interface ParsedVueDocEvent {
  name: string
  type: string
  description: string
}

function readScriptSetup(vuePath: string): string {
  const source = fs.readFileSync(vuePath, 'utf8')
  const match = /<script\s+setup\b[^>]*>([\s\S]*?)<\/script>/.exec(source)
  if (!match) throw new Error(`未找到 <script setup>：${vuePath}`)
  return match[1]
}

function getTagCommentText(comment: ts.JSDocTag['comment']): string {
  if (typeof comment === 'string') return comment
  if (Array.isArray(comment)) return comment.map((part) => part.text).join('')
  return ''
}

function extractLeadingVueDoc(scriptContent: string) {
  const sourceFile = ts.createSourceFile('wd-button.vue.ts', scriptContent, ts.ScriptTarget.Latest, true)
  const firstStatement = sourceFile.statements[0]
  const jsDocs = firstStatement ? (ts.getJSDocCommentsAndTags(firstStatement).filter(ts.isJSDoc) as ts.JSDoc[]) : []
  const vueDoc = jsDocs[0]
  return { sourceFile, vueDoc }
}

function parseVueDocTags(vueDoc: ts.JSDoc) {
  const properties: ParsedVueDocProperty[] = []
  const events: ParsedVueDocEvent[] = []
  const malformed: string[] = []

  for (const tag of vueDoc.tags ?? []) {
    const tagName = tag.tagName.getText()
    const comment = getTagCommentText(tag.comment).trim()
    if (tagName === 'property') {
      const enumMatch = PROPERTY_WITH_VALUES_RE.exec(comment)
      if (enumMatch) {
        properties.push({
          type: enumMatch[1].trim(),
          name: enumMatch[2],
          values: enumMatch[3].split('|').map((item) => item.trim()),
          description: enumMatch[4].trim()
        })
        continue
      }
      const simpleMatch = PROPERTY_SIMPLE_RE.exec(comment)
      if (simpleMatch) {
        properties.push({
          type: simpleMatch[1].trim(),
          name: simpleMatch[2],
          description: simpleMatch[3].trim()
        })
        continue
      }
      malformed.push(`@property ${comment}`)
    } else if (tagName === 'event') {
      const eventMatch = EVENT_RE.exec(comment)
      if (eventMatch) {
        events.push({
          type: eventMatch[1].trim(),
          name: eventMatch[2],
          description: eventMatch[3].trim()
        })
      } else {
        malformed.push(`@event ${comment}`)
      }
    }
  }

  return { properties, events, malformed }
}

function resolveRuntimePropType(definition: unknown): string {
  const ctor =
    typeof definition === 'function'
      ? definition
      : definition && typeof definition === 'object' && 'type' in definition
      ? (definition as { type?: unknown }).type
      : undefined
  if (ctor === String) return 'String'
  if (ctor === Boolean) return 'Boolean'
  if (ctor === Number) return 'Number'
  if (ctor === Object) return 'Object'
  if (ctor === Array) return 'Array'
  if (ctor === Function) return 'Function'
  throw new Error(`无法识别的运行时 prop 类型：${String(ctor)}`)
}

function extractStringUnionTypes(typesPath: string): Map<string, string[]> {
  const source = fs.readFileSync(typesPath, 'utf8')
  const sourceFile = ts.createSourceFile(typesPath, source, ts.ScriptTarget.Latest, true)
  const unions = new Map<string, string[]>()

  for (const statement of sourceFile.statements) {
    if (!ts.isTypeAliasDeclaration(statement)) continue
    const node = statement.type
    if (ts.isUnionTypeNode(node)) {
      const literals: string[] = []
      for (const member of node.types) {
        if (ts.isLiteralTypeNode(member) && ts.isStringLiteral(member.literal)) {
          literals.push(member.literal.text)
        }
      }
      if (literals.length === node.types.length && literals.length > 0) {
        unions.set(statement.name.text, literals)
      }
    }
  }
  return unions
}

function extractDefineEmits(sourceFile: ts.SourceFile): string[] {
  const events: string[] = []
  let foundCalls = 0
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'defineEmits') {
      foundCalls++
      if (foundCalls > 1) {
        throw new Error('检测到重复的 defineEmits 调用，无法唯一提取事件契约')
      }
      if (node.arguments.length !== 1 || !ts.isArrayLiteralExpression(node.arguments[0])) {
        throw new Error(`不支持的 defineEmits 写法，仅支持单参数字符串字面量数组：${node.getText(sourceFile)}`)
      }
      for (const el of node.arguments[0].elements) {
        if (!ts.isStringLiteral(el)) {
          throw new Error(`defineEmits 包含非字符串字面量项，拒绝部分提取：${el.getText(sourceFile)}`)
        }
        events.push(el.text)
      }
    }
    ts.forEachChild(node, visit)
  }
  ts.forEachChild(sourceFile, visit)
  if (foundCalls === 0) {
    throw new Error('未找到 defineEmits 调用')
  }
  return events
}

function assertEnumPropValuesMatch(
  propMap: Map<string, ParsedVueDocProperty>,
  unions: Map<string, string[]>,
  enumPropToType: Record<string, string>
) {
  for (const [propName, typeAlias] of Object.entries(enumPropToType)) {
    const expectedValues = unions.get(typeAlias)
    expect(expectedValues, `types.ts 缺少字符串联合类型别名 ${typeAlias}`).toBeDefined()
    expect(expectedValues!.length, `types.ts 类型别名 ${typeAlias} 值域不能为空`).toBeGreaterThan(0)

    const prop = propMap.get(propName)
    expect(prop, `VueDoc 缺少 @property ${propName}`).toBeDefined()

    const actualValues = prop!.values
    expect(actualValues, `VueDoc @property ${propName} 缺少枚举值域 = [...]`).toBeDefined()
    expect(actualValues!.length, `VueDoc @property ${propName} 枚举值域不能为空`).toBeGreaterThan(0)
    expect(
      actualValues!.every((item) => item.length > 0),
      `VueDoc @property ${propName} 枚举值域包含空项`
    ).toBe(true)

    expect(actualValues, `prop ${propName} 可选值域与 ${typeAlias} 不一致`).toEqual(expectedValues)
  }
}

describe('Button VueDoc 与源码定义防漂移校验', () => {
  const scriptContent = readScriptSetup(buttonVuePath)
  const { sourceFile, vueDoc } = extractLeadingVueDoc(scriptContent)

  it('顶部 VueDoc 挂载于 script setup 首条语句，且保留 defineProps(buttonProps) 运行时声明', () => {
    expect(vueDoc).toBeDefined()
    expect(scriptContent).toContain('defineProps(buttonProps)')
  })

  it('@property 与 buttonProps 键集合、运行时类型及联合值域保持 1:1 一致', () => {
    expect(vueDoc).toBeDefined()
    const { properties, malformed } = parseVueDocTags(vueDoc!)
    expect(malformed).toEqual([])

    const docNames = properties.map((item) => item.name)
    expect(new Set(docNames).size).toBe(docNames.length)

    const runtimeNames = Object.keys(buttonProps)
    expect(runtimeNames.length).toBeGreaterThan(0)
    expect([...docNames].sort()).toEqual([...runtimeNames].sort())

    const propMap = new Map(properties.map((item) => [item.name, item]))
    for (const [name, definition] of Object.entries(buttonProps)) {
      expect(propMap.get(name)?.type, `prop ${name} 类型不匹配`).toBe(resolveRuntimePropType(definition))
    }

    const unions = extractStringUnionTypes(buttonTypesPath)
    const enumPropToType: Record<string, string> = {
      type: 'ButtonType',
      variant: 'ButtonVariant',
      size: 'ButtonSize',
      openType: 'ButtonOpenType',
      formType: 'ButtonFormType',
      lang: 'ButtonLang'
    }
    assertEnumPropValuesMatch(propMap, unions, enumPropToType)
  })

  it('枚举值域或类型别名双侧/单侧缺失或为空时显式失败，避免 undefined 假通过', () => {
    const propWithoutValues = new Map<string, ParsedVueDocProperty>([['type', { name: 'type', type: 'String', description: '按钮类型' }]])
    const propWithValues = new Map<string, ParsedVueDocProperty>([
      ['type', { name: 'type', type: 'String', values: ['primary', 'danger'], description: '按钮类型' }]
    ])
    const validUnions = new Map<string, string[]>([['ButtonType', ['primary', 'danger']]])

    // 双侧均为 undefined（类型别名缺失且 @property 未声明值域）必须失败
    expect(() => assertEnumPropValuesMatch(propWithoutValues, new Map(), { type: 'MissingButtonType' })).toThrow()
    // types.ts 类型别名存在但 @property 缺少值域必须失败
    expect(() => assertEnumPropValuesMatch(propWithoutValues, validUnions, { type: 'ButtonType' })).toThrow()
    // @property 有值域但 types.ts 缺少或类型别名值域为空必须失败
    expect(() => assertEnumPropValuesMatch(propWithValues, new Map(), { type: 'MissingButtonType' })).toThrow()
    expect(() => assertEnumPropValuesMatch(propWithValues, new Map([['ButtonType', []]]), { type: 'ButtonType' })).toThrow()
    // 两侧均非空但值域漂移必须失败
    expect(() => assertEnumPropValuesMatch(propWithValues, new Map([['ButtonType', ['primary', 'success']]]), { type: 'ButtonType' })).toThrow()
  })

  it('@event 与 defineEmits 声明保持 1:1 一致', () => {
    expect(vueDoc).toBeDefined()
    const { events, malformed } = parseVueDocTags(vueDoc!)
    expect(malformed).toEqual([])

    const docEvents = events.map((item) => item.name)
    expect(new Set(docEvents).size).toBe(docEvents.length)

    const runtimeEvents = extractDefineEmits(sourceFile)
    expect(runtimeEvents.length).toBeGreaterThan(0)
    expect([...docEvents].sort()).toEqual([...runtimeEvents].sort())
  })

  it('defineEmits 包含非字符串字面量或不受支持写法时显式失败，拒绝部分提取', () => {
    const parseScript = (code: string) => ts.createSourceFile('fixture.vue.ts', code, ts.ScriptTarget.Latest, true)

    // 正常字符串字面量数组保持可提取
    expect(extractDefineEmits(parseScript('const emit = defineEmits(["click", "error"])'))).toEqual(['click', 'error'])

    // 混入导入常量/标识符、展开语法、非数组字面量、缺失或重复调用时必须抛错，避免部分提取导致假通过
    expect(() => extractDefineEmits(parseScript('import { EXTRA_EVENT } from "./events"\ndefineEmits(["click", EXTRA_EVENT])'))).toThrow(
      /非字符串字面量/
    )
    expect(() => extractDefineEmits(parseScript('defineEmits(["click", ...extraEvents])'))).toThrow(/非字符串字面量/)
    expect(() => extractDefineEmits(parseScript('defineEmits(buttonEmits)'))).toThrow(/不支持的 defineEmits/)
    expect(() => extractDefineEmits(parseScript('defineEmits({ click: () => true })'))).toThrow(/不支持的 defineEmits/)
    expect(() => extractDefineEmits(parseScript('defineEmits<{ (e: "click"): void }>()'))).toThrow(/不支持的 defineEmits/)
    expect(() => extractDefineEmits(parseScript('defineEmits(["click"])\ndefineEmits(["error"])'))).toThrow(/重复的 defineEmits/)
    expect(() => extractDefineEmits(parseScript('const x = 1'))).toThrow(/未找到 defineEmits/)
  })
})
