# uni-app x 官方页面自动化

采用 [DCloud 快速开始](https://doc.dcloud.net.cn/uni-app-x/worktile/auto/quick-start.html) 的 Jest + uni-automator 链路，由官方 `hbuilderx-for-uniapp-test` 插件负责编译、连接目标和启动 Jest。它与 `pnpm test:x` 的 Vue/jsdom 契约测试独立。H5 使用 `web-chrome`，微信小程序使用 `mp-weixin`，App 使用 `app-android`、`app-ios-simulator`。

截至 2026-11-21，[场景目录](catalog.json)覆盖 103 个组件、382 条场景。H5 和 iOS 本轮自动化验收覆盖 102 个组件、376 条场景，H5 376/376 通过，iOS 374/376 通过。iOS 的两项失败均为 Button 动态默认插槽。VideoPreview 的 6 条场景由项目方手验，尚无回执。组件 API 完整性和各端支持情况继续按台账跟踪。

HarmonyOS API 20 模拟器曾通过 213 条历史场景。当前验收范围与历史结果分别见本地[阶段三验收](../../verification/2026-11-21-current-open-scenario-replay/final-ui-acceptance-report.md)和[鸿蒙自动化记录](../../verification/2026-11-05-harmony-automator.md)。本机使用 HBuilder V 及其官方测试插件适配，配置见 [V 启用记录](../../verification/2026-11-05-hbuilderv-automator.md)。

## 前置条件

1. 仓库已执行 `pnpm install`，Node 20+，pnpm 9；不升级根工程旧 uni-app / uni-automator 依赖。
2. 启动支持本工程 Vapor 的 HBuilder V 宿主（项目基线 5.31+），启用官方自动化插件并初始化测试环境。使用与 SDK 匹配的 Jest/uni-automator 与目标编译、运行扩展。
3. 为当前终端设置 `WOT_X_HBUILDER_CLI`，指向该宿主的 `cli` 可执行文件绝对路径；也可以每次传 `--cli`。不要自动回退到旧版 HBuilderX。
4. Web 需要插件的浏览器依赖；App 需要可用基座和已连接/启动的设备。通过 `adb devices -l`、`xcrun simctl list devices booted` 或 HarmonyOS 工具 `hdc list targets` 获取明确 ID，并确认设备没有其他验收任务。

本机 HBuilder V 使用 `/Applications/HBuilderV-Alpha.app/Contents/Resources/app/bin/cli`，由 V 的受管理插件接口加载官方插件。本地适配安装与卸载方式见启用记录；其他机器不能假定已有该适配。`doctor` 必须先成功，但它仅证明命令注册，不代表已具备设备、编译或签名条件。

V 的测试进程还需要通过 `--plugin-paths <JSON文件>` 传入本机完整插件路径映射。格式为 `{"插件ID":"已安装插件的绝对目录"}`，必须同时包含 SDK 内置插件（如 `uniapp-cli-vite`）、外置编译器（如 `compile-dart-sass`）及 V 内置的 `hbuilderx-language-services`；仅列 Sass 会覆盖默认查找并导致其他编译器缺失。入口将映射写入副本 `env.js` 的 `UNI_TEST_CUSTOM_ENV.HX_PLUGIN_PATHS`，沿用官方接口，路径文件不要提交。其他宿主不需要此参数时可省略。

## 从一个组件开始

以下命令在仓库根目录执行，CLI 路径需要替换为已配置的实际宿主：

```bash
export WOT_X_HBUILDER_CLI='/实际安装目录/cli'
pnpm test:e2e:x doctor --platform web-chrome
pnpm test:e2e:x prepare --platform web-chrome --suite button
pnpm test:e2e:x run --platform web-chrome --suite button
```

`prepare` 不需要 CLI，不启动设备，输出临时工程路径和记录目录。`run` 会创建新的独立副本并通过 `cli project open --path` 导入，再执行官方命令；不会复用前次 prepare 产物或旧报告。GUI 初始化或手动运行时也只导入输出的临时副本，避免插件改写原工程。

Android 宿主找不到 `adb` 时，可通过 `--adb` 将已安装工具的绝对路径写入隔离副本的官方 `HX_CONFIG_ADB_PATH`；不修改全局 PATH 或宿主设置。

H5 桌面补验使用 `--platform web-chrome --headed`，仅将隔离副本的浏览器设为可见。Jest 报告只计算登记用例；随后通过桌面实际文件选择或拖动的结果须独立保存操作、截图与源摘要，不能改写原报告。

H5 每次运行在隔离副本使用独立可用端口，测试浏览器将 localhost 解析到 127.0.0.1，避免误入其他工程的 IPv6 预览服务。副本 manifest/env 记录端口、浏览器参数及生成摘要，原工程配置不变；端口冲突时 strictPort 明确失败。不设置 h5.url，因为该 SDK 会将它视为已有远端服务而跳过编译。

```bash
pnpm test:e2e:x run --platform app-android --device '<adb设备ID>' --adb '<adb可执行文件绝对路径>'
pnpm test:e2e:x run --platform app-ios-simulator --device '<已启动模拟器UDID>'
pnpm test:e2e:x run --platform mp-weixin --wechat-tool '/Applications/wechatwebdevtools.app'
pnpm test:e2e:x run --platform app-harmony --device '<hdc设备ID>'
```

默认运行 `button,popup,tabs,input`；`--suite button,input` 可选择子集。`--timeout 900` 是官方测试 CLI 的超时秒数，默认 15 分钟；预检命令单次最多 30 秒。四个入口均设置 `--vapor true`；App 设置 `--vapor_render_target bytecode`，Web 子命令没有这个参数。

首批未开放 `app-ios` 真机和证书参数。官方插件新版本已有 iOS 真机命令，但需要单独接入签名及日志保护；不能沿用旧文档推断“官方永远只支持模拟器”。

## 全组件选择与完整性

```bash
pnpm test:e2e:x catalog --check
pnpm test:e2e:x catalog --require-complete --component wd-button
pnpm test:e2e:x prepare --platform app-ios-simulator --batch B01
pnpm test:e2e:x run --platform app-ios-simulator --component wd-icon
pnpm test:e2e:x run --platform app-ios-simulator --scenario icon.click
pnpm test:e2e:x run --platform app-ios-simulator --scenario button.form,button.content
pnpm test:e2e:x run --platform app-ios-simulator --all --timeout 1800
pnpm test:e2e:x summary --all --runs <同版本运行目录1>,<同版本运行目录2>
```

`--suite`、`--component`、`--batch`、`--scenario`、`--all` 互斥。`--scenario` 支持逗号分隔的多个 ID，可在一次编译/启动中复验一个失败集合；未知、空白与重复 ID 均拒绝执行。只注册选中的用例，不把未选场景登记为 skip。`--all` 表示运行所有已登记场景，**不等于覆盖完整**；只有逐组件 API 映射经审查并通过 `--require-complete` 才能称为实现完整。完整性的准入与平台执行成功分开，不能以多次局部成功拼出全量通过。

Button 的加载颜色检查读取实际截图像素，使用 Python 3 与 Pillow（含 ImageCms）把嵌入 ICC 的截图颜色转为 sRGB 后比较；原截图保留。缺少该依赖时按检查失败报告，不跳过颜色验收。原生 loading 的样式查询可能与实际绘制颜色不同，不能只据查询值判断可见颜色。

Picker、DatetimePicker、SelectPicker 的白底夹具另检查打开/关闭截图区域：归一化 x=5%–95%、y=55%–94%，打开时白色比例小于 0.99，关闭后大于 0.999；计数和真实操作同时保留。该断言不作为通用页面可见性检查。iOS 删除节点后仍可能返回旧尺寸，不能单据 size() 判断弹层仍可见。Table 虚拟滚动在 App 使用官方 device.swipe，H5 使用官方 scroll-view.scrollTo；后者证明滚动与窗口更新，不证明浏览器手指手势。

台账有 103 项；支持矩阵少一项 PortalHost 的差异单独记录。普通组件初始/更新场景只覆盖测试中列明的具体行为，手势、媒体、文件与系统 UI 不由简单挂载代替。PNG 场景读取真实导出文件并检查签名、尺寸、IDAT 解压及 IEND；二维码语义解码仍需单独验收。

## 用例与证据

| 套件 | 场景 | 可观察断言 |
| --- | --- | --- |
| Button（3 条） | 正常点击、禁用/加载、恢复可用 | 阻止回调，解除状态后原按钮均恢复点击 |
| Popup（2 条） | 打开/关闭图标、连续开关三次 | v-model、生命周期准确计数、每轮滚动锁释放 |
| Tabs（2 条） | 点击切换/禁用项、父级赋值再点击 | active/disabled 反馈、真实 A/B 面板显隐 |
| Input（2 条） | 键盘输入/清空、父级赋值/清空/再赋值 | v-model 与原生输入元素值一致、clear 准确计数 |

夹具直接导入真实库组件，测试副本只注册所选夹具路由，保持正式 Demo 与原 pages.json。原生测试发现的 ImagePreview / VideoPreview 重复关闭回调已获用户授权修复，并补契约和原生回归。Vapor 优先按渲染节点 class 查询；其他平台找不到时，再按自定义组件边界逐层查询。使用 [官方 API](https://doc.dcloud.net.cn/uni-app-x/worktile/auto/api.html) 的元素交互和可见反馈，不用 `callMethod` 直接调用成功回调。

iOS / Android Input 使用 `program.device.keyboard.input()`：夹具通过公开 `focus` 属性聚焦，测试等待实际 focus 事件再输入。本机 SDK 的 `element.input()` 返回后输入值仍为空，Android 的相同 API 出现超时，两个平台改用设备键盘输入。设备键盘 API 需要 `idb` 客户端及 `idb_companion`；可通过 `--idb '/绝对路径/idb'` 将路径传给官方 `HX_CONFIG_IDB_PATH`，companion 放同目录或标准安装位置。HarmonyOS 使用同一官方设备键盘 API 并传入 x/y；本版 Vapor 的子节点 offset 实测相对组件根节点，测试补上根节点与页面上方原生导航栏偏移，SDK 自行换算 DPR。已在 API 20 模拟器验证输入与清空，定位数据保存在运行日志。其他平台保留 `element.input()`，尚需分别验证。输入中文组合、键盘布局差异和真机行为不在本条英文输入冒烟的通过范围。

Button、Popup、Tabs 和清空操作采用自动化元素交互，不等于物理点击命中、拖拽或动画视觉质量验收。截图只是调查附件，不是图像基线断言；截图失败记录日志，不改变功能断言结果。Popup 夹具不覆盖 rootPortal 外移；后续应分别增加。

每次运行记录位于 `uni-app-x/unpackage/automator/<runId>/`（git 忽略）：

- `run.json`：请求平台、设备 ID、CLI 路径/版本、运行状态、源码摘要、临时工程路径和保留锁。
- `*.command.json`、`*.log`：实际参数数组与完整 stdout/stderr。
- `source.json`：复制文件的 SHA-256、生成配置和依赖链接位置。库源码按字节复制，依赖链接至当前仓库 node_modules；运行期间不要安装/升级依赖。
- `results/report.json`：自定义 Jest reporter 生成的最终报告；包含每个断言结果。
- `results/runtime-*.json` 与 `results/screenshots/`：页面返回的系统信息与截图；`screenshots/index.jsonl` 关联完整测试名和图片文件，文本等待失败附预期值与最后读取值；缺报告/超时请到 `run.json` 指向的临时工程 `.automator/` 查看。

只有 CLI 无错误、报告属于本次运行、所选 scenarioId 集合逐项执行且通过、无 skip/todo，并且系统信息符合请求平台，运行器才返回成功。CLI 退出 0、prepare 成功、doctor 成功都不是测试通过；模拟器结果不能代表真机。

锁位于系统临时目录 `wot-x-automator-locks/`，协调本运行器发起的宿主/设备任务。它不能识别 GUI 或其他工具的占用。超时只终止当前 CLI 子进程，缺报告或超时时保留锁；必须确认宿主中的测试已停止后，按 `run.json.retainedLocks` 精确移除本次锁。不要批量删锁或终止其他任务。临时副本保留供调查，确认无后台任务后可清理本次副本；从宿主移除导入的临时工程需自行处理。

## 维护检查

```bash
pnpm test:e2e:x:runner
pnpm lint:e2e:x
pnpm type-check:e2e:x
```

运行器回归包含故障报告、缺报告的模拟 CLI 集成、路径参数、锁冲突与真实源码快照；它们不启动目标 App。新增场景时维护 `catalog.json` 的稳定 ID、组件关联、夹具路由与测试定义。运行器从台账推导数量，默认 9 条基线保持不变。`automator-inventory.ts` 仅生成 API 候选，不会自动声称覆盖已完成。真实平台验证后再考虑设备 CI 和合并门禁；本次不自动更改支持矩阵。

## 契约覆盖率

```bash
pnpm coverage:x --pool=threads --maxWorkers=2 --minWorkers=2
pnpm coverage:x:summary
```

报告位于 `uni-app-x/unpackage/coverage-x/<platform>/`。`coverage:x:summary` 按实际源码文件累计 branches/functions/lines 的命中数，生成 103 个组件的 `components.json` 和 `components.md`，分别列出是否达到 80% / 90%；任一源码文件缺失不能达标。仅统计组件目录内 `.ts/.vue`，不含 `.d.ts` 和纯类型文件（逐文件记录排除理由），共享 composables 不并入某个组件的分母。关键组件使用 90% 要求。失败时也会生成覆盖报告供定位，必须另外核对 Vitest 报告完整成功；百分比不代表原生平台通过率。

不要使用 `--pool=forks` 与当前 singleFork 配置组合跑全集：本机已验证会触发 `enableAutoUnmount cannot be called more than once`，使大量套件初始化失败。失败报告单独保留，不参与完整覆盖结论。

实现依据：[官方 CLI 文档](https://doc.dcloud.net.cn/uni-app-x/worktile/auto/hbuilderx-cli-uniapp-test.html)、[插件命令定义](https://github.com/dcloudio/hbuilderx-for-uniapp-test/blob/main/package.json)、[插件启动实现](https://github.com/dcloudio/hbuilderx-for-uniapp-test/blob/main/src/HBuilderXCli.js)。Jest environment/teardown 由插件选取匹配 SDK 的版本，不从根工程的旧 uni-automator 推断兼容性。
