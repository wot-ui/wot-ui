# Sender 消息输入

用于编辑多行草稿，在发送与停止生成之间切换。**Wave 1 草案**：API 尚未冻结。组件源码和独立示例已提供，尚未注册到包入口、全局类型、组件目录或演示路由。以下示例假设已像 `uni-app/src/subPages/sender/Index.vue` 一样局部导入 `WdSender`。

## 受控输入

每次有效的文本域输入通知依次触发一次 `update:modelValue` 和一次 `input`，均保留原文。初始化和父级赋值不触发这两个事件。空串或纯空白不能提交；有效内容的首尾空格和换行不会被裁掉。发送后是否清空、何时进入或退出生成状态均由父级决定。

H5 文本域可能合并快速输入。若在最新编辑通知到达前按 Enter 或点击发送，Sender 会等父级在本轮更新中回填相同原文，不直接发送旧草稿或未确认的输入。继续编辑、父级拒绝或替换草稿、进入生成或禁用状态都会取消这次发送。同一轮更新内多次触发最多发送一次。

H5 上，父级确认清空或替换草稿后，可以立即从新值继续输入，无需等待生成结束。输入法合成中的临时文本不会触发 `update:modelValue` 或 `input`。

```vue
<template>
  <wd-sender v-model="draft" :loading="loading" placeholder="今天想聊什么？" @submit="submit" @stop="loading = false" />
  <text>{{ lastMessage }}</text>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const draft = ref('')
const lastMessage = ref('')
const loading = ref(false)

function submit({ value }: { value: string }) {
  lastMessage.value = value
  draft.value = ''
  loading.value = true
}
</script>
```

`loading` 时主按钮只触发 `stop`，即使草稿为空也可停止。此时仍可编辑下一条草稿、点击附件或语音。禁用或只读时禁止编辑、发送、停止、附件和语音操作。

Sender 自身 `disabled` 为 `true` 时始终禁用；否则优先使用显式设置的 `FormItem.disabled`（包括 `false`），未设置时继承 `Form.disabled`。附件插槽的 `disabled` 反映最终禁用状态。

## 附件和语音

```vue
<wd-sender v-model="draft" :show-voice="false" :max-height="88" :safe-area-bottom="16" @attachment="onAttachment">
  <template #attachment>
    <wd-icon name="folder-add" :size="22" />
  </template>
</wd-sender>
```

`attachment` 插槽只替换按钮内容，接收 `{ disabled, readonly, loading }`。请勿嵌套交互控件。`attachment` 事件中的 `capabilities` 含 `album`、`camera`、`file`、`fileDegraded`。Classic 仅 H5 和微信小程序有默认文件路由，App 和支付宝小程序按降级处理。`basis: 'conservative-route-default'`、`permission: 'runtime-managed'`、`runtimeVerified: false` 表示保守路由默认值，不代表已探测 API 或已授权。业务须处理取消、拒绝和能力缺失。

组件不选择文件、不上传、不录音、不联网，也不调用模型或维护消息、流、会话与持久化。异步业务应使用公共契约的 `createAiGenerationGuard()`：每次生成取 `next()`，回写前检查 `isCurrent(token)`；停止、切换会话、清空数据和卸载时调用 `invalidate()`。该工具尚未从包入口导出。

## 键盘和安全区

输入区使用紧凑的 `wd-textarea`，聚焦时外框扩高，内容随行数增长，达到 `max-height` 后在内部滚动。H5 使用 Enter 发送、Shift + Enter 换行，不把输入法选词或长按重复键当作发送，也不重复处理 `confirm`。非 H5 使用与当前受控值一致的 `confirm`，过滤带输入法标记的事件。

组件关闭原生 `adjust-position`，只给聚焦实例计算避让。非 H5 以本次 `focus` 携带的键盘高度为初值，后续 `keyboardheightchange` 替换旧值。H5 有 `visualViewport` 时还按实际视口重叠更新；快速回焦又失焦时，只转发最后一次 `blur`，旧通知不会提前重置键盘高度。按 `computeAiKeyboardBottomInset` 契约，键盘显示时只保留键盘高度，收起或失焦时恢复 `safe-area-bottom`。**不要在外层再加一份键盘高度或底部安全区**；若页面已处理安全区，保持默认值 `0`。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| v-model / model-value | 受控草稿 | string | `''` |
| placeholder | 占位文案，建议说明输入用途 | string | `''` |
| disabled | 禁用输入和全部操作 | boolean | `false` |
| read-only / readonly | 只读，两种写法任一为真即生效 | boolean | `false` |
| loading | 生成中，主按钮切换为停止 | boolean | `false` |
| max-height | 输入区最大高度，数字按 px，字符串支持平台可用的长度；无效数字回退至 120px | number / string | `120` |
| safe-area-bottom | 页面传入的底部安全区高度，单位 px | number | `0` |
| show-attachment | 显示附件入口及插槽 | boolean | `true` |
| show-voice | 显示语音入口 | boolean | `true` |
| custom-class | 根节点扩展类 | string | `''` |
| custom-style | 根节点样式，避免覆盖避让用的 padding-bottom | string | `''` |

## Events

| 事件名 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 请求更新草稿 | `string` |
| input | 输入原文 | `string` |
| submit | 请求发送当前草稿 | `{ value: string }` |
| stop | 请求停止，携带当前草稿而非上次提交内容 | `{ value: string }` |
| attachment | 请求选择附件 | `{ capabilities: AiAttachmentCapabilities }` |
| voice | 请求语音输入 | `{ intent: 'voice' }` |
| focus / blur / keyboardheightchange | 原样转发对应的文本域事件详情 | `detail` |

## 集成状态

Classic 使用基于 Wot 令牌的局部 `--wot-sender-*` 变量。全局主题登记、中文操作标签的多语言接入和示例注册由集成阶段处理。逻辑检查不等于 H5 实测；视口、输入法、滚动、读屏与各平台键盘表现仍待验证。
