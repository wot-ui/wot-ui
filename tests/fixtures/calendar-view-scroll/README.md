# Issue #102：CalendarView 滚动验收

本夹具只用于隔离验收，不注册到正式 Demo。实现阶段没有启动编译器、浏览器、开发者工具或模拟器。设备验收由协调会话持有 `validation.lock` 后逐框架、逐平台串行执行。

## 契约

日期面板（`date`、`dates`、`datetime`、`week`、`daterange`、`datetimerange`、`weekrange`）先取最早的有效选中时间戳。忽略数组中的空值和无效时间戳；`0` 是有效时间戳。没有有效值或最早值越界时回退今天，再把今天夹到 `[minDate, maxDate]`。只移动视口，不回写选择值或发出 `change` / `update:modelValue`。

采用 Issue 原文“滚动至当天时间”与 PR #104 的行为；PR #193 直接夹取选中值边界与此不同。`month` / `monthrange` 走年面板，不在本次修改范围。非法或反向边界不渲染月份，定位为零，避免无穷生成月份或读取空数组。

## 装载

- 经典：复制 `tests/e2e/fixtures/calendar-view/scroll-range.vue` 到**隔离验收快照**的 `uni-app/src/pages/calendar-view-scroll/index.vue`，仅在该快照的 `uni-app/src/pages.json` 注册 `pages/calendar-view-scroll/index`。源码使用 `@/` 模块别名，复制后无需改导入。不要修改原工作区或其他任务快照。
- X：保留 `uni-app-x/tests/automator/fixtures/calendar-view-scroll.uvue` 原位置，在**隔离验收快照**的 `pages.json` 注册 `tests/automator/fixtures/calendar-view-scroll`。现有 automator 场景清单尚未登记这条路由；应在任务快照注册后用官方入口或 UI 打开，不将现有 `calendar-view` 冒烟冒充本场景。
- 夹具读取设备本地日期；验收期间保持设备日期不变，接近午夜时重新进入夹具。屏幕显示用例、目标日期、原始 model 和两个事件计数。

## 共用交互

1. 首次进入为“低于范围：回今天”。确认显示的目标日期行可见，没有跳到列表底部。手动滚到另一月份后按“重新定位”，应回到同一目标。
2. 按“下一用例”逐项执行，共 20 项：低于范围、高于范围、最小边界、最大边界、undefined、null、NaN、Infinity、-Infinity、空数组、无序多选、不完整范围、混合非法项、最早项越界、week、weekrange、datetime、datetimerange、按月模式、按年月模式。
3. 每项对照屏幕“目标”与可见日期行；最大边界附近允许原生滚动容器在内容末端限位，但目标必须可见。固定模式只展示目标所在的一个月份，不应累计未渲染月份的高度。
4. 每项手动滑到别处，按“重新定位”，然后“隐藏/显示”两次重新显示，重复三轮。目标正确，`model` 不变，`updates:0;changes:0` 始终保持。不要点击日期或时间滚轮，以免把正常选择事件与滚动事件混淆。
5. 按“动态范围”回到低于范围用例并依次切换：全部为未来日期 → 全部为过去日期 → 原范围。预期分别为新最小边界 → 新最大边界 → 今天。原始 model 与事件计数保持不变，缩短月份列表不能报错或停在已删除月份。
6. 逐项记录框架、SDK、renderer、源码摘要、构建日志、启动日志、设备型号/系统、前后截图及计数。编译、启动、交互分别登记状态。

## 六端差异

| 平台 | 经典 uni-app | uni-app x |
| --- | --- | --- |
| H5 | 编译真实 H5 产物，打开隔离夹具路由；检查内部滚动容器而非页面滚动 | 明确记录 VDOM/Vapor；检查窗口化月份与目标日期行，不能只读传入的 scroll-top |
| 微信 | 开发者工具导入本快照构建；重点验收小于最小值的原 Issue 场景及隐藏重开 | 官方微信编译与开发者工具；重点检查隐藏后实际滚动偏移重新校准及月份窗口 |
| 支付宝 | 使用当前 SDK 编译并在支付宝开发者工具执行全部交互 | 先确认当前 SDK 的官方编译与 UI 能力；现有 automator runner 无支付宝枚举，不具备路径时记 blocked/unsupported |
| Android | Android 模拟器运行 App 编译产物；用手势离开目标后反复定位 | App Vapor；实际滚动确认、隐藏零高度回报与窗口化结果均需观察 |
| iOS | iOS Simulator 安装本快照对应基座/构建，执行全部交互 | App Vapor + iOS Simulator；观察实际目标可见、重开与窗口过渡，不以逻辑测试替代 |
| 鸿蒙 | 使用当前 SDK 的官方 App 鸿蒙构建及鸿蒙模拟器，能力不足明确 blocked | 官方 app-harmony 构建与鸿蒙模拟器；确认日期行和实际窗口一致，SDK/基座缺失记 blocked |

## 无设备验证

```sh
node --experimental-strip-types --test tests/components/wd-calendar-view-scroll-date.test.mjs
pnpm test:h5 run tests/components/wd-calendar-view.test.ts
pnpm test:x tests/calendar-view.test.ts
pnpm type-check
pnpm type-check:x
```

Node 逻辑测试直接导入两份生产解析函数，验证 8 组共 102 条断言，覆盖非有限值、数组不被排序修改、今天在范围内外、合法边界、时间戳 0、单日和动态范围。它不能验证 SFC 类型、真实滚动、Vapor 或原生布局。实现阶段该 worktree 缺少 node_modules，Vitest、vue-tsc、ESLint 命令均被依赖阻塞；由协调者统一安排依赖后重跑。
