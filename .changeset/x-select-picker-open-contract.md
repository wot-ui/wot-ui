---
'@wot-ui/x': minor
---

feat(uni-app-x): [select-picker] 统一 `open` 事件契约与受控显隐重入收敛

- **行为变化（迁移提示）**：与经典版及同族选择器对齐，通过外部 `visible` / `v-model:visible`（`false` → `true`）、初始 `visible="true"` 挂载完成以及 `ref.open()` 实际打开弹层时均会恰好触发一次 `open` 事件（原版本仅 `ref.open()` 触发）。外部将 `visible` 置为 `false` 保持静默关闭，不派发 `cancel` 或 `close`；已关闭实例重复 `close()` 保持幂等。
- **修复**：收敛受控 `v-model:visible` 在 `@open` / `@confirm` / `@cancel` / `@close` 回调中同 tick 反向改写 `visible` 导致的父子显隐失步，保留既有事件顺序与单向 `:visible` / 不受控 `ref` 用法。
