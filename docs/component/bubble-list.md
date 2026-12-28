# BubbleList 消息列表

用于聊天记录的动态高度滚动容器。Classic 和 uni-app x 使用相同的 API；消息由业务持有，默认插槽决定如何渲染，不依赖 `wd-bubble`。

## 用法

分支评审期间请从对应组件源码路径显式导入 `WdBubbleList`，暂未接入包级导出、文档菜单或演示路由。

```vue
<wd-bubble-list :items="messages" :session-id="conversationId" :streaming="streaming" :height="360" @reach-top="loadOlder">
  <template #default="{ item, refreshLayout }">
    <text>{{ item.content }}</text>
    <image v-if="item.imageUrl" :src="String(item.imageUrl)" mode="widthFix" @load="refreshLayout" />
  </template>
  <template #empty><text>暂无消息</text></template>
</wd-bubble-list>
```

- `items` 按从旧到新排列。历史分页用 `items = [...older, ...items]`，新消息追加到末尾；业务自行节流、去重和取消分页请求。
- 首次渲染跟随底部。用户离开底部后暂停跟随；前插历史或上方消息改变高度时，列表按稳定键恢复阅读位置。仅统计追加到原尾消息之后的新 ID；历史前插、重排既有 ID、同一条消息的流式片段不计为未读。
- 流式内容继续通过 `items` 或插槽响应式更新，`streaming` 只将布局测量合并到约 32ms 的窗口，不缓冲或修改业务数据。停止流、切会话、清空和卸载会作废旧布局回调；业务仍须拒绝迟到的网络片段。
- 调整键盘或安全区时传入已扣除遮挡后的可用 `height`。若宿主没有尺寸观察能力，图片加载、折叠卡片展开等独立于列表渲染的变高请调用 `refreshLayout()`。

## API

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| items | 受控消息数组，从旧到新排列 | `readonly BubbleListItem[]` | `[]` |
| key-option | 业务键字段名或 `(item, index) => key`。动态列表必须使用唯一稳定的字符串或有限数值；索引回退只用于静态列表 | `string \| Function` | `'id'` |
| session-id | 会话标识；改变时清除未读并恢复跟随 | `string \| number` | `''` |
| height | 滚动容器可用高度，数值按 px；百分比高度需要明确的父容器高度 | `string \| number` | `'100%'` |
| streaming | 合并流式更新期间的布局测量 | `boolean` | `false` |
| bottom-threshold | 滚动到底部的距离容差，单位 px | `number` | `16` |
| back-to-bottom-text | 默认回底按钮文案 | `string` | `'回到底部'` |
| custom-class / custom-style | 根节点的自定义类名 / 样式 | `string` | `''` |

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| follow-change | 跟随状态或未读数变化 | `{ following: boolean, unreadCount: number }` |
| reach-top | 滚动容器触发顶部阈值，可用于请求历史 | 无 |

| 插槽 | 说明 | 参数 |
| --- | --- | --- |
| default | 渲染单条消息 | `{ item, index, refreshLayout }` |
| empty | 消息为空时的内容 | 无 |
| back-to-bottom | 暂停跟随时替换默认回底按钮 | `{ unreadCount, scrollToBottom }` |

通过组件实例调用 `scrollToBottom()` 恢复跟随并清除未读，调用 `refreshLayout()` 请求下一批布局测量。

## 验证边界

当前双端均用 `scroll-view` 渲染所有消息，适合有限会话窗口，无固定行高或回收承诺。后续需用目标 SDK 与真端核对触摸惯性、同帧前插和异步变高、键盘、滚动事件来源、长列表测量成本，以及 X `list-view` 的可变高回收、稳定键与锚点行为。Node/Vitest 模拟几何及 Vue 挂载不等于目标 SDK 编译或真机验证。

集成待办：双端 `global.d.ts` 和包级 `index.ts`、组件 catalog、双语文档导航、Classic/X/demo 路由及支持矩阵、E2E 清单、回底文案 locale；默认按钮暂复用现有 Button 主题，不新增全局主题角色。
