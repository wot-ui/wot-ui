# wot-ui 测试指南

本文档提供了 wot-ui 组件库的测试策略、工作流程和最佳实践指南。

## 目录

- [测试策略](#测试策略)
- [测试工作流](#测试工作流)
- [如何运行测试](#如何运行测试)
- [编写测试](#编写测试)
- [最佳实践](#最佳实践)
- [常见问题](#常见问题)
- [参考资料](#参考资料)

## 测试策略

wot-ui 采用以下测试策略：

### 分层测试

- **单元测试**：测试组件的独立功能和属性
- **集成测试**：测试组件之间的交互和组合使用
- **快照测试**：确保 UI 不会意外变化

### 测试覆盖率目标

- **整体代码覆盖率**：85%+
- **关键组件**（如 ConfigProvider、Button、Input 等）：90%+
- **工具函数**：95%+

### 测试粒度

- 每个组件至少有一个测试文件
- 每个组件的主要功能都应有对应的测试用例
- 边缘情况和错误处理也应有测试用例

### 测试平台

- **Classic（uni-app）**：CI 同时覆盖 `h5` 与 `mp-weixin` 两条条件编译单测腿（`pnpm test:h5 --run`、`pnpm test:mp-weixin --run`）
- **uni-app x**：CI 同时覆盖 `h5` 与 `mp-weixin` 两条条件编译单测腿（`WOT_X_TEST_PLATFORM=h5 pnpm test:x`、`WOT_X_TEST_PLATFORM=mp-weixin pnpm test:x`）
- **说明**：以上四条均为 Vitest + jsdom 条件编译行为契约单测，不代表真机、微信开发者工具、HBuilderV 或原生端渲染/运行结果

## 测试工作流

wot-ui 使用只读权限（`permissions: { contents: read }`、零 secrets）的双端 GitHub Actions 自动化测试流程，核心工作流文件为：

- `.github/workflows/ci-classic.yml`（**CI (Classic)**）
- `.github/workflows/ci-x.yml`（**CI (uni-app x)**）

此外，E2E 与发版专项分别由 `.github/workflows/e2e-h5.yml`、`.github/workflows/table-testing.yml`、`.github/workflows/release-regression.yml` 与 `.github/workflows/coverage-upload.yml`（仅 `v*` 发版 tag 上传 Codecov）承担。

### 触发条件

`CI (Classic)` 与 `CI (uni-app x)` 均通过原生 `paths:` 过滤在以下情况触发（已移除旧版定时全量矩阵）：

1. **推送到主分支**：当代码推送到 `main` 分支，且命中对应端的代码、测试、共享依赖或配置路径时
2. **创建 Pull Request**：当创建针对 `main` 分支的 PR，且命中对应端路径时（支持外部 Fork PR，无需写入凭据）
3. **手动触发**：可在 GitHub Actions 页面通过 `workflow_dispatch` 手动触发对应工作流（不包含组件名输入参数）

### 工作流步骤

- **CI (Classic)**（3 个并行 Job）：
  1. `Classic Lint & Type Check`：只读 ESLint（无 `--fix`）与 `pnpm type-check`
  2. `Classic Unit (h5)`：运行 `pnpm test:h5 --run`
  3. `Classic Unit (mp-weixin)`：运行 `pnpm test:mp-weixin --run`
- **CI (uni-app x)**（3 个并行 Job）：
  1. `X Lint, Types & Theme/Docs Gates`：X 只读 Lint、三套 Type Check（模块 / Demo / 单测）、主题角色校验、生成资产与 Sass 编译一致性校验（`--check-theme-schema`）、角色生成器单测、支持矩阵与文档覆盖检查
  2. `X Unit (h5)`：运行 `WOT_X_TEST_PLATFORM=h5 pnpm test:x`
  3. `X Unit (mp-weixin)`：运行 `WOT_X_TEST_PLATFORM=mp-weixin pnpm test:x`

## 如何运行测试

### H5 浏览器端到端测试

Playwright 与以下 Vitest 单元测试独立运行。首次执行 `pnpm exec playwright install chromium`，然后使用 `pnpm test:e2e:h5` 测试开发服务，或使用 `pnpm test:e2e:h5:preview` 构建并测试 H5 产物。

运行方法、报告和用例约定见 [H5 E2E 指南](../tests/e2e/README.md)。

### 本地运行测试

#### 运行所有测试

```bash
# Classic 平台单元测试（H5 / 微信小程序）
pnpm test:h5 --run
pnpm test:mp-weixin --run

# Classic 覆盖率报告
pnpm coverage:h5

# uni-app x 单元测试（H5 / 微信小程序）
WOT_X_TEST_PLATFORM=h5 pnpm test:x
WOT_X_TEST_PLATFORM=mp-weixin pnpm test:x
```

### GitHub Actions 中运行测试

1. 导航到仓库的 Actions 标签页
2. 从左侧列表中选择 **"CI (Classic)"** 或 **"CI (uni-app x)"** 工作流
3. 点击 "Run workflow" 按钮并选择目标分支
4. 点击确认开始运行（无组件名称输入项）

### 查看测试结果

测试完成后，你可以：

1. 在工作流运行详情页面与 PR Checks 列表中按实际触发的工作流查看对应单测腿与静态门禁的结果及日志（仅当改动同时命中 Classic 与 X 路径过滤时才会同时出现四条单测腿；若仅修改某一端文件，则只显示已触发那一端的结果）；若主分支已更新，需确认新运行使用包含最新主分支改动的合并候选提交，而不是直接重跑旧 SHA 的历史运行
2. 发版 tag（`v*`）触发 `coverage-upload.yml` 后，可在 Codecov 上查看发版覆盖率信息

## 编写测试

### 测试文件结构

测试文件应放在 `tests/components` 目录下，命名为 `{组件名}.test.ts`。

每个测试文件的基本结构如下：

```typescript
import { mount } from '@vue/test-utils'
import { describe, test, expect, vi } from 'vitest'
import WdComponent from '../../uni-app/src/uni_modules/wot-ui/components/wd-component/wd-component.vue'

describe('WdComponent', () => {
  // 测试基本渲染
  test('基本渲染', () => {
    const wrapper = mount(WdComponent)
    expect(wrapper.classes()).toContain('wd-component')
  })

  // 更多测试...
})
```

### 测试用例编写指南

#### 1. 测试组件渲染

```typescript
test('基本渲染', () => {
  const wrapper = mount(WdButton)
  expect(wrapper.classes()).toContain('wd-button')
})
```

#### 2. 测试组件属性

```typescript
test('按钮类型', () => {
  const wrapper = mount(WdButton, {
    props: { type: 'primary' }
  })
  expect(wrapper.classes()).toContain('wd-button--primary')
})
```

#### 3. 测试组件事件

```typescript
test('点击事件', async () => {
  const wrapper = mount(WdButton)
  await wrapper.trigger('click')
  expect(wrapper.emitted('click')).toBeTruthy()
})
```

#### 4. 测试组件插槽

```typescript
test('默认插槽', () => {
  const wrapper = mount(WdButton, {
    slots: { default: '按钮文本' }
  })
  expect(wrapper.text()).toContain('按钮文本')
})
```

#### 5. 测试异步行为

```typescript
test('异步加载', async () => {
  const wrapper = mount(WdComponent, {
    props: { loading: true }
  })

  expect(wrapper.classes()).toContain('is-loading')

  await wrapper.setProps({ loading: false })
  expect(wrapper.classes()).not.toContain('is-loading')
})
```

### 条件编译测试

Classic 和 uni-app x 的单元测试均覆盖 `h5` 与 `mp-weixin` 条件编译分支。Classic 通过 `pnpm test:h5 --run` 和 `pnpm test:mp-weixin --run` 选择目标；uni-app x 使用 `WOT_X_TEST_PLATFORM` 选择目标。平台专属断言应与对应测试配置一致，不应把 jsdom 单测结果视为原生平台实测。

## 最佳实践

### 1. 使用真实组件

- 测试真实组件，而不是模拟组件
- 只在必要时模拟依赖

```typescript
// 推荐
const wrapper = mount(WdButton)

// 不推荐（除非必要）
const MockButton = {
  template: '<button class="wd-button"></button>'
}
const wrapper = mount(MockButton)
```

### 2. 测试边缘情况

- 测试组件在各种边缘情况下的行为
- 包括错误处理、极限值等

```typescript
test('处理无效输入', () => {
  const wrapper = mount(WdInput, {
    props: { maxlength: 5 }
  })

  wrapper.setValue('123456')
  expect(wrapper.vm.value).toBe('12345')
})
```

### 3. 保持测试简单

- 每个测试只测试一个功能点
- 避免复杂的测试逻辑

```typescript
// 推荐
test('按钮禁用状态', () => {
  const wrapper = mount(WdButton, {
    props: { disabled: true }
  })
  expect(wrapper.classes()).toContain('is-disabled')
})

test('按钮禁用时不触发点击事件', async () => {
  const wrapper = mount(WdButton, {
    props: { disabled: true }
  })
  await wrapper.trigger('click')
  expect(wrapper.emitted('click')).toBeFalsy()
})

// 不推荐
test('按钮禁用状态和事件', async () => {
  const wrapper = mount(WdButton, {
    props: { disabled: true }
  })
  expect(wrapper.classes()).toContain('is-disabled')
  await wrapper.trigger('click')
  expect(wrapper.emitted('click')).toBeFalsy()
})
```

### 4. 使用中文测试描述

- 使用中文编写测试用例的标题，保持一致性

```typescript
// 推荐
test('基本渲染', () => {
  // ...
})

// 不推荐
test('renders with default props', () => {
  // ...
})
```

### 5. 定期更新测试

- 随着组件的更新，及时更新测试用例
- 保持测试覆盖率不下降

## 常见问题

### 1. 测试中的异步问题

如果测试中的异步行为不按预期工作，可以尝试：

```typescript
// 使用 await nextTick()
import { nextTick } from 'vue'

test('异步行为', async () => {
  const wrapper = mount(WdComponent)
  wrapper.vm.doSomethingAsync()
  await nextTick()
  // 断言...
})

// 或使用 setTimeout
test('延迟行为', async () => {
  const wrapper = mount(WdComponent)
  wrapper.vm.doSomethingWithDelay()
  await new Promise(resolve => setTimeout(resolve, 100))
  // 断言...
})
```

### 2. 模拟 uni-app API

在测试中模拟 uni-app API：

```typescript
// 在 setup.ts 中
vi.mock('uni-app', () => ({
  uni: {
    showToast: vi.fn(),
    navigateTo: vi.fn(),
    // 其他需要模拟的 API...
  }
}))

// 在测试中
import { uni } from 'uni-app'

test('调用 uni API', async () => {
  const wrapper = mount(WdComponent)
  await wrapper.find('.trigger').trigger('click')
  expect(uni.showToast).toHaveBeenCalled()
})
```

## 参考资料

- [Vue Test Utils 文档](https://test-utils.vuejs.org/)
- [Vitest 文档](https://vitest.dev/)
- [uni-app 条件编译](https://uniapp.dcloud.net.cn/tutorial/platform.html)
- [Jest 文档](https://jestjs.io/docs/getting-started)
- [Codecov 文档](https://docs.codecov.io/docs)
