# BubbleList 状态机原型

本目录只包含 AI-04 的纯逻辑原型和合成测试，不是已接入的 `wd-bubble-list` 组件，也没有冻结公开 API。

## 范围

- 每条消息必须有唯一稳定 `id`、`type` 和当前实测 `height`；重复 ID、空/空白字符串 ID、非有限数值 ID 和缺少 ID 的匿名前插都会抛错。`1` 与 `'1'` 是不同 ID。generation 达到 `Number.MAX_SAFE_INTEGER` 时不抛错保留旧流：带取消效果返回 `generationExhausted: true` 的失效状态，拒绝该次数据替换和后续全部事件；宿主必须采用返回状态并重建实例，旧、新流 token 均不再被接受。
- `following` 模式下 append、流式批处理、消息高度变化和有效视口变化生成回底命令。`paused` 模式保留阅读位置、累计新消息数，并在 prepend 或锚点上方高度变化时按稳定 ID 和像素偏移恢复锚点。
- 用户滚动事件必须明确标为 user；程序滚动回执必须携带当前 token 和 generation。用户输入、数据替换、会话切换和新滚动请求会取消旧命令；停止流或切换 generation 后拒收迟到 chunk。
- `scroll-view-mvp` 契约要求适配层提供动态高度、稳定 key、item type、滚动来源和带 token 的程序滚动回执。它表示可视窗口策略，不含固定行高假设。
- `x-list-view` 契约表示目标适配层可使用原生回收、稳定 key 和 item type。这个纯逻辑原型不证明 Vapor、UTS 或任何原生端支持这些能力。
- viewport 高度是容器测量值；键盘 inset 与底部安全区从有效高度扣除。适配层需避免把重叠区域重复计入 inset。

状态机只生成 scroll/cancel effects，不操作原生容器、计时器、图片/Markdown 测量或键盘 API。调用方负责按 token 执行/取消滚动，并在布局完成后反馈最新高度和滚动来源。

## 复杂度与边界

- 纯数组实现的 ID 查找、锚点恢复和总高度计算为 O(n)，重排与 prepend 也为 O(n)。这适合验证状态语义，不适用于未经测量的大型聊天记录。
- 真正的大列表需要由容器适配层维护前缀高度索引或等价结构，并验证可变高度更新、稳定 ID、item type 回收和锚点恢复成本；不能把固定行高虚拟列表直接当作动态高度实现。
- scroll-view MVP 需要测量窗口、缓冲范围、超大消息和图片/工具卡迟到尺寸。X native list-view 需要单独核对目标 SDK 的原生回收、类型槽位、稳定 key 与动态高度约束。

## 验证

在依赖已安装的仓库根目录运行：

```sh
WOT_X_TEST_PLATFORM=h5 pnpm --dir uni-app-x exec vitest run --config vitest.config.ts tests/bubble-list-state-machine.test.ts
```

该测试使用纯逻辑输入，不挂载 Vue 或容器。通过也只代表状态机契约，不代表 H5、微信小程序、App、uni-app x Vapor 或真机行为通过。真端验收应分别覆盖用户上滑/回底、连续流式 chunk、Markdown/图片/工具卡高度变化、历史分页 prepend 锚点、清空和会话切换时的旧回调、键盘弹出/收起与安全区，以及大列表回收性能。
