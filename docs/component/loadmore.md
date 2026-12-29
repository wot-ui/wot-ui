# loadmore 加载更多

用于在列表底部展示加载状态。

## 基本用法

在需要进行加载的列表的底部引入该组件即可。当滑动到列表底部时，通过设置 `state` 展示不同的状态文案。

```html
<wd-loadmore custom-class="loadmore" state="more" />

<wd-loadmore custom-class="loadmore" state="more" more-mode="hint" />

<wd-loadmore custom-class="loadmore" state="loading" />

<wd-loadmore custom-class="loadmore" state="finished" />

<wd-loadmore custom-class="loadmore" state="error" />
```

```scss
:deep(.loadmore) {
  background-color: #f4f4f4;
  margin: 20px 0;
}
```

## 待加载更多模式 ^($LOWEST_VERSION$)

显式传入 `state="more"` 表示空闲且还有更多数据，支持两种模式：

- 默认交互模式（`more-mode="action"`）：显示可点击的“加载更多”，点击组件区域（H5 端同时支持聚焦后按 `Enter` 或 `Space` 键盘激活）只触发一次 `load` 事件。
- 静态提示模式（`more-mode="hint"`）：只显示“上拉加载更多”，不响应点击或键盘激活、不触发 `load` 事件；触底、分页请求和防重复由业务页面负责。

```html
<!-- 默认可点击加载模式，点击或键盘激活触发 load -->
<wd-loadmore custom-class="loadmore" state="more" @load="handleLoad" />

<!-- 静态上拉提示模式，仅展示文案，不响应点击 -->
<wd-loadmore custom-class="loadmore" state="more" more-mode="hint" />
```

## 自定义文案

通过设置 `more-text`、`loading-text`、`finished-text`、`error-text` 配合 `state` 展示不同状态时的文案；`more` 状态的两种模式均可通过 `more-text` 自定义文案，组件不会根据文案内容猜测交互行为。

```html
<wd-loadmore custom-class="loadmore" state="more" more-text="点击加载下一页" @load="handleLoad" />

<wd-loadmore custom-class="loadmore" state="more" more-mode="hint" more-text="继续上拉查看更多" />

<wd-loadmore custom-class="loadmore" state="loading" loading-text="自定义加载文案" />

<wd-loadmore custom-class="loadmore" state="finished" finished-text="自定义完成文案" />

<wd-loadmore custom-class="loadmore" state="error" error-text="自定义错误文案" />
```

## 点击继续加载

当 `state` 为 `more`（且 `more-mode` 不为 `hint`）时，点击组件区域触发 `load` 事件；当 `state` 为 `error` 时，点击组件区域仅触发 `reload` 事件。

```html
<wd-loadmore custom-class="loadmore" state="more" @load="loadNextPage" />

<wd-loadmore custom-class="loadmore" state="error" @reload="retryCurrentPage" />
```

## 应用实现

配合`onReachBottom`事件实现滚动到底部加载更多

```html
<view class="container">
  <view v-for="index in num" :key="index" class="list-item">
    <image src="https://img10.360buyimg.com/jmadvertisement/jfs/t1/70325/36/14954/36690/5dcd3e3bEee5006e0/aed1ccf6d5ffc764.png" />
    <view class="right">这是一条测试{{ index + 1 }}</view>
  </view>
  <wd-loadmore :state="state" @reload="loadmore" />
</view>
```

```typescript
import { ref } from 'vue'
import { onLoad, onReachBottom } from '@dcloudio/uni-app'


const state = ref<string>('loading')
const num = ref<number>(0)
const max = ref<number>(60)

onReachBottom(() => {
  if (num.value === 45) {
    state.value = 'error'
  } else if (num.value < max.value) {
    loadmore()
  } else if (num.value === max.value) {
    state.value = 'finished'
  }
})

onLoad(() => {
  loadmore()
})

function loadmore() {
  setTimeout(() => {
    num.value = num.value + 15
    state.value = 'loading'
  }, 200)
}
```

```scss
.list-item {
  position: relative;
  display: flex;
  padding: 10px 15px;
  background: #fff;
  color: #464646;
}

.list-item:after {
  position: absolute;
  display: block;
  content: '';
  height: 1px;
  left: 0;
  width: 100%;
  bottom: 0;
  background: #eee;
  transform: scaleY(0.5);
}
image {
  display: block;
  width: 120px;
  height: 78px;
  margin-right: 15px;
}
.right {
  -webkit-box-flex: 1;
  -ms-flex: 1;
  flex: 1;
}
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| state | 加载状态，可选值为 `loading`、`finished`、`error`、`more` ^($LOWEST_VERSION$) | `LoadMoreState` | - |
| more-mode ^($LOWEST_VERSION$) | `state="more"` 时的展示与交互模式，可选值为 `action`（可点击/键盘触发 `load`）、`hint`（仅静态提示，不触发 `load`） | `LoadMoreMode` | `'action'` |
| more-text ^($LOWEST_VERSION$) | `state="more"` 时的提示文案 | `string` | `action` 模式为国际化文案“加载更多”，`hint` 模式为国际化文案“上拉加载更多” |
| loading-text | 加载状态文案 | `string` | 国际化文案“正在努力加载中...” |
| finished-text | 加载完成文案 | `string` | 国际化文案“已加载完毕” |
| error-text | 加载失败文案；“点击重试”为组件内独立提示文案，不包含在该属性默认值中 | `string` | 国际化文案“加载失败” |
| loading-props | 内部 `wd-loading` 的属性配置，类型参见下方 `LoadingProps` | `Partial<LoadingProps>` | - |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

#### LoadingProps

参见 [LoadingProps](/component/loading.html#attributes)。传入的 `customClass` 会自动追加 `wd-loadmore__loading` 类名。

## Slots

| name | 说明 |
| --- | --- |
| loading | 自定义加载中内容 |
| finished | 自定义加载完成内容 |
| error | 自定义加载失败内容 |
| more ^($LOWEST_VERSION$) | 自定义待加载更多内容 |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| load ^($LOWEST_VERSION$) | `state` 为 `more` 且 `more-mode` 不为 `hint` 时，点击组件（H5 端亦支持键盘激活）触发 | - |
| reload | `state` 为 `error` 时，点击组件触发 | - |

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式 |
