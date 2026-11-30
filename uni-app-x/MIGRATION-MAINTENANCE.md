# Wot UI 组件库内部迁移维护

本文记录本仓库的组件库维护入口。业务项目从 Wot UI 升级到 Wot UI X 时使用 `migrate-wot-ui-to-x` Skill。

下列路径均相对仓库根目录；先读取本目录 AGENTS.md 和现有文件，后续变动以当前源码、用户决定和项目约定为准。

## 目录与现有工具

| 内容 | 位置 |
| --- | --- |
| 旧组件 | uni-app/src/uni_modules/wot-ui/components/wd-组件名/ |
| 旧 Demo | uni-app/src/subPages/组件名/Index.vue |
| x 约定 | uni-app-x/AGENTS.md |
| x 组件及制品源 | uni-app-x/uni_modules/wot-ui-x/ |
| x 开发验收 Demo | uni-app-x/pages/组件名/index.uvue |
| x 公开文档 Demo | uni-app-x/docs-demo/pages/组件名/ |
| x 测试及记录 | uni-app-x/tests/、uni-app-x/verification/ |
| x API 与接入资料 | docs/x/component/、docs/x/guide/、uni-app-x/uni_modules/wot-ui-x/readme.md |
| 发布与制品 | `scripts/wot-ui-x/release/`，总检命令 `pnpm check:release:x` |
| 主题生成与准入 | `scripts/wot-ui-x/theme/` |
| 文档、支持矩阵与覆盖率 | `scripts/wot-ui-x/quality/` |
| 设备自动化 | `scripts/wot-ui-x/automator/` |
| 冻结验收重放 | `scripts/wot-ui-x/replay/` |

脚本测试放在各自目录的 `tests/` 下。单独验证某个脚本时，在仓库根目录运行对应文件，例如 `pnpm exec esno --test scripts/wot-ui-x/theme/tests/check-theme-style-css.test.ts`。

当前是同仓双包、独立 Demo 工程。沿用 TS/Vapor 与样式隔离约定；普通组件使用 .vue，页面/App.uvue 保留工具链所需后缀。经典应用根目录为 uni-app/，不以旧版目录约定覆盖 x 专用路径，也不为了 x 升级旧 DCloud 依赖。

先核对 package.json，再使用现有入口：pnpm lint:x、pnpm type-check:x、pnpm test:x、pnpm build:lib:x。测试可通过 `WOT_X_TEST_PLATFORM` 选择 `app`、`h5`、`mp-weixin`、`mp-alipay` 或 `app-harmony` 条件编译分支。令牌和图标通过 build:x-assets 及生成脚本维护，不手改生成文件。

组件新增时检查 `index.ts`、`global.d.ts`、easycom、`pages.json` 和首页分类。迁移 Demo 时参考经典版的示例顺序，并按需使用 `create-demo-page` 与组件基线 Skill。

## 规划与验收

本机已配置 OpenSpec 时，可用本地提案跟踪跨模块改造。旧批次方案和回执保存在维护者本地的 `openspec/`、`uni-app-x/tasks/` 和 `uni-app-x/verification/`。

组件行为以当前源码为准。先运行 [README 中的校验命令](README.md#校验命令)，再按实际影响在目标平台验证正式 Demo。维护记录需注明源码快照、编译器、运行环境和复现步骤，并分别记录构建、自动化和设备交互结果。
