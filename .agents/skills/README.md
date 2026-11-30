# wot-ui Skills

本目录存放 wot-ui 项目使用的 Skills。通用 uni-app x 迁移与业务侧 Wot UI X 换库 Skill 也可复用于外部项目，不依赖本仓库目录结构。

这些 Skills 的目标不是替代通用编码能力，而是把组件开发、文档维护、Demo 组织、测试补齐、样式变量和主题生成等高频任务沉淀为稳定工作流，降低重复指令成本，并减少不同任务之间的职责混淆。

## 设计目标

- 单一职责：每个 Skill 只负责一类工作流。
- 可组合：多个 Skill 可以围绕同一组件任务组合使用。
- 可维护：共享规则尽量上收，避免在多个 Skill 中重复维护。
- 可发现：通过清晰 description 让 Agent 能正确命中对应 Skill。

## Skill 总览

| Skill | 主要职责 | 不负责 |
|------|------|------|
| `wot-ui-component-baseline` | 提供组件相关任务的公共基线：目录结构、命名、事实来源、最小修改、验证收口 | 不直接替代具体工作流 |
| `create-component` | 创建新组件骨架、基础文件和必要注册点 | Demo、测试、文档迁移 |
| `create-demo-page` | 创建或重构 `src/subPages/<component>/Index.vue` 演示页 | 文档表结构迁移、纯 API 审计 |
| `migrate-uni-app-to-x` | 通用 uni-app 应用/页面/组件的工程评估、运行时适配、行为对照与分平台验证 | 特定组件库内部流程、固定项目目录与多端门槛、仅改文档格式 |
| `migrate-wot-ui-to-x` | 使用 Wot UI 的业务项目升级到 Wot UI X，适配公开 API、导入、主题样式、国际化和页面弹层 | 组件库内部源码迁移、主题生成、制品构建与发布 |
| `check-doc-component-consistency` | 核对组件文档与源码 API 是否一致，并做最小修正 | 文档结构迁移、Demo 重排、新规范升级 |
| `migrate-component-doc` | 将组件 Markdown 文档迁移到新规范，包括表结构、Demo 章节顺序、版本标记 | 仅做一致性核查 |
| `vue-comment` | 统一组件源码中的命名与注释规范 | 组件骨架创建、Demo、文档迁移 |
| `create-test` | 为组件补充或创建单元测试 | 组件源码骨架、文档迁移 |
| `generate-scss-variables` | 生成或审计组件级 SCSS 变量定义 | 旧设计系统迁移、主题生成 |
| `generate-theme` | 生成单文件主题 SCSS，并在 App.vue 中挂载 | 组件级变量命名审计 |
| `optimize-page-styles` | 按顺序巡检并修复 `src/pages`、`src/subPages` 页面样式，统一语义变量与 BEM 命名 | 组件源码样式、业务逻辑改写、文档迁移 |

## 推荐使用方式

### 1. 新建组件

优先组合：

- `wot-ui-component-baseline`
- `create-component`
- 按需追加 `vue-comment`
- 按需追加 `create-demo-page`
- 按需追加 `create-test`

### 2. 只检查文档是否写对

优先组合：

- `wot-ui-component-baseline`
- `check-doc-component-consistency`

适用场景：

- props、events、slots、methods 是否与源码一致
- 默认值、命名、可选值是否准确
- 仅做最小修正，不改文档结构

### 3. 迁移旧文档到新规范

优先组合：

- `wot-ui-component-baseline`
- `migrate-component-doc`

适用场景：

- 调整 Demo 章节顺序
- 合并 Attributes 或 Options 表列
- 迁移最低版本标记
- 对齐新文档结构

### 4. 重构组件 Demo

优先组合：

- `wot-ui-component-baseline`
- `create-demo-page`

适用场景：

- 统一 demo-group 与 demo-group-item 结构
- 调整展示顺序
- 把重复示例改为数据驱动

### 5. 调整源码注释或命名

优先组合：

- `wot-ui-component-baseline`
- `vue-comment`

适用场景：

- Props 注释不规范
- 类型说明缺失
- 函数和变量命名不统一

### 6. 巡检和规范化页面样式

优先组合：

- `optimize-page-styles`

适用场景：

- 按顺序检查并修复 `src/pages` 与 `src/subPages` 页面样式
- 将硬编码颜色、字号、间距、圆角替换为语义变量
- 统一页面级 class 命名为 BEM
- 清理手写暗色模式覆盖并收口为语义变量方案
- 批量整理页面中的 `custom-style`、局部演示区块样式和模板 class 对应关系

### 7. uni-app x 工程迁移与业务换库

- 通用工程、页面或自有组件迁移使用 `migrate-uni-app-to-x`。
- 使用 Wot UI 的业务项目升级组件库使用 `migrate-wot-ui-to-x`。
- 同时涉及框架迁移和 Wot 换库时按需组合；已就绪的 X 工程无需重做框架迁移。
- Wot 专项只修改授权的业务代码、依赖和配置。缺失上游能力单列，不进入库内部实现。
- 本仓库的组件库内部约定独立保留在 [库内部迁移维护](../../uni-app-x/MIGRATION-MAINTENANCE.md)，不作为业务项目换库流程。

调用示例：

```text
使用 $migrate-uni-app-to-x 评估这个应用增加 Android uni-app x 支持的可行性，保留现有微信版本，本轮只分析。

使用 $migrate-wot-ui-to-x 将订单页使用的 Wot UI 升级到指定版本 Wot UI X，保留表单、主题和弹层交互，先盘点实际用法再实施。
```

两个目录均包含可独立分发的 `SKILL.md`、`agents/openai.yaml` 与按需参考；第一份不依赖 Wot 专项，第二份仅在框架迁移也属于任务范围且通用 Skill 可用时组合。

## 当前职责边界

为避免 Skill 相互覆盖，当前按以下规则区分：

- 只核对文档准确性，不做结构迁移：使用 `check-doc-component-consistency`
- 明确要求迁移文档结构或整理 Demo 章节：使用 `migrate-component-doc`
- 只改 Demo 页：使用 `create-demo-page`
- 只改源码注释和命名：使用 `vue-comment`
- 只建组件骨架：使用 `create-component`
- 只改页面文件样式与模板 class，同步做 BEM 和语义变量收口：使用 `optimize-page-styles`
- 通用 uni-app → uni-app x 工程与运行时迁移：使用 `migrate-uni-app-to-x`
- 使用 Wot UI 的业务应用换库：使用 `migrate-wot-ui-to-x`，不扩展为组件库内部研发

## 维护约定

维护本目录中的 Skill 时，建议遵循以下规则：

1. wot-ui 组件开发的共享规则优先上收至 `wot-ui-component-baseline`；通用迁移不引入本仓库专属目录，业务换库不引入库内部开发规则。
2. 每个 Skill 的 description 必须写清楚触发场景和排除场景，避免命中冲突。
3. 当两个 Skill 出现职责交叉时，优先收紧 description，而不是继续堆叠正文说明。
4. 示例触发语句要与 description 一致，不能把别的 Skill 的场景写回来。
5. 新增 Skill 前，先确认是否只是现有 Skill 的子场景；若是，优先补充现有 Skill 或公共基线。

## 建议阅读顺序

如果是首次维护本目录，建议按以下顺序阅读：

1. `wot-ui-component-baseline`
2. `create-component`
3. `create-demo-page`
4. `optimize-page-styles`
5. `check-doc-component-consistency`
6. `migrate-component-doc`
7. 其余辅助 Skill
