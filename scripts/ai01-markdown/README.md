# AI-01 · Markdown 纯逻辑实验

基线：公开 `wot-ui/wot-ui` 的 `main`，`9d88f66fe0840dd8825ab3550991fb8e72a9bfe1`（2026-12-25 复核）。旧分支 `feat/ai01-markdown-prototype` 只有该起点；按分支、历史 PR、提交检索未找到可恢复的公开原型。本实验从同一基线在 `codex/ai01-markdown-spike` 重新实现，不是恢复的旧代码。

**建议**：先评审有界子集，保留 `markdown-it` 作为语义对照。若要求完整嵌套和一致的 CommonMark 行为，应重新考虑成熟内核，不按特例继续扩张规则。这里没有组件、公共契约、包依赖或发布入口变更；目录内导出仅供实验互调。与 AI-00 对齐后再决定是否产品化。

## 选型实测

2026-12-25，Node 22.19.0，darwin arm64。先执行 `--baseline`，再把原型加入相同探针。以下是加入原型后一次完整运行，时间仅供定位数量级，不是平台承诺。

| 入口 | 入包模块 | min / gzip（字节） | 中位 / p95（ms） | 未满足的探针 |
| --- | ---: | ---: | ---: | --- |
| snarkdown 2.0.0 | 1 | 1890 / 1005 | 0.382 / 0.971 | 未闭合、迟到引用、表格、HTML 字面量、协议 |
| marked 18.0.5 | 1 | 41852 / 12722 | 0.981 / 2.353 | 未闭合、HTML 字面量、协议 |
| markdown-it 14.1.1，html 关闭 | 75 | 147495 / 52467 | 1.179 / 1.903 | 无 |
| streaming-markdown 0.2.15，事件入口 | 1 | 10205 / 2764 | 1.161 / 2.434 | 迟到引用、Setext、协议 |
| AI-01，含流控制、回退适配、现有资源与限制模块 | 5 | 9989 / 4290 | 0.419 / 2.114 | 无 |

- `compare.mjs` 用 esbuild 0.27.4 对各表列入口做内存中的 ESM/browser/ES2020 minify，再用 Node gzip 默认设置压缩。统计有贡献的模块，不含虚拟入口；不是整包、分包、原生体积，也不含既有 RichText 渲染器。原型自身三份 TS 共 433 行（含空行）。
- 固定 3872 UTF-16 单元中英混排样本，预热 8 次、测 40 次，中位取第 20、21 个均值，p95 取第 38 个。前三个 JS 库返回 HTML，流式库收集事件而非 DOM，原型产出 HTML 和控件位置；不含网络、视图、下游清洗耗时，不按耗时排名。
- 八项探针：直接链接、半截链接无目标、迟到定义使 **go** 指向正确地址、Setext、表格、原始 HTML 作文本、图片、危险协议过滤。只衡量开箱配置，不是完整一致性套件。`[go](https://example.com/help` 在 marked 中触发裸 URL 自动链接，在 snarkdown 中出现 `href="undefined"`。streaming-markdown 对四组逐单元重放与自身整篇事件摘要一致，但把定义里的裸 URL 识别出来不等于给 **go** 绑定链接。第三方输出均未用于渲染。
- 流式重放（每次追加都请求预览，最后收口）：3872 单元每次 64，中位 / p95 为 4.073 / 6.712 ms；64000 单元的单行长尾每次 1，为 5.596 / 8.756 ms，后者走降级。8104 单元标题长空白样本初测单次 43.986 ms，去掉闭合井号前的重复空白回溯后中位 / p95 为 0.022 / 0.050 ms；初测非同口径，不推算加速倍数。

### 许可与 UTS 候选

对照包仅在本地临时工具目录使用，未复制或分发第三方实现。MIT：[snarkdown](https://github.com/developit/snarkdown)（Jason Miller）、[streaming-markdown](https://github.com/thetarnav/streaming-markdown)（Damian Tarnawski）、[markdown-it](https://github.com/markdown-it/markdown-it)（Vitaly Puzrin、Alex Kocharin）、[Marked](https://github.com/markedjs/marked)（MarkedJS、Christopher Jeffrey，LICENSE 另含 John Gruber 的 Markdown 声明）。引入前需按实际版本保留许可、通知并复核传递依赖。

另查 [DCloud uni-ai-x 固定快照](https://github.com/dcloudio/uni-ai-x/tree/91bb46dfc856655e202ca87b6355e8aa55c6d5a4/uni_modules)（仓库 Apache-2.0）。下列为公开 Git 树文件字节，不是安装增量；只读清单与适配说明，没有运行平台二进制：

- `uni-cmark` 1.2.0 有 UTS 入口和 `md2json`，桥接 cmark-gfm 0.29.0.gfm.13（John MacFarlane，BSD-2-Clause，见 `native/THIRD_PARTY_NOTICES.md`）。微信 WASM 246860、Web 含 WASM 的 ESM 340255、iOS arm64 框架内核 298608；该快照 Android 仅导出类型，鸿蒙入口返回不可用。默认省略 HTML 不能直接满足字面量需求。
- `uni-ai-md` 1.0.1 声明 uni-app x ^5.33、流式块事件；4 个 UTS 文件共 7712，但 Android arm64 主库 5491408、桥 350584，鸿蒙 HAR 5442022；没有从 LFS 指针推算 iOS 大小。独立二进制许可未确认。不是默认轻依赖。
- 未确认一个有兼容许可、轻量且已在本项目全目标 UTS 编译的现成解析器。JS 探针、UTS 文件存在及 TS 类型通过均不能证明 Vapor 可用。

## 使用边界

- `markdown.ts` 的 `parseMarkdown(source)` 是整篇入口。`blocks.ts` 先分离围栏、HTML 字面块和引用定义，再解释段落与下一行；定义首个优先，忽略标签大小写、折叠空格，支持完整、折叠及简写引用。`inline.ts` 只生成固定标签和属性，正文及属性转义。不会透传标签、样式或语言标记。URL 先排除空白、引号、反斜线、协议相对路径、可疑首段及不配对括号，再复用 RichText `sanitizeUrl` / `resolveResourceUrl`；图片不开 Data，链接不执行导航。
- 子集：ATX / Setext、软换行和双空格硬换行、单层引用与单行列表项、任务状态、简单强调 / 删除线、单行一至两个反引号、反引号及波浪线围栏、管线表格（转义管线、对齐）、图片和链接。未闭合链接和行内代码保留字面量，未闭合围栏读至当前末尾。HTML 起始行至空行按字面处理，行中 HTML 起始处之后保守按文本处理；仍经过 RichText 正常空白折叠。
- 不保证嵌套、跨行行内语法、缩进代码、链接标题、脚注、自动链接或完整实体语义。简单标记可能按局部规则解释；不匹配表头按普通文本行处理，表格缺列补空、多列截断。不是 CommonMark/GFM 完整实现。
- `MarkdownStream.start()` 返回本实例递增代号；`append(token, chunk)` 只收字符串。`preview(token)` 输出可替换的已终止行快照和**只交给 text** 的 `plain` 尾行，或 `null` 表示不发布。末尾高代理项暂留。当前行不产生链接或图片请求。新定义、Setext、表格可改写此前内容，禁止只追加视图片段。`finish(token)` 总是走整篇入口。`stop(token)` 丢弃缓存；重试重新 `start()`，回退或改写使用 `replace(token, source)` 并切换代号，旧回调无效。异步宿主提交结果前也要比对代号。最多发布到 `Number.MAX_SAFE_INTEGER`；再请求新流或 `replace` 时实例永久失效并抛 `RangeError`，旧代号和新代号均不再被接受；宿主需重建实例，不能继续在耗尽实例上重试。
- 限制来自 RichText：输入和生成 HTML 各 200000 UTF-16 单元、10000 节点、深度 128；真实清洗与编译各有 2000000 输出检查。附加限制：10000 行、每行 8192 单元、32 列、64 张有效图片；单地址超过 2048 单元只保留原文。输入缓存至上限加一个溢出标志单元。超限清空动作和控件，仅返回最多 8192 单元的文本、原因和截断标志；`compileSnapshot` 仅接住两端已知 RichText 预算异常，其他异常继续抛出。组件接入时用等价的解析错误事件兜底，不捕获普通图片加载错误作为整篇失败。
- 按行扫描，不递归解析任意嵌套。长度上限约束行内查找，表格最多补齐 32 列，输出逐片计费。预览不是增量 AST：前 256 单元逐次允许刷新，之后至少间隔 128 单元或当前长度的 1/16（向上取整），溢出另强制刷新；通过几何增长控制累计重扫量。低速流可能暂时落后，终态不节流。端上仍需测序列化、重排、长消息及滚动锚点。

## 复现

在仓库根目录执行。常规工程装好依赖后可用 `pnpm exec esno --test scripts/ai01-markdown/tests/markdown.test.ts`；本次独立环境未装工作区依赖，`esno` CLI 创建 IPC 管道被拒，实际改用以下无监听 Node 路径。安装只用于隔离对照；无需启动应用。

```sh
npm install --prefix .cache/ai01 --userconfig=/dev/null --cache=.cache/ai01/npm --registry=https://registry.npmjs.org --ignore-scripts --no-audit --no-fund --no-save --package-lock=false --fetch-retries=1 --fetch-timeout=12000 esbuild@0.27.4 typescript@5.6.3 @types/node@18.19.130 vue@3.5.13 prettier@2.8.8 esno@4.8.0 markdown-it@14.1.1 marked@18.0.5 snarkdown@2.0.0 streaming-markdown@0.2.15
node scripts/ai01-markdown/compare.mjs --baseline
node --require ./.cache/ai01/node_modules/tsx/dist/cjs/index.cjs --test scripts/ai01-markdown/tests/markdown.test.ts
node --require ./.cache/ai01/node_modules/tsx/dist/cjs/index.cjs scripts/ai01-markdown/compare.mjs
.cache/ai01/node_modules/.bin/tsc --noEmit --strict --skipLibCheck --target ES2020 --module commonjs --moduleResolution node --baseUrl .cache/ai01/node_modules --typeRoots .cache/ai01/node_modules/@types scripts/ai01-markdown/tests/markdown.test.ts
.cache/ai01/node_modules/.bin/prettier --check 'scripts/ai01-markdown/**/*.{ts,mjs}'
```

实际 `tsx` 4.23.16。13/13 Node 测试通过，定向严格类型、格式检查通过。覆盖每个 UTF-16 二段切点、逐单元重放、CRLF、组合字符、跨块引用与前瞻、停止 / 重试 / 回退 / 替换、超长尾、临界预算和真实双端超限。使用合成输入调用两个 `wd-rich-text` 内部与 `content` 相同的 `parseHtml → compileRichText` 路径，包含 X 的真实主题解析；未挂载 Vue 组件。独立目录没有本地 OpenSpec 配置，`pnpm exec openspec context --json` 命令不可用；本阶段只做仓库实验，不作为功能提案或准入记录。

## 双端落地与待验收

1. 独立组件阶段再评审契约。经典端把生成内容传给 `wd-rich-text` 的 `content`；X 须保持模块自包含，改绑包内对应 `limits` / `resource`，不引用仓库脚本或经典工程。先验证目标编译器的正则、Map、错误类型和 Unicode 行为，再用同一语料对照。当前两端限制、资源文件一致，不等于将来可跳过复核。
2. `widgets` 的 `start/end` 为当前 HTML 的半开区间，仅用于拆分宿主 UI。代码复制使用独立按钮和未转义的规范化代码文本，高亮只考虑可选注入的文本片段，不加载默认高亮包，不信任返回 HTML。表格按每列 144px 给出试验宽度，保留 RichText 横滚容器，不给每个表格重复套滚动层；外部工具条单独渲染。拆段后仍按全文汇总预算及图片索引。
3. 微信原生 `rich-text` 子节点不可依赖独立点击，链接 / 图片必须走组件的交互节点与事件，复制和表格控制在兄弟 UI 上。经典静态表实测产生 `table`，X 静态表产生 `scrollWidth`，交互表走展开路径；这些只是树结构断言。
4. 待授权后，以实际示例页在经典 H5、微信 / 支付宝小程序、X Web（标注渲染器）、Android / iOS App Vapor 回放；鸿蒙另验。逐端记录 SDK、编译、真机点击与预览、失败图片、代码复制、横滚不撑页、停止后旧分片、最终一致性与帧耗时。此次没有设备、浏览器服务、端口或全量构建，所有平台实机表现未验证。
