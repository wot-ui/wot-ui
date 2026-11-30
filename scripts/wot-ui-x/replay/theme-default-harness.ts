export interface DefaultCaseNode {
  component: string
  props: Record<string, unknown>
  slot?: string
  children?: DefaultCaseNode[]
}

export interface ThemeDefaultCase {
  props: Record<string, unknown>
  slot?: string
  slots?: Record<string, string>
  action?: string
  wrapper?: boolean
  parent?: DefaultCaseNode
  children?: DefaultCaseNode[]
  method?: { name: string; args: unknown[] }
  service?: { name: 'dialog' | 'toast'; method: string; options: Record<string, unknown> }
  expected?: string
  absent?: string
  expectedText?: string
}

/** 只归一化源码生成的身份；公开ID、样式、文字与引用关系保留。 */
export function canonicalThemeDefaultHtml(html: string): string {
  const generated = [
    /^(?:wd-(?:circle|signature|img-cropper)-[a-z0-9]+-\d+-[a-z0-9]+|wd-bar-code-[a-z0-9]+-[a-z0-9]+|wd-watermark-(?:root|canvas|export)-[a-z0-9]+-\d+-[a-z0-9]+)$/,
    /^wd-(?:swiper-x-\d+(?:-video-\d+)?|navbar-\d+|rt-node-\d+-[a-z0-9-]+|select-picker-\d+-(?:scroll|content|item-\d+)|video-preview-x-\d+|fab-trigger-\d+|form-item-\d+|resize-\d+|swipe-action-(?:left|right)-\d+)$/,
    /^wot-(?:table-(?:column-)?x-\d+|index-bar-(?:bar|content|anchor)-\d+|x-[a-z-]+-\d+|(?:avatar|tab|step|checkbox|cell|grid-item)-x-\d+(?:-(?:nav|title))?)$/,
    /^wot-drop-(?:menu|item)-x-\d+-[a-z0-9]+(?:-title)?$/,
    /^(?:(?:popover|tooltip)-(?:target|content)-\d+|sticky(?:-box|-content)?-\d+)$/
  ]
  const ids = [...html.matchAll(/\b(?:id|data-column)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((id) => generated.some((pattern) => pattern.test(id)))
  const replacements = new Map([...new Set(ids)].map((id, index) => [id, 'theme-identity-' + index]))
  return html.replace(/[^\s"'<>;()]+/g, (part) => {
    if (replacements.has(part)) return replacements.get(part)!
    if (part.startsWith('#') && replacements.has(part.slice(1))) return '#' + replacements.get(part.slice(1))
    return part
  })
}

export function explicitThemeStyleProperties(props: Record<string, unknown>): string[] {
  const properties = new Set<string>()
  const css = (value: string) => {
    for (const match of value.matchAll(/(?:^|;)\s*([a-z-]+)\s*:/gi)) properties.add(match[1].toLowerCase())
  }
  const direct: Record<string, string> = {
    color: 'color',
    backgroundColor: 'background-color',
    bgColor: 'background-color',
    borderColor: 'border-color',
    fontSize: 'font-size',
    lineHeight: 'line-height',
    borderRadius: 'border-radius',
    activeColor: 'color',
    inactiveColor: 'color'
  }
  for (const [key, value] of Object.entries(props)) {
    if (typeof value === 'string' && /style$/i.test(key)) css(value)
    if (key in direct && value !== undefined && value !== null && value !== '') properties.add(direct[key])
  }
  return [...properties]
}

export function explicitThemeClasses(props: Record<string, unknown>): string[] {
  return Object.entries(props)
    .filter(([key]) => /^(?:customClass|custom-class|rootClass|className)$/.test(key))
    .flatMap(([, value]) => (typeof value === 'string' ? value.split(/\s+/) : []))
    .filter(Boolean)
}

/**
 * Structural/API-only comparison. SCSS migration changes presentation classes
 * and inline style serialization; the actual Web VDOM matrix verifies rendered
 * styles, geometry and paint. Keep only caller-supplied classes here.
 */
export function canonicalThemeDefaultElement(element: Node, explicitProperties: string[] = [], explicitClasses: string[] = []): string {
  if (element.nodeType !== element.ELEMENT_NODE) {
    return element.nodeType === element.COMMENT_NODE ? '<!---->' : JSON.stringify([element.nodeType, element.textContent])
  }
  const clone = element.cloneNode(true) as Element
  const preserved = new Set(explicitClasses)
  const walker = clone.ownerDocument.createTreeWalker(clone, 128 /* SHOW_COMMENT */)
  const comments: Node[] = []
  while (walker.nextNode()) comments.push(walker.currentNode)
  comments.forEach((comment) => comment.parentNode?.removeChild(comment))
  for (const node of [clone, ...Array.from(clone.querySelectorAll('*'))]) {
    // data-v-* 是 Vue 按 SFC 编译位置生成的 scope 属性；迁移后组件文件哈希变化会让它变化。
    // 业务 data-* 属性不属于该生成身份，继续保留以便发现公开契约变化。
    for (const attribute of Array.from(node.attributes)) {
      if (/^data-v-[a-f0-9]+$/.test(attribute.name)) node.removeAttribute(attribute.name)
    }
    if (node.tagName.toLowerCase() === 'text') {
      const uploadCount = node.textContent?.match(/^\s+(（\d+\/\d+）)\s+$/)
      if (uploadCount) node.textContent = uploadCount[1]
    }
    const classNames = (node.getAttribute('class') ?? '').split(/\s+/).filter(Boolean)
    const classes = classNames.filter((name) => preserved.has(name))
    if (classes.length) node.setAttribute('class', classes.join(' '))
    else node.removeAttribute('class')

    const style = (node as HTMLElement).style
    const explicit = new Map<string, string>(
      (node === clone ? explicitProperties : [])
        .map((property): [string, string] => [property, style.getPropertyValue(property)])
        .filter(([, value]) => !!value)
    )
    style.cssText = ''
    for (const [property, value] of explicit) style.setProperty(property, value)
    if (!style.cssText) node.removeAttribute('style')
  }
  return canonicalThemeDefaultHtml(clone.outerHTML ?? clone.textContent ?? '')
}

/** 收集真实配对组件；不使用组件桩替代目标目录。 */
export function themeDefaultDependencies(names: string[], matrix: Record<string, ThemeDefaultCase[]>): string[] {
  const result = new Set(names)
  const visit = (node: DefaultCaseNode) => {
    result.add(node.component)
    node.children?.forEach(visit)
  }
  for (const name of names)
    for (const scenario of matrix[name]) {
      if (scenario.parent) visit(scenario.parent)
      scenario.children?.forEach(visit)
    }
  return [...result]
}

export function buildThemeDefaultTest(
  names: string[],
  matrix: Record<string, ThemeDefaultCase[]>,
  currentImport: (relative: string) => string,
  baselineImport: (relative: string) => string,
  receiptPath: string
): string {
  const dependencies = themeDefaultDependencies(names, matrix)
  const q = JSON.stringify
  const imports = dependencies.flatMap((name, index) =>
    ['Current', 'Baseline'].map(
      (role) => `import ${role}${index} from ${q((role === 'Current' ? currentImport : baselineImport)(`components/${name}/${name}.vue`))}`
    )
  )
  for (const role of ['Current', 'Baseline']) {
    const locate = role === 'Current' ? currentImport : baselineImport
    imports.push(`import {provideGlobalConfig as ${role}Provide} from ${q(locate('composables/use-global-config'))}`)
    imports.push(`import {providePagePortal as ${role}Portal} from ${q(locate('composables/use-page-portal'))}`)
    for (const service of ['dialog', 'toast'])
      imports.push(`import {use${service[0].toUpperCase() + service.slice(1)} as ${role}_${service}} from ${q(locate(`components/wd-${service}`))}`)
  }
  return `
import {it,expect,vi} from 'vitest'
import {mount} from '@vue/test-utils'
import {defineComponent,h,nextTick} from 'vue'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {canonicalThemeDefaultElement as canonical, explicitThemeStyleProperties, explicitThemeClasses} from '../../scripts/wot-ui-x/replay/theme-default-harness'
vi.mock('@dcloudio/uni-app',()=>({onShow:()=>{},onHide:()=>{},onResize:()=>{},onReady:()=>{},onLoad:()=>{},onUnload:()=>{}}))
${imports.join('\n')}
const maps={
 current:{components:{${dependencies
   .map((name, i) => `${q(name)}:Current${i}`)
   .join(',')}},provide:CurrentProvide,portal:CurrentPortal,dialog:Current_dialog,toast:Current_toast},
 baseline:{components:{${dependencies
   .map((name, i) => `${q(name)}:Baseline${i}`)
   .join(',')}},provide:BaselineProvide,portal:BaselinePortal,dialog:Baseline_dialog,toast:Baseline_toast}
}
const matrix=${q(matrix)}, names=${q(names)}, receipts=[]
const sha=value=>createHash('sha256').update(value).digest('hex')
// DOM-only harness: expose deterministic viewport metadata, but no Canvas
// context or successful geometry. Drawing/measurement remains unverified here.
vi.stubGlobal('uni',{
 getWindowInfo:()=>({windowWidth:393,windowHeight:852,pixelRatio:1,safeAreaInsets:{top:0,bottom:0,left:0,right:0}}),
 getSystemInfoSync:()=>({windowWidth:393,windowHeight:852,pixelRatio:1,platform:'web'})
})
async function flush(){for(let i=0;i<20;i++)await nextTick()}
for(const name of names)for(const theme of ['light','dark','configured'])for(const [index,scenario] of matrix[name].entries()){
 it(name+'/'+theme+'/'+index,async()=>{
  const render=async(role)=>{
   const ctx=maps[role],components=ctx.components
   const validate=(Component,props)=>{
    expect(Object.keys(props).filter(key=>!Object.prototype.hasOwnProperty.call(Component.props??{},key))).toEqual([])
    for(const [key,definition] of Object.entries(Component.props??{}))
     if(definition&&typeof definition==='object'&&definition.required)expect(props[key],name+' missing '+key).not.toBeUndefined()
   }
   const renderNode=node=>{
    const Component=components[node.component];expect(Component,node.component).toBeTruthy();validate(Component,node.props)
    const slots=node.children?{default:()=>node.children.map(renderNode)}:node.slot!==undefined?{default:()=>node.slot}:undefined
    return h(Component,node.props,slots)
   }
   const Component=components[name];validate(Component,scenario.props)
   let api
   const warnings=[]
   const wrapper=mount(defineComponent({setup(){
    ctx.portal()
    ctx.provide(()=>({theme:theme==='dark'?'dark':'light',themeVars:theme==='configured'?{primary6:'#123456',typographyBodySizeMain:'19px',buttonHeightMedium:'43px',tagDefaultFontSize:'17px'}:{}}))
    if(scenario.service)api=ctx[scenario.service.name]()
    return ()=>{
     const slots=Object.fromEntries(Object.entries(scenario.slots??(scenario.slot?{default:scenario.slot}:{})).map(([key,text])=>[key,()=>text]))
     if(scenario.children)slots.default=()=>scenario.children.map(renderNode)
     const target=()=>h(Component,scenario.props,slots)
     return h('div',scenario.parent?h(components[scenario.parent.component],scenario.parent.props,{default:target}):target())
    }
   }}),{global:{config:{warnHandler:message=>warnings.push(message)},components:{
    'scroll-view':defineComponent({setup:(_,ctx)=>()=>h('div',ctx.attrs,ctx.slots.default?.())}),
    'swiper':defineComponent({setup:(_,ctx)=>()=>h('div',ctx.attrs,ctx.slots.default?.())}),
    'swiper-item':defineComponent({setup:(_,ctx)=>()=>h('div',ctx.attrs,ctx.slots.default?.())})
   }}})
   try{
    if(scenario.parent)validate(components[scenario.parent.component],scenario.parent.props)
    if(scenario.service){
     const result=api[scenario.service.method](scenario.service.options);if(result?.catch)result.catch(()=>{})
    }
    if(scenario.method)wrapper.getComponent(Component).vm[scenario.method.name](...scenario.method.args)
    if(scenario.action)await wrapper.get(scenario.action).trigger('click')
    await flush()
    expect(warnings.filter(message=>/Invalid prop|Missing required prop/.test(message))).toEqual([])
    if(scenario.expected)expect(wrapper.find(scenario.expected).exists(),scenario.expected).toBe(true)
    if(scenario.absent)expect(wrapper.find(scenario.absent).exists(),scenario.absent+' must be absent').toBe(false)
    if(scenario.expectedText)expect(wrapper.text()).toContain(scenario.expectedText)
    const raw=wrapper.html().replace(/<!--.*?-->/gs,'')
    const explicitClasses=[...explicitThemeClasses(scenario.props),...explicitThemeClasses(scenario.parent?.props??{}),...(scenario.children??[]).flatMap(node=>explicitThemeClasses(node.props))]
    const explicitProperties=explicitThemeStyleProperties(scenario.props)
    if(scenario.parent)explicitProperties.push(...explicitThemeStyleProperties(scenario.parent.props))
    const addChildExplicit=node=>{explicitProperties.push(...explicitThemeStyleProperties(node.props));node.children?.forEach(addChildExplicit)}
    scenario.children?.forEach(addChildExplicit)
    return {rawSHA256:sha(raw),html:canonical(wrapper.getComponent(Component).element,[...new Set(explicitProperties)],explicitClasses),warnings,expected:scenario.expected??null,absent:scenario.absent??null,expectedText:scenario.expectedText??null}
   }finally{if(api?.close)api.close();wrapper.unmount()}
  }
  const current=await render('current'),baseline=await render('baseline')
  receipts.push({name,theme,index,current:{...current,html:undefined},baseline:{...baseline,html:undefined},equal:current.html===baseline.html,canonicalSHA256:sha(current.html)})
  fs.writeFileSync(${q(receiptPath)},JSON.stringify(receipts,null,2))
  expect(current.html).toBe(baseline.html)
 })
}
`
}
