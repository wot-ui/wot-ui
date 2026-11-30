/** Demo 检查使用的 SFC 模块声明；运行编译仍由 uni-app x 编译器处理。 */
declare module '*.uvue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent
  export default component
}

/**
 * npm @dcloudio/types 尚未包含的 uni-app x 隐私 API 声明。
 * 对照本机 SDK 5.33 的 uni-privacy/utssdk/interface.d.ts 与官方文档：
 * https://doc.dcloud.net.cn/uni-app-x/api/privacy.html
 * 仅纳入 Demo 类型检查，不改变平台支持；页面调用仍限定在 APP 条件编译分支。
 */
interface Uni {
  getPrivacySetting(options: {
    success?: (result: { needAuthorization: boolean; privacyContractName?: string | null }) => void
    fail?: (result: unknown) => void
    complete?: (result: unknown) => void
  }): void
  resetPrivacyAuthorization(): void
  onPrivacyAuthorizationChange(callback: (result: { needAuthorization: boolean }) => void): number
  offPrivacyAuthorizationChange(id: number): void
}
