---
demoUrl: /x/demo/index.html#/pages/loadmore/index
---

# Loadmore 加载更多

用于在列表底部展示加载中、加载完成和加载失败。由页面根据请求结果管理加载状态。

## 基本用法

在列表底部放置 `wd-loadmore`，通过 `state` 选择当前提示。省略 `state` 或传入非法值时不渲染状态内容。

```vue
<wd-loadmore state="loading" />
<wd-loadmore state="finished" />
<wd-loadmore state="error" />
```

## 自定义文案

可以使用 `loading-text`、`finished-text` 和 `error-text` 设置状态文案。用同名状态插槽可以替换整个提示区域。

```vue
<wd-loadmore state="loading" loading-text="正在加载消息" />
<wd-loadmore state="finished" finished-text="已显示全部消息" />
<wd-loadmore state="error" error-text="暂时无法获取消息" />
```

## 点击继续加载

当 `state` 为 `error` 时，点击组件区域会触发 `reload`。处理重试时由页面将状态切为 `loading`，再根据请求结果更新。自定义错误插槽内的内容也可以沿用组件区域的点击行为。

```vue
<wd-loadmore :state="state" @reload="retry" />
```

## 应用实现

对页面滚动，在 `onReachBottom` 中发起分页请求。使用纵向 `scroll-view` 时可监听 `scrolltolower`。完整示例使用 `scrolltolower`，模拟最后一页首次请求失败，点击重试后显示加载完成。请求开始时立即写入加载态，避免重复触底或点击发起并发请求。

```vue
<scroll-view direction="vertical" class="message-list" @scrolltolower="loadNextPage">
  <view v-for="index in itemCount" :key="index">
    <text>列表项目 {{ index }}</text>
  </view>
  <wd-loadmore :state="state" @reload="retry" />
</scroll-view>
```

为滚动容器设置高度或让它填满父布局的可用空间。请求有后续页时，可清空 `state` 等待下次触底。全部加载完成后，将 `state` 设置为 `finished`。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| state | 加载状态，可选值为 `loading`、`finished`、`error`。省略或传入非法值时隐藏状态内容 | `LoadMoreState` | `undefined` |
| loading-text | 加载中提示文案 | `string` | 当前 locale 文案（zh-CN 为“正在努力加载中...”） |
| finished-text | 加载完成提示文案 | `string` | 当前 locale 文案（zh-CN 为“已加载完毕”） |
| error-text | 加载失败提示文案。错误态同时显示独立的“点击重试”提示 | `string` | 当前 locale 文案（zh-CN 为“加载失败”） |
| loading-props | 内置 `wd-loading` 的属性配置 | `Partial<LoadingProps>` | `undefined` |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点内联样式 | `string` | `''` |

三个文案属性传入空字符串时使用当前 locale 的内置文案。

#### LoadingProps

支持 `type`、`color`、`size`、`direction`、`text`、`customClass`、`customStyle` 和 `customSpinnerClass`。省略 `size` 时使用 Loadmore 的指示器尺寸。字段定义见 [Loading Attributes](/x/component/loading#attributes)。

## Slots

| 名称 | 说明 |
| --- | --- |
| loading | 替换加载中内容 |
| finished | 替换加载完成内容 |
| error | 替换加载失败内容 |

## Events

| 事件名 | 说明 | 参数 |
| --- | --- | --- |
| reload | `state` 为 `error` 时点击组件区域触发 | 无 |

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |
