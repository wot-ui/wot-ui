---
"@wot-ui/x": patch
---

修复 `useGlobalConfig`、`provideAppGlobalConfig` 与 `providePageScrollLock` 在跨模块副本加载时因 `Symbol` 注入键不相等导致上下文无法命中的问题。
