---
"@wot-ui/ui": minor
"@wot-ui/x": minor
---

feat(both): [tree-select] 新增双栏树形选择器组件 `wd-tree-select`（支持 `uni-app` 与 `uni-app x`）

- **统一两栏分类选择布局与纯选择引擎**：左栏主分类导航 + 右栏子选项列表，独立双栏滚动并可嵌入页面或弹层（如 `wd-popup`）；提供无副作用纯选择引擎，支持自定义 `node-key`/`label-key`/`children-key`/`disabled-key`，严格区分 `0`、`''` 与 `'0'`，处理重复 key、外部受控更新、空数据与动态数据替换。
- **双版本一致业务 API**：`uni-app` 与 `uni-app x`（Vapor 扁平 BEM + 现有全局语义主题 token，无嵌套 `var()`）均支持受控单选与跨分类多选、`max` 上限与 `limit` 事件、受控/非受控 `v-model:active-category`、整组件/分类/选项级禁用、空态、`#option`/`#category`/`#empty` 作用域插槽、`show-selected-count` 徽标与完整 16 语言国际化。
