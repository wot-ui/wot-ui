/** 页面专属素材由构建链解析为 URL；为定向 type-check 提供声明，不参与运行时。 */
declare module '*.png' {
  const src: string
  export default src
}
declare module '*.jpg' {
  const src: string
  export default src
}
