# Calendar Portal 间距验收（Issue #145 / PR #197）

本夹具供统一串行验收会话使用。实现会话未启动预览、开发者工具、HBuilder 或模拟器；没有六端通过结论。

## 接入隔离验收工程

- 经典版：`tests/e2e/fixtures/calendar/portal.vue`。在验收工程内把本文件复制到 `uni-app/src/subPages/calendar/portal.vue`，将四个相对导入的 `../../../../uni-app/src/` 前缀替换为 `@/`，只在验收工程的 `pages.json` 中增加 `subPages/calendar/portal` 路由。保留原 App 的主题样式导入。
- X 版：`uni-app-x/tests/automator/fixtures/calendar-portal.uvue`。在验收工程的 `pages.json` 中增加 `tests/automator/fixtures/calendar-portal` 路由。页面已调用 `providePagePortal({ usePageRoot: true })`、绑定目标 ID 并接入页面生命周期；使用当前模块主题，不额外复制经典版主题。
- 两页均为待验收夹具，不修改正式 Demo 或全局场景注册表。现有 X runner 未注册本场景；验收会话按官方编译/工具/UI 路径运行该页面，不把已有 `calendar` suite 的通过当成本夹具通过。
- 每轮先核对交付 JSON 的 SHA-256，记录验收工程中用于编译的源码摘要。依次处理经典六端，再处理 X 六端，一次只运行一个目标。

## 场景和预期

默认值是 `rootPortal=true`、浅色、三个快捷项、固定 2026 年 12 月日期范围。控制按钮的 ID 在双框架一致。

| 场景 | 操作 | 需记录的结果 |
| --- | --- | --- |
| 默认三项 | `#show` | 前两项右间距 16px，最后一项 0px；同一行标签的实际矩形不重叠 |
| 选中 | 点击“近15天”，再点击“近30天” | 对应标签变为 primary/dark；其他标签恢复 default/light；点击前后间距不变 |
| 开启时主题切换 | 点击 `#live-theme`，再切回 | 实际外移根主题随 Provider 更新；标签背景/文字和日历弹层深浅色同步，间距不变 |
| 组件令牌优先级 | `#live-gap` 切到 1 | 同时设置组件/语义/基础层 24/20/12px，前两项取 24px，末项仍为 0px |
| 语义层回退 | `#live-gap` 切到 2 | 前两项取 spacingExtraLoose=20px，末项仍为 0px |
| 基础层回退 | `#live-gap` 切到 3 | 前两项取 n16=12px，末项仍为 0px |
| 显式零值 | `#live-gap` 切到 4 | 三项均为 0px，显式零值不被默认回退替换 |
| 恢复默认 | `#live-gap` 切回 0 | 前两项恢复 16px，末项为 0px，无残留覆盖 |
| 关闭与重开 | `#close`，等待退出动画，再 `#show`，重复三轮 | 不重复挂载；每轮间距、主题仍符合当前设置；取消不回写 modelValue |
| 确认与重开 | 点击“近7天”后点日历确认按钮，再 `#show` | `#state` 的 confirmed 加一，`#selection` 是回调的两个时间戳；重开后间距正确 |
| 单项 | 关闭，`#count` 切为 1，再打开 | 唯一标签的右间距为 0px，选中后、切主题后、重开后仍为 0px |
| Portal 关闭对照 | 关闭，`#portal` 切为 false | 重跑三项/单项、深浅色、间距 0～4 与重开；与 true 的间距/主题结果一致 |

两页的 `#live-theme` 和 `#live-gap` 位于弹层确认区，可在弹层开启时操作。`#close` 是取消关闭，确认使用日历自带确认按钮。日期计算采用本地时区，取证记录实际时区。

## 真实布局和主题证据

微信必须检查真实编译产物的原生外移路径。经典版在 WXML/节点树中确认 `root-portal` 存在且承载弹层；X 确认官方 teleport/页面 Portal 的实际物理落点、测量成功、无 missing-provider/host/mount-failed。X 的实现路径与经典版不同，不以 jsdom 或手写模拟 root-portal 替代。

每组保存：框架、平台、SDK/基础库版本、渲染器、源码摘要、编译日志、启动日志、交互步骤、节点树截图和 UI 截图。取得真实 `.wd-calendar__tag` 的矩形及 computed margin-right；X 测量该类所在的包装 view，经典版测量 wd-tag 的实际根 view。记录最后一项计算值为 0px，前项按表中预期，并通过实际标签矩形验证未重叠。显式零值场景允许相邻边界接触。

深浅色分别记录 Portal 实际物理根上的 `wot-theme-light` / `wot-theme-dark`、主题变量或最终解析值、选中/未选中标签的 background-color 和文字 color。主题开关后重新取值，不能只检查 style 字符串。H5 使用浏览器真实编译页面的 computed style 和 getBoundingClientRect；原生使用目标工具的布局检查/官方测量和截图。

对 H5、微信、支付宝、Android、iOS、鸿蒙逐项分开登记 compile/launch/interaction。缺 SDK、账号、基座、签名或平台能力时记录具体 blocked/unsupported 原因。单元测试仅证明组件契约，不证明布局或六端兼容。

## 目标静态检查

依赖由协调者准备；本任务不安装或升级依赖。命令均从仓库根运行。

```sh
pnpm test:h5 run tests/components/wd-calendar.test.ts
pnpm test:x tests/calendar.test.ts
pnpm type-check
pnpm type-check:x
pnpm exec vue-tsc --noEmit -p uni-app-x/tests/automator/tsconfig.json
pnpm exec eslint uni-app/src/uni_modules/wot-ui/components/wd-calendar/wd-calendar.vue tests/components/wd-calendar.test.ts tests/e2e/fixtures/calendar/portal.vue uni-app-x/tests/automator/fixtures/calendar-portal.uvue
pnpm exec sass --no-source-map uni-app/src/uni_modules/wot-ui/components/wd-calendar/index.scss /tmp/issue-145-calendar.css
git diff --check
```

Sass 输出需有无祖先约束的 `.wd-calendar__tag` 和 `.wd-calendar__tag.is-last-tag`，并保留原 deep 规则供未外移时使用。最后一项内联为零，以避免微信组件样式边界使零值规则也失效。经典回归测试断言传给 Tag 的 props、选中与动态切换；测试名称与结论不得宣称验证微信实际布局。
