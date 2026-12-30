/**
 * jsdom 仅暴露 style 中字面量，不计算 CSS 自定义属性引用。
 * 测试独立追踪该物理边界实际声明中的 var(--name)；不从被测 Resolver 取期望，
 * 缺失依赖/循环直接失败，也绝不借用逻辑祖先补全 Portal 声明。
 * initial 视为保证无效值（用于字符串路径下表达空串覆盖），返回空字符串。
 * 本 helper 不是浏览器渲染验证，真实 H5/MP 仍需实际运行复验。
 */
export function readPublishedCss(style: CSSStyleDeclaration, name: string): string {
  function resolve(key: string, active: string[]): string {
    if (active.includes(key)) throw new Error(`CSS 变量循环：${[...active, key].join(' -> ')}`)
    const raw = style.getPropertyValue(key).trim()
    if (raw === 'initial') return ''
    return raw.replace(/var\((--[\w-]+)\)/g, (_, ref: string) => {
      const declarations = Array.from({ length: style.length }, (_, index) => style.item(index))
      if (!declarations.includes(ref)) throw new Error(`当前物理边界缺少 CSS 变量：${ref}`)
      return resolve(ref, [...active, key])
    })
  }
  return resolve(name, [])
}
