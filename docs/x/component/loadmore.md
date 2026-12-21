---
demoUrl: /x/demo/index.html#/pages/loadmore/index
---

# Loadmore 加载更多

用于在列表底部展示待加载更多、加载中、加载完成和加载失败。由页面根据请求结果管理加载状态。

## 基本用法

在列表底部放置 `wd-loadmore`，通过 `state` 选择当前提示。省略 `state` 或传入非法值时不渲染状态内容。

```vue
<wd-loadmore state="more" />
<wd-loadmore state="more" more-mode="hint" />
<wd-loadmore state="loading" />
<wd-loadmore state="finished" />
<wd-loadmore state="error" />
```

## 待加载更多模式 ^($LOWEST_VERSION$)

显式传入 `state="more"` 表示当前空闲且还有更多数据，提供两种用法：

- 默认可点击模式（`more-mode="action"`）：显示可点击的“加载更多”，点击组件区域（Web 端也支持聚焦后按 `Enter` 或 `Space` 键盘激活）只触发一次 `load`。
- 静态提示模式（`more-mode="hint"`）：只显示“上拉加载更多”，不响应点击或键盘激活、不触发 `load`。触底、分页请求和防重复由业务页面负责。

```vue
<wd-loadmore state="more" @load="loadNextPage" />
<wd-loadmore state="more" more-mode="hint" />
```

## 自定义文案

可以使用 `more-text`、`loading-text`、`finished-text` 和 `error-text` 设置状态文案；两种 `more` 模式都能用 `more-text` 修改文案，组件不根据文案内容猜测交互。用同名状态插槽可以替换整个提示区域。

```vue
<wd-loadmore state="more" more-text="点击查看更早消息" @load="loadNextPage" />
<wd-loadmore state="more" more-mode="hint" more-text="继续上拉加载历史消息" />
<wd-loadmore state="loading" loading-text="正在加载消息" />
<wd-loadmore state="finished" finished-text="已显示全部消息" />
<wd-loadmore state="error" error-text="暂时无法获取消息" />
```

## 点击继续加载

当 `state` 为 `more`（且 `more-mode` 不为 `hint`）时，点击组件区域会触发 `load`；当 `state` 为 `error` 时，点击组件区域继续只触发 `reload`。处理加载或重试时由页面将状态切为 `loading`，再根据请求结果更新。自定义插槽内的内容也可以沿用组件区域的点击行为。

```vue
<wd-loadmore :state="state" @load="loadNextPage" @reload="retry" />
```

## 应用实现

对页面滚动，在 `onReachBottom` 中发起分页请求。使用纵向 `scroll-view` 时可监听 `scrolltolower`。完整示例使用 `scrolltolower`，模拟最后一页首次请求失败，点击重试后显示加载完成。请求开始时立即写入加载态，避免重复触底或点击发起并发请求。

```vue
<scroll-view direction="vertical" class="message-list" @scrolltolower="loadNextPage">
  <view v-for="index in itemCount" :key="index">
    <text>列表项目 {{ index }}</text>
  </view>
  <wd-loadmore :state="state" @load="loadNextPage" @reload="retry" />
</scroll-view>
```

为滚动容器设置高度或让它填满父布局的可用空间。请求有后续页时，可将 `state` 设为 `more`（默认 `action` 模式需绑定 `@load="loadNextPage"` 支持点击加载；如果只希望触底加载，可设置 `more-mode="hint"` 展示上拉提示），也可清空 `state` 静默等待下次触底。全部加载完成后，将 `state` 设置为 `finished`。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| state | 加载状态，可选值为 `loading`、`finished`、`error`、`more` ^($LOWEST_VERSION$)。省略或传入非法值时隐藏状态内容 | `LoadMoreState` | `undefined` |
| more-mode ^($LOWEST_VERSION$) | `state="more"` 时的展示与交互模式，可选值为 `action`（可点击/键盘触发 `load`）、`hint`（仅显示提示，不触发 `load`） | `LoadMoreMode` | `'action'` |
| more-text ^($LOWEST_VERSION$) | `state="more"` 时的提示文案 | `string` | 当前 locale 文案（zh-CN 下 `action` 为“加载更多”，`hint` 为“上拉加载更多”） |
| loading-text | 加载中提示文案 | `string` | 当前 locale 文案（zh-CN 为“正在努力加载中...”） |
| finished-text | 加载完成提示文案 | `string` | 当前 locale 文案（zh-CN 为“已加载完毕”） |
| error-text | 加载失败提示文案。错误态同时显示独立的“点击重试”提示 | `string` | 当前 locale 文案（zh-CN 为“加载失败”） |
| loading-props | 内置 `wd-loading` 的属性配置 | `Partial<LoadingProps>` | `undefined` |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点内联样式 | `string` | `''` |

四个文案属性传入空字符串时使用当前 locale 的内置文案。

#### LoadingProps

支持 `type`、`color`、`size`、`direction`、`text`、`customClass`、`customStyle` 和 `customSpinnerClass`。省略 `size` 时使用 Loadmore 的指示器尺寸。字段定义见 [Loading Attributes](/x/component/loading#attributes)。

## Slots

| 名称 | 说明 |
| --- | --- |
| loading | 替换加载中内容 |
| finished | 替换加载完成内容 |
| error | 替换加载失败内容 |
| more ^($LOWEST_VERSION$) | 替换待加载更多内容 |

## Events

| 事件名 | 说明 | 参数 |
| --- | --- | --- |
| load ^($LOWEST_VERSION$) | `state` 为 `more` 且 `more-mode` 不为 `hint` 时点击组件区域（Web 端亦支持键盘激活）触发 | 无 |
| reload | `state` 为 `error` 时点击组件区域触发 | 无 |

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |
