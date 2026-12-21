# Wot UI X 示例工程

本目录是 Wot UI X 的开发和演示工程，使用 uni-app x Vapor、TypeScript 和样式隔离 2.0。经典版工程位于仓库根目录的 `uni-app/`。组件安装、主题定制和 API 见 [Wot UI X 模块说明](uni_modules/wot-ui-x/readme.md)及 [X 版本文档](../docs/x/index.md)。

## 开发

1. 在仓库根目录运行 `pnpm install --frozen-lockfile`。
2. 在支持 uni-app x Vapor 的 HBuilder V 或 HBuilderX（5.31+）中单独打开本目录。
3. 选中 `uni-app-x` 工程并运行到目标平台。检查编译日志中的工程名称、目标设备和页面。

如使用 HBuilder V 的 SDK CLI，先导入本工程，并通过项目名指定入口。

```sh
"$HBV_SDK_CLI" launch web --project uni-app-x --browser Chrome --pagePath pages/index/index
```

`HBV_SDK_CLI` 指向本机已安装 SDK 的 CLI。鸿蒙运行需要匹配的 DevEco Studio、SDK 和设备或模拟器。使用桌面运行入口启动 App 后，可从首页打开组件 Demo 进行交互检查。

## 校验命令

以下命令从仓库根目录运行。

| 命令 | 用途 |
| --- | --- |
| `pnpm lint:x` | 检查 X 工程和维护脚本 |
| `pnpm type-check:x` | 检查组件库类型 |
| `pnpm type-check:x:demo` | 检查开发与官网 Demo 类型 |
| `pnpm test:x` | 运行组件逻辑测试，默认使用微信条件编译分支 |
| `pnpm check:docs:x` | 核对中英文组件文档及官网 Demo 入口 |
| `pnpm build:docs:x-demo` | 构建官网 X 版 H5 Demo |
| `pnpm check:release:x` | 核对主题准入清单、实际样式消费和独立 uni_modules 制品 |
| `pnpm check:x-support` | 校验支持矩阵的声明、路径与元数据 |
| `pnpm check:x-evidence` | 单独核对本地主题报告、源码摘要和支持矩阵引用的文件 |

独立制品输出到 `unpackage/release/uni_modules/wot-ui-x`。发行检查使用仓库内容，可在干净检出中执行。平台实测结果另行记录。[发布检查说明](../scripts/wot-ui-x/release/check-css-rollout.md)

## 目录

- [组件库](uni_modules/wot-ui-x/) 存放组件、公共逻辑和主题资产。
- [开发 Demo](pages/) 用于本工程运行和平台回归，路由登记在 [pages.json](pages.json)。
- [官网 Demo](docs-demo/) 提供文档中的交互示例，有独立的 [路由清单](docs-demo/pages.json)。
- [测试](tests/) 包含组件逻辑测试和[设备自动化用例](tests/automator/README.md)。

RootPortal 默认挂载到当前页面根布局。需要在声明位置渲染时设置 `root-portal=false`。[RootPortal 文档](../docs/x/component/root-portal.md)

组件维护按 [AGENTS.md](AGENTS.md) 执行，主题生成见[样式维护指南](uni_modules/wot-ui-x/styles/README.md)。
