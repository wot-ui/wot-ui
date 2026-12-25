# Wot UI AI 系列双端开发契约（AI-00 基线）

> **关联路线图**：[#277](https://github.com/wot-ui/wot-ui/issues/277) · **核验基线**：`origin/main` `9d88f66fe0840dd8825ab3550991fb8e72a9bfe1` > **状态**：可演进草案。Markdown 流式解析器与 BubbleList 滚动方案须经独立原型验证；收敛前不冻结组件公开签名。
> **恢复说明**：本文件依据原 Antigravity Review 中可读取的设计条目重建。重启后原 Markdown 与本地草稿已丢失；本文不声称逐字还原原稿。

## 范围与边界

目标是在 Classic `@wot-ui/ui` 与 uni-app x Vapor `@wot-ui/x` 中提供 API 同构、平铺、按需使用的 AI 视觉组件。

- Wave 1：`wd-bubble`、`wd-bubble-list`、`wd-sender`、`wd-markdown`。
- Wave 2：`wd-thinking`、`wd-tool-call`、`wd-prompts`、`wd-attachments`、`wd-conversations`、`wd-welcome`、`wd-message-actions`。
- `wd-sources` 为后续候选，不纳入前两期。
- 不提供模型客户端、SSE/WebSocket 传输、账号、会话持久化、工具执行、代理权限、录音转写或内置重型语法高亮库。
- 高亮仅通过可选 `AiCodeHighlighter` 回调注入。Sender 只发送语音意图；附件发送选择意图并报告路由默认与未验证边界；Thinking 只展示服务端公开摘要；工具调用与会话组件只表达意图，不执行工具或持久化操作。

## 共享纯逻辑契约

两端分别维护零 Vue、uni、DOM 与组件依赖的实现：

- Classic：`uni-app/src/uni_modules/wot-ui/common/ai-contract.ts`。
- X Vapor：`uni-app-x/uni_modules/wot-ui-x/common/ai-contract.ts`。
- Wave 1 API 收敛前不把 helper 加入包级 `index.ts`；稳定导出由集成阶段统一决定。
- `resolveAiEntityKey` 返回带命名空间的不可变键：有限数值（包括 `0`）和非空字符串业务 ID 分别输出 `business:number:<n>` 与 `business:string:<value>`；空串、纯空白、非有限数值或缺少键时输出 `fallback:index:<n>`。业务键与索引回退不会相撞；重复业务 ID 会得到相同键，由调用方保证动态列表中的 ID 唯一。动态列表的增删、前插和重排必须提供稳定业务 ID（默认 `id` 或自定义 `keyOption`）；索引回退仅适用于静态列表，会随位置变化。
- `createAiGenerationGuard(initial)` 的初始值须为非负安全整数（包括 `Number.MAX_SAFE_INTEGER`），非法值抛 `RangeError`。`next()` 与 `invalidate()` 单调推进；到达 `Number.MAX_SAFE_INTEGER` 后耗尽并抛 `RangeError`，同时清空活动态，不回绕到 `0`。耗尽后 `current()` 返回 `null`，`isCurrent()` 对任意值返回 `false`，旧 token 立即失效；停止、切换会话、清空数据和卸载时仍须使旧世代失效，异步回调写回前检查 `isCurrent`。
- 消息、流式内容、分支版本、上传进度及会话增删由业务受控持有。组件只维护 UI 瞬态状态，并通过事件表达用户意图。
- 用户气泡默认不可选择文本，以支持长按菜单；助手正文默认可选择。显式传入的 `selectable` 值优先。
- Sender 复用现有 `wd-textarea` 的 `keyboardheightchange` 事件。键盘显示时折叠底部安全区，避免键盘上方重复留白。H5 viewport 布局由组件实现处理。
- `sanitizeAiUrl` 只允许 HTTP(S)、mailto、tel 与相对地址；拒绝执行协议、全部 C0/C1 控制字符、反斜线及默认的协议相对地址。实体按 HTML 属性边界做最多 16 层解码检查：数值实体允许缺省分号，命名实体按常见命名要求分号；任何解码层形成被禁协议、控制字符、反斜线或协议相对地址即拒绝，超过 16 层仍未稳定按 `invalid-scheme` 拒绝。路径与查询中的良性实体（如 `&amp;`、`&amp;amp;`、`&#38;`）及恰好包含 `&colon` 前缀但不是实体的文本（如 `&colonies`）原样放行，不做宽泛匹配。组件不得执行原始 HTML 或脚本。
- Markdown 解析必须遵循现有 `wd-rich-text/limits.ts` 的输入、节点和深度预算。HTML 解析与渲染行为另由原型及测试确认。

## 主题与模块边界

- AI 视觉角色通过 `WOT_AI_DESIGN_TOKEN_MAP` 映射到已有 Wot v2 令牌。X 样式使用单层组件 CSS Token 和主题解析后的具体值，不嵌套 `var()`。新增组件主题角色由 Wave 1 集成运行 `build:x-roles` 生成，不手改生成文件。
- `wd-markdown` 可复用 `wd-rich-text` 的纯逻辑模块，但不改变 RichText 对外行为；流式块解析器留在 Markdown 内部。
- BubbleList 必须面向动态高度消息；MVP 滚动方案待原型评审，不套用固定行高虚拟列表假设。
- Sender 与 Bubble 可组合现有 textarea、button、icon、loading、img 和弹层组件，不改写这些组件既有行为。
- `normalizeAiAttachmentCapabilities` 返回的是平台路由的保守默认，不是运行时探测或权限授予：`basis` 为 `conservative-route-default`，`permission` 为 `runtime-managed`，`runtimeVerified` 为 `false`。调用方仍须处理权限拒绝、用户取消、API 缺失和运行时回退；所有真端能力与权限均未验证。X 的 `wd-upload/platform.ts` 将 App 的 `file`/`all` 路由到 `chooseFile`，因此 X 契约将 App 文件选择标为路由默认可用（`fileDegraded: false`）；Classic 的 `useUpload.ts` 没有 App 文件分支，保持降级。`mp-alipay` 没有显式文件路由，两端均保守降级。

## Wave 1 集成流程

组件 PR 避免并发修改共享注册和生成入口。原型收敛后由集成责任人统一处理：

- `uni-app/src/config/component-catalog.ts`，以及双端包级 `global.d.ts`、`index.ts`。
- 16 套语言包中实际需要的最小新增文案。
- Classic `styles/variable.scss` 与 X 主题角色生成产物；通过项目生成命令更新，不手改 `styles/generated/`。
- Classic、X、docs-demo 页面注册、支持矩阵及 E2E 清单。

先独立评审 Markdown、Bubble、Sender、BubbleList 原型与对应测试。接口收敛且定向测试通过后，再由集成 PR 组装 MVP Demo、文档和 H5 E2E，并按平台顺序验证。未经实测的平台继续标记为待验证。
