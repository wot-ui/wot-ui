# X 主题样式发布检查

在仓库根目录运行。先只读核对生成资产，再生成独立发行制品并校验。默认命令只依赖仓库内容，在干净检出中即可运行。

```sh
pnpm check:release:x
```

需要复核新候选时，先将本次清单的路径设为 `CSS_CANDIDATES`。清单沿用 `{ "version": 1, "entries": [...] }` 格式，每项指定消费位置和目标平台。预览和核对使用同一文件。

```sh
pnpm build:x-assets --preview-css --css-candidates "${CSS_CANDIDATES:?请设置本次候选清单路径}"
pnpm exec esno scripts/wot-ui-x/release/check-css-rollout.ts --release --css-candidates "$CSS_CANDIDATES"
```

不传 `--css-candidates` 只核对生产模块，忽略磁盘上可能陈旧的预览目录。传入时，核对 `unpackage/css-rollout/preview-module` 的源码与生产一致；只允许两个生成的 Sass/TS 开关和构建清单不同。旧 `tokens.generated.ts`、组件、Schema、公开文档都不能借候选模式变化。两个模块分别从 Schema 和准入重新生成内存结果并逐文件比较；候选清单改变、生成物过期、混入其它会话源码或将候选当生产制品都会失败。预览不进入发行目录。

## 独立复核平台证据

`pnpm check:release:x` 保留准入清单、角色索引摘要、SCSS 编译、公开支持表、浅深色基准和制品一致性校验。历史报告中的 `sourceSHA256` 记录当时的源码，日常发版不会重绑它。输出 `checkedLocalEvidence: false` 表示本次未复核原始报告。标签中的 `Wot-X-SHA256` 由实际发行模块计算。

`pnpm check:x-support` 检查组件、平台声明、仓库相对路径及必填元数据。新增或扩大 CSS 准入仍需要真实平台验收。在保有验收资料的工作树运行以下命令。

```sh
pnpm check:x-evidence
```

该命令先检查主题报告与当前源码的绑定、原始制品、旧背景取样以及可选的改造前快照，再核对支持矩阵引用的文件。报告缺失、摘要过期、快照残缺或证据无效都会失败。可单独运行 `pnpm check:x-support --evidence` 核对支持矩阵的文件。不要为发版自动重绑或补造证据。

## 仓库内容检查

主题定义和默认值沿用仓库内的冻结基准，默认忽略 `unpackage/css-rollout/baseline` 和 `baseline.json`。

- 发布时按当前组件台账逐项核对公开组件、子组件和内部组件目录。历史七批清单位于 `scripts/wot-ui-x/replay/fixtures/theme-batches.json`，供批次重放使用。
- X 自有 Schema 的默认值和生成产物一致；浅/深主题各校验 1544 个键，其中 1522 个历史键保留改前摘要，22 个 Tabs 新键逐项核对经典版默认值和依赖。Provider 必须完整发布最终组件变量，不能漏项、重复、发布基础/语义或输出变量引用；不再使用“省略已开放变量”的旧 Provider 断言。
- 新 CSS 准入唯一来自 `theme-style-acceptance.json`，逐 consumer/属性/selector/节点/状态/平台/renderer 核对。报告绑定当前组件和公共实现摘要、十阶段实际取样、实际输出链及截图/原始制品摘要；旧报告不能批准新 SCSS 节点。
- 实际编译全部 `index.scss`，双向检查准入与单层消费、具体回退、平坦 BEM 和真实可达模板。多/少消费、错状态/属性/平台、嵌套 var、非法选择器或绕过 mixin 都失败。条件编译包含正式与实验 Web、iOS/Android Vapor，以及未开放 CSS 的微信、鸿蒙、非 Vapor 分支。
- `css-variables.md` 通过同一生成器核对。历史内联范围与新 SCSS 的真实节点、属性和 renderer 分别展示；候选不进入支持表。
- `--release` 对照当前生产模块与独立 `unpackage/release/uni_modules/wot-ui-x` 的全部文件摘要。

## 大批量矩阵准入与证据复核

同一平台可以生成 `kind: scss-theme-acceptance-matrix` 的平台级报告，避免把 800 多个消费项复制成逐 use 的重复截图清单。报告仍逐项列出 `token/consumer/property/selector/node/state/template/via/outputs`，并绑定：

- 冻结计划、该平台 review、逐阶段回执、3,256 项截图清单及截图归档的 SHA-256；
- 每个样式 owner 的当前源码摘要，生成开关与候选/生产模式不参与该摘要；
- Web VDOM 的七路逐 use 直接 CSS/最终输出断言；
- iOS/Android Vapor 的七路直接阶段、全 11 阶段真实节点记录及声明为空的自定义组件输出边界。

检查器要求报告完整覆盖目标平台候选，不接受少 use、多 use、重复阶段、未分类像素/元数据、失效制品或链接到 `uni-app-x` 之外的证据。发布前仍需运行 `build:x-assets --check-theme-schema`，核对实际 SCSS 双向消费、真实节点和七分支编译。

A 波与试点准入沿用已登记的生产报告和原始证据。历史矩阵生成命令已下线。需要复核 A 波时，使用下文的冻结证据重放，在独立目录生成草稿。新增准入应根据实际目标端的生产验收证据登记。

### 冻结证据重放

历史矩阵用下面的独立草稿入口。证据目录提供 `manifest.json`、`source.json`、`plan.json`、`raw/<运行名>/` 下的 review 和回执，以及对应的截图清单和归档。默认运行名为 `web-v39`、`ios-v1`、`android-v1`，可用 `--web-run`、`--ios-run`、`--android-run` 指定冻结证据中的其他名称。模块目录从证据包原始模块压缩包解出。

```sh
evidence=uni-app-x/tasks/2026-11-10-precompiled-theme/evidence
pnpm exec esno scripts/wot-ui-x/replay/replay-css-matrix-acceptance.ts \
  --evidence "$evidence/a-wave-production-admission-v1" \
  --module-source "$FROZEN_MATRIX_MODULE" --label replay-a-wave
```

工具核对冻结模块、计划与三端 review 的绑定，复用正式准入的逐 use、阶段和制品检查。草稿及复制的证据写入 `unpackage/css-rollout/matrix-replays/<label>/`。草稿只包含有该证据支持的目标，生产登记仍走现行准入流程。

历史编译消费审计使用带 `evidence-manifest.json`、`source.json` 和 `uses.json` 的证据目录。只读取原始模块快照内的历史组件声明，结果写到标准输出。Schema 覆盖不完整时保留缺口明细，并以非零状态退出。

```sh
pnpm exec esno scripts/wot-ui-x/replay/replay-css-migration-audit.ts \
  --evidence "$evidence/a-wave-joint-all-runtime-v2" \
  --module-source "$FROZEN_AUDIT_MODULE" --owners wd-badge,wd-loading
```

## 旧背景过渡约束

旧 51 背景入口保留，不继续扩大旧 helper 名单。名单摘要取自本轮开工前的 `tasks/2026-11-10-precompiled-theme/original.tar.gz`：提取 `styles/tokens.generated.ts` 的 `componentCssTokenNames`，按名称排序并对紧凑 JSON 数组计算 SHA-256，结果为 `42f9ea966e6e0b6fadbfa1e9ae679e3b4a69b9f432d22a88b4784419d081ad5b`。删项、换项或扩张均失败。

独立证据复核继续校验 `css-token-acceptance.json` 及其报告，旧通用样式历史表保留为历史证据。每个背景在组件中必须还有旧 `componentBackground` 调用或新的真实编译 SCSS 声明；运行期背景开关和具体默认回退另行逐项核对。新 SCSS 声明存在只用于确认迁移入口未丢失，是否开放仍由新准入决定。

旧 `backgroundCalls` AST 工具及测试保留用于历史回归，不再要求新样式通过 TS helper 才算消费，也不再借它批准新节点。尚未迁移组件的普通 helper 元数据在各自批次重新复核。本轮探查全量旧 AST 时，CalendarView `year/year.vue` 的普通调用出现旧 scope/键不一致；不修改其公共行为，不以旧非背景 scope 作为新 CSS 准入依据，交第 04 批核对。背景入口本身的检查通过。

**更早的默认基线。** 脚本的原始完整模块、浅/深主题三个摘要来自 `unpackage/css-rollout/baseline/` 的 611 文件基线，输入为按键排序的 `[key, value]` 数组紧凑 JSON，清单值为文件 SHA-256。有本地副本时验证全部文件并与旧 resolver 逐键对照；干净 checkout 只读冻结的主题摘要。不从当前源码、HEAD 或暂存区重建“改前”基线，不因失败更新摘要。这些摘要不代表 UI 通过。
