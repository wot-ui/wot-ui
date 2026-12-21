# 贡献指南

### 介绍

感谢你使用 Wot UI。

以下是关于向 Wot UI 提交反馈或代码的指南。在向 Wot UI 提交 issue 或者 PR 之前，请先花几分钟时间阅读以下内容。

### Issue 规范

- 遇到问题时，请先确认这个问题是否已经在 issue 中有记录或者已被修复。
- 提 issue 时，请用简短的语言描述遇到的问题，并添加出现问题时的环境和复现步骤。
- 如果在提问前，无法确认怎样的一个问题是好的、更容易被回复的问题，可以读一读[提问的智慧](https://github.com/ryanhanwu/How-To-Ask-Questions-The-Smart-Way/blob/master/README-zh_CN.md)。

## 参与开发

- 请先 [fork](https://help.github.com/cn/github/getting-started-with-github/fork-a-repo) 一份组件库源码到自己的 github。
- 使用 `git clone` 将自己 github 上 fork 得到的源码同步到到你的本地
- 请确保基于 `master` 分支进行开发，我们只接受此分支上的代码贡献。

### 经典版命令入口

经典版源码位于 `uni-app/src/`，开发、构建和测试命令定义在私有工作区 `@wot-ui/uni-app-demo`。在仓库根目录或 `uni-app/` 中均可执行 `pnpm dev:h5`、`pnpm build:h5` 和 `pnpm test:h5 --run tests/components/wd-button.test.ts`。测试文件参数相对于仓库根目录，H5 产物写入根目录的 `dist/build/h5/`。

经典版 DCloud 平台包和 Vite 编译插件统一在 `uni-app/package.json` 维护。根测试工具和 X 单测直接导入的 DCloud 包分别列在各自的 `devDependencies` 中。

### 代码规范

在编写代码时，请注意：

- 确保代码可以通过仓库的 `ESLint` 校验。
- 确保代码格式是规范的，使用 `prettier` 进行代码格式化。

### 关于新功能

新功能、破坏性变更、跨模块改造或架构调整先评审方案再实现。已配置 OpenSpec 的工作区可按本地工作流维护方案。小型 bug 修复、拼写和文档微调可直接修改。

新功能需要标注最低版本号，如何确定版本号呢？当然没那么复杂啦！只需要各位贡献者在`/docs/*.md`内需要显示最低版本号的地方写上`$LOWEST_VERSION$`占位符即可；当下一次发版时，脚手架将会自动确定版本号并替换全部`/docs/*.md`中的`$LOWEST_VERSION$`占位符

```
| 参数  | 说明            | 类型     | 可选值    | 默认值    | 最低版本           |
| ----- | --------------- | ------ | --------- | --------- | ---------------- |
| text  | 设置通知栏文案  | `string` | -         | -         | $LOWEST_VERSION$ |
```

## Commit

可以自由填写提交标题，也可以暂存改动后运行 `pnpm commit`，按提示选择类型和影响范围。推荐使用 `type(scope): [组件名] 描述`，方便在提交列表里查找组件和框架。

| 范围 | 适用改动 | 提交示例 |
| --- | --- | --- |
| `uni-app` | Wot UI 经典版 | `fix(uni-app): [tabs] 修复横向滚动` |
| `uni-app-x` | Wot UI X | `fix(uni-app-x): [tabs] 修复横向滚动` |
| `both` | 两套框架 | `feat(both): [button] 增加新尺寸` |
| `repo` | 仓库工具、CI、贡献指南等 | `chore(repo): 更新提交模板` |

### 变更说明

组件修复、新功能、破坏性变更和文档主题包的用户可见改动，请运行 `pnpm changeset`，把生成的 `.changeset/*.md` 随代码一起提交。纯测试、CI、贡献指南和普通文档改动可以跳过。

1. 只选实际改动的包。经典版选 `@wot-ui/ui`，X 版选 `@wot-ui/x`，主题包选 `@wot-ui/vitepress-theme`。两端共用的改动在同一份说明中选两个组件包。
2. 修复选 `patch`，兼容的新功能选 `minor`，破坏性变更选 `major`。写清组件、用户可见的变化和必要的迁移步骤。
3. 用 `pnpm changeset status` 查看计划。三个包按最高级别统一升版，日志按每份说明中选中的包标明范围。

例如，下面的说明只会出现在 uni-app x 分组。

```md
---
"@wot-ui/x": patch
---

修复 Tabs 横向滚动后无法定位选中项的问题。
```

## 提交 Pull Request

### 参考指南

如果你是第一次在 GitHub 上提 Pull Request ，可以阅读下面这两篇文章来学习：

- [第一次参与开源](https://github.com/firstcontributions/first-contributions/blob/main/translations/README.zh-cn.md)
- [如何优雅地在 GitHub 上贡献代码](https://segmentfault.com/a/1190000000736629)

### Pull Request 规范

在提交 Pull Request 时，请注意：

- 保持你的 PR 足够小，一个 PR 只解决单个问题或添加单个功能。
- 当新增组件或者修改原有组件时，记得增加或者修改对应的文档、Usage 和暗黑模式样式。
- 在 PR 中请添加合适的描述，并关联相关的 Issue。

### Pull Request 流程

1. fork 主仓库，如果已经 fork 过，请同步主仓库的最新代码。
2. 基于 fork 后仓库的 master 分支新建一个分支，比如 `feature/add_button`。
3. 在新分支上进行开发，开发完成后，提 Pull Request 到主仓库的 main 分支。
4. Pull Request 会在 Review 通过后被合并到主仓库。
5. 等待组件库发布新版本。

### Pull Request 标题格式

PR 标题建议与提交使用相同格式，如 `fix(uni-app-x): [tabs] 修复横向滚动`。Squash 合并时保留框架和组件名。

### 同步最新代码

提 Pull Request 前，请依照下面的流程同步主仓库的最新代码：

```bash
# 添加主仓库到 remote
git remote add upstream https://github.com/wot-ui/wot-ui.git

# 拉取主仓库最新代码
git fetch upstream

# 切换至 master 分支
git checkout master

# 合并主仓库代码
git merge upstream/master
```

## 构建双平台文档

中文官网沿用经典版的 `/guide/`、`/component/` 和 `/demo/`，X 版页面位于 `/x/`。X 版示例沿用经典版文档的分组与顺序。在 `uni-app-x/docs-demo/pages/` 编写面向使用者的示例，在同目录树下的 `uni-app-x/docs-demo/pages.json` 注册公开页面。文档源码片段和在线 Demo 共用该示例。用于验证平台能力、复现问题或执行验收的页面和操作说明保存在 `uni-app-x/` 开发工程中。

在装有 HBuilderX / HBuilder V SDK 的构建机上，将 `UNI_HBUILDERX_PLUGINS` 设为 SDK 的 `plugins` 目录（其中包含 `uniapp-cli-vite`），运行 `pnpm build:docs`。该命令编译两套 Web Demo，并生成 `docs/.vitepress/dist/`。

分机构建时，SDK 构建机设置 `WOT_X_ARTIFACT_DIR=uni-app-x/unpackage/docs-artifact` 后运行 `pnpm build:docs:x-demo`。交接整个 `docs-artifact/`，其中 `web/` 为静态资源，`manifest.json` 记录源码 SHA、SDK 完整版本、编译器摘要和逐文件 SHA-256。在官网构建机上将 `WOT_X_WEB_DIST` 设为解包后的 `web/` 目录，再运行 `pnpm build:docs`。构建会校验来源清单并清理旧 X Demo 缓存。

本地编写文档时，先生成一次 X Demo，再运行 `pnpm dev:h5` 和 `pnpm dev:docs`。修改 X 示例后重新执行 `pnpm build:docs:x-demo`。

### EdgeOne 自动部署

正式接入采用 `pnpm build:docs:edgeone`。该命令设置 EdgeOne 构建标记、发布校验和 Node 堆上限后，直接复用现有 `pnpm build:docs`。X Demo 构建脚本按标记准备固定 SDK，最终产物检查由已有 `demoCopy.ts` 在复制经典 Demo 后调用。2026-11-26 的隔离项目完整部署 `dp862afx9kz9` 成功，源码为 `fbbc73bd5bf7c3031854fe40aa24ecf9d253dc9a`，4 核 6 GiB 容器峰值为 4449 MiB，总用时 268 秒。

完整构建按以下顺序执行。

1. 从 DCloud 下载固定 HBuilderX `5.34.2026102909` Linux x64 归档，在流式解压时校验总大小和 SHA-256，仅提取编译需要的插件。
2. 使用固定版本和摘要的 Web 编译器执行 `build:docs:x-demo`，生成 `/x/demo/` 和来源清单。
3. X 构建结束后清理临时 SDK，继续执行 `build:docs` 中已有的经典 H5、主题、文档和 Demo 复制步骤，最后检查完整产物。X 编译失败也会清理 SDK，并终止后续构建。
4. 输出 `docs/.vitepress/dist`，由现有 EdgeOne Git 项目完成部署。日志在三个阶段打印 `EDGEONE_MEMORY`，包含可用的容器当前用量、历史峰值和内存上限。

两个构建阶段均设置 `NODE_OPTIONS=--max-old-space-size=2048` 和 `WOT_DOCS_RELEASE=true`。X 文档使用精简示例，主题按需注册 Element Plus 组件。升级 SDK 或恢复完整示例源码时，需要重新验证整个构建的内存峰值。

`/.edgeone/` 是 EdgeOne 构建时生成的元数据目录，已加入 `.gitignore`。源码身份仍通过真实 Git 状态生成，存在未提交源码时会打印具体路径并拒绝发布。这个入口面向干净的 Linux checkout，本地正在编辑的工作区可能因发布校验而失败。

2026-11-26 通过正式项目控制台核对的接入清单如下。

| 设置 | 当前值 | 正式接入目标 |
| --- | --- | --- |
| 项目 | `wot-ui`，`pages-qk088lugcizr` | 使用该项目 |
| Git 仓库 | `wot-ui/wot-ui` | 使用该仓库 |
| 生产分支 | `release` | 使用该分支 |
| 生产域名 | `v2.wot-ui.cn` | 使用该域名 |
| 框架、根目录 | Vite，`./` | 使用当前设置 |
| 输出目录 | `docs/.vitepress/dist` | 使用该目录 |
| 安装命令 | `pnpm install` | 使用该命令及提交的锁文件 |
| 构建命令 | `pnpm build:docs` | 启用时改为 `pnpm build:docs:edgeone` |
| Node.js | `22.17.1` | 使用该版本 |
| 构建规格 | 4 核 6 GB | 使用已验证规格 |
| 生产、预览自动部署 | 均开启 | 由 Git 推送触发完整构建 |
| EdgeOne 环境变量 | 空 | 脚本内提供固定 SDK、仓库和发布校验配置 |

发布通过现有 EdgeOne Git 集成触发。EdgeOne 通过官方地址下载工具链，每次完整构建需要下载约 1.41 GB 的归档。

正式启用前应完成以下步骤。

1. 将完整构建脚本、命令、`/.edgeone/` 忽略规则、文档内存优化和对应测试作为同一组源码变更审查，确认 `pnpm test:docs:edgeone`、`pnpm check:docs:x` 和主题类型检查通过。
2. 记录该项目最近一次成功生产部署 ID，安排源码进入 `release` 和构建命令切换的顺序。生产自动部署开启，源码推送及控制台配置保存应在计划上线时协调执行。
3. 在计划上线时将现有项目构建命令设为 `pnpm build:docs:edgeone`，从包含全部变更的提交进行首次部署。
4. 等待 EdgeOne 终态成功，核对生产 `/deployment-manifest.json` 的完整 SHA 和 `sourceDirty=false`、`/x/demo/build-manifest.json`，并验收首页、中英文文档、`/demo/`、`/x/demo/` 及 `llms.txt`。

回滚时在现有项目恢复记录的成功部署，并重新检查生产域名。需要回到旧构建链时，同时恢复与目标源码版本匹配的构建命令。完整构建方案目前处于本地准备阶段，正式项目的构建命令切换和首次生产部署待执行。

### 同步发布 npm 包

提交待发布的 Changeset 后，在干净工作区运行 `pnpm release-tag`。选择 `latest`、`alpha`、`beta` 或 `rc`，核对目标版本和中文日志后确认。由此入口统一执行 Changesets 升版、根版本同步、主题构建、lint 和基于仓库内容的 X 发行检查。请勿提前运行 `changeset version` 或 `changeset publish`。

在干净检出中运行 `pnpm check:release:x` 即可预检 X 制品，无需复制 `uni-app-x/verification/` 或 `uni-app-x/tasks/`。标签中的 `Wot-X-SHA256` 绑定发行目录的实际内容。平台验收单独记录，新增或扩大 CSS 准入时按[主题检查说明](../scripts/wot-ui-x/release/check-css-rollout.md)复核证据。

预览版保留变更说明和 `.changeset/pre.json`。同一预览渠道再次发版需要新的 Changeset。将同一批变更从 `alpha` 晋级到 `beta` 或从 `beta` 晋级到 `rc` 时，可以直接选择目标渠道。选择 `latest` 转正并汇总预览期间的说明。正式版会替换文档的 `$LOWEST_VERSION$` 占位符。

检查通过后，脚本提交并创建带 X 制品摘要的附注标签。推送标签触发 npm 发布，正式版 GitHub Release 使用该版本的仓库日志。检查失败会恢复版本、日志和 Changesets 状态。如 lint 修改了其他源码，请检查这些改动后再重试。

#### 发布中断后如何恢复

若发布进程被强制终止，先确认构建子进程也已退出，在原主机、原工作树运行 `pnpm release-tag --recover`。

- **提交前中断**。脚本将发布文件上的改动存入 Git stash 并输出标识。用 `git stash show -p --include-untracked <标识>` 检查需保留的编辑，确认工作区干净后重新运行 `pnpm release-tag`。
- **提交后中断**。若 HEAD 已变化，恢复命令只解除锁。此时先核对发布提交和标签。正式版提交已经消费 Changeset，直接补建缺失的标签即可。

以下以 `2.6.0` 为例，请替换为实际版本。在发布提交上运行这些检查，确认 HEAD、版本和制品摘要，并检查本地和远端是否已有标签。

```sh
git log -1 --format=full
git tag -l v2.6.0
git ls-remote --tags origin refs/tags/v2.6.0
```

已有标签时核对其指向和内容。仅在两处都缺失时执行补建。正常发布和补建都从发布提交读取 `Wot-X-SHA256`，即使本地制品已清理也能恢复。

```sh
pnpm release-tag --recover-tag v2.6.0
git cat-file -p refs/tags/v2.6.0
```

确认标签指向原发布提交，标题为 `chore(release): 2.6.0`，正文的 `Wot-X-SHA256` 与制品摘要一致后，按正常流程推送。

**旧版发布提交缺少摘要时**，在该提交的干净工作树中重新执行 X 发行检查。用检查通过的模块生成摘要并手动补建附注标签。检查失败时先解决验收问题。

```sh
version=2.6.0
test "$(node -p "require('./package.json').version")" = "$version" &&
  pnpm check:release:x &&
  digest=$(pnpm exec esno -e "import { moduleDigest } from './scripts/wot-ui-x/release/check-css-rollout'; console.log(moduleDigest('uni-app-x/unpackage/release/uni_modules/wot-ui-x'))") &&
  test "${#digest}" -eq 64 &&
  printf '%s\n' "$digest" | grep -Eq '^[a-f0-9]{64}$' &&
  git tag -a "v$version" HEAD -m "chore(release): $version" -m "Wot-X-SHA256: $digest"
```

#### 补发说明与 npm 配置

如需补发历史正式版的 GitHub Release 说明，在 GitHub Actions 中从 main 手动运行 Release and Publish，填写原标签并勾选 `notes_only`。此入口仅从该标签提取日志并创建或更新 GitHub Release。

三个包均通过 npm Trusted Publishing（OIDC）发布。每个包的绑定使用 GitHub 仓库 `wot-ui/wot-ui` 和工作流 `release.yml`，并允许直接执行 `npm publish`。新建绑定后，首次成功发布应在 npm 设置页显示的截止时间前完成。发布后在设置页确认该连接显示为 `Valid`。
