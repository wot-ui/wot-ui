---
demoUrl: /x/demo/index.html#/pages/overlay/index
---

# Overlay 遮罩层

Overlay 用于展示蒙层或承载自定义浮层内容，支持点击事件、进入离场动画和页面滚动锁。

## 基础用法

### 基础组件

通过 `show` 控制遮罩显隐，点击根节点会派发 `click`。

```html
<wd-overlay :show="show" @click="show = false" />
```

```ts
const show = ref(false)
```

## 特殊样式

### 嵌入内容

默认插槽可承载自定义浮层。对内容区域使用 `@click.stop` 可避免点击内容时触发根节点关闭。

```html
<wd-overlay :show="show" :z-index="20" @click="show = false">
  <view class="overlay-panel" @click.stop>
    <text>自定义遮罩内容</text>
    <wd-button type="primary" text="关闭" @click="show = false" />
  </view>
</wd-overlay>
```

### 锁定页面滚动

`lock-scroll` 默认开启。页面需要调用 `providePageScrollLock()`，并把 `locked` 同步到实际滚动容器。

```html
<scroll-view :direction="locked ? 'none' : 'vertical'" class="page-scroll">
  <!-- 页面内容 -->
</scroll-view>
```

```ts
import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { providePageScrollLock } from '@/uni_modules/wot-ui-x'

const { locked, setActive, dispose } = providePageScrollLock()

onHide(() => setActive(false))
onShow(() => setActive(true))
onUnload(dispose)
```

## Attributes

| 参数         | 说明                                                                                                  | 类型              | 默认值  |
| ------------ | ----------------------------------------------------------------------------------------------------- | ----------------- | ------- |
| show         | 是否显示遮罩                                                                                          | `boolean`         | `false` |
| duration     | 动画时长，单位为 `ms`；支持统一配置或分别设置进入、离场时长；`false` 和 `true` 分别按 0 和 300ms 处理 | `OverlayDuration` | `300`   |
| lock-scroll  | 是否通过页面滚动锁控制背景滚动                                                                        | `boolean`         | `true`  |
| z-index      | 同一父节点直接相邻遮罩之间的层级                                                                      | `number`          | `10`    |
| custom-class | 根节点外部样式类                                                                                      | `string`          | `''`    |
| custom-style | 根节点自定义样式                                                                                      | `string`          | `''`    |

### OverlayDuration

`OverlayDuration` 可为 `number`、`boolean`，也可为 `{ enter: number; leave: number }`。

## Events

| 事件名称     | 说明                 | 参数 |
| ------------ | -------------------- | ---- |
| click        | 点击遮罩根节点时触发 | -    |
| before-enter | 进入动画开始前触发   | -    |
| enter        | 进入动画开始时触发   | -    |
| after-enter  | 进入动画结束后触发   | -    |
| before-leave | 离开动画开始前触发   | -    |
| leave        | 离开动画开始时触发   | -    |
| after-leave  | 离开动画结束后触发   | -    |

## Slots

| 名称    | 说明               |
| ------- | ------------------ |
| default | 遮罩中的自定义内容 |

## Methods

`wd-overlay` 不暴露实例方法。
