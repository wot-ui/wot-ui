---
demoUrl: /x/demo/index.html#/pages/floating-panel/index
---

# FloatingPanel 浮动面板

FloatingPanel 从页面底部展示可拖拽内容面板，支持自定义锚点、内容区拖拽、安全区和高度同步。

## 组件类型

### 基础用法

默认插槽承载面板内容。拖动头部或允许交互的内容区可调整高度，松手后吸附到最近锚点。

```html
<wd-floating-panel safe-area-inset-bottom>
  <wd-cell-group border>
    <wd-cell title="A" />
    <wd-cell title="B" />
  </wd-cell-group>
</wd-floating-panel>
```

## 组件变体

### 自定义锚点

`anchors` 是像素高度数组，传入时无需预先排序。组件会过滤负数、非有限值和重复值，再按升序使用；设置单个有效锚点时，面板松手后固定在该高度。

```html
<wd-floating-panel v-model:height="height" :anchors="[100, 300, 500]" @height-change="handleHeightChange">
  <view class="content">自定义锚点内容</view>
</wd-floating-panel>
```

```ts
const height = ref(300)

function handleHeightChange({ height: nextHeight }: { height: number }) {
  console.log(nextHeight)
}
```

## 组件状态

### 仅头部拖拽

`:content-draggable="false"` 后，内容区只负责滚动，只有头部可以调整面板高度。开启时，内容区在未到最大锚点前可拖动面板；到达最大锚点后优先滚动内容，滚动到顶部后继续下拉才会由面板接管。

```html
<wd-floating-panel :content-draggable="false">
  <view class="content">内容区不可拖拽</view>
</wd-floating-panel>
```

### 动态绑定高度

`v-model:height` 与 `height-change` 共同同步高度。初次省略 `height` 或传入 `0` 时，组件会使用第一个有效锚点并回写 `update:height`。组件挂载后，外部绑定高度按 `0..maxHeight` 夹取，因此后续传入 `0` 或负数会直接收起，不会吸附到锚点；只有锚点或窗口高度变化时，当前高度才会重新收敛到 `minHeight..maxHeight`。

```html
<wd-floating-panel v-model:height="height" :anchors="anchors">
  <view class="content">{{ height }}px</view>
</wd-floating-panel>
```

### 多个面板

同一页面需要展示多个浮动面板时，应确保只挂载当前需要操作的一层，避免面板之间发生同层遮挡。

## Attributes

| 参数                   | 说明                                                                       | 类型               | 默认值  |
| ---------------------- | -------------------------------------------------------------------------- | ------------------ | ------- |
| v-model:height         | 当前面板高度，单位为 `px`；初次为 `0` 时使用第一个有效锚点；挂载后的外部值按 `0..maxHeight` 夹取 | `number`           | `0`     |
| anchors                | 自定义锚点数组，单位为 `px`；组件过滤、去重并升序；空数组使用 `[100, round(windowHeight * 0.6)]` | `number[]`         | `[]`    |
| safe-area-inset-bottom | 是否在面板底部补充一次系统安全区                                           | `boolean`          | `false` |
| show-scrollbar         | 是否显示内容区滚动条                                                       | `boolean`          | `true`  |
| duration               | 吸附动画时长，单位为 `ms`；支持数字、普通数字字符串、`300ms`、`0.3s`，`0` 禁用动画，非法值回退 `300` | `number \| string` | `300`   |
| content-draggable      | 是否允许从内容区调整面板高度                                               | `boolean`          | `true`  |
| custom-class           | 面板外部样式类                                                             | `string`           | `''`    |
| custom-style           | 面板自定义样式                                                             | `string`           | `''`    |

## Slots

| 名称    | 说明     |
| ------- | -------- |
| default | 面板内容 |

## Events

| 事件名称      | 说明                         | 参数                 |
| ------------- | ---------------------------- | -------------------- |
| update:height | 面板高度变化时更新绑定值     | `height: number`     |
| height-change | 拖拽结束后，吸附高度与本次起手高度不同时触发 | `{ height: number }` |

## Methods

`wd-floating-panel` 不暴露实例方法。
