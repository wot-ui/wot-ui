# Sender 消息输入

面向 uni-app x Vapor 的多行消息输入框。**Wave 1 草案**，公开 API 仍可能调整。源码和独立示例已提供，包入口、全局类型、目录和 Demo 路由均未注册。可参照 `uni-app-x/pages/sender/index.uvue` 局部导入 `WdSender`。

## 受控输入

每次编辑依次触发一次 `update:modelValue` 和一次 `input`，传递原文。初始化和父级赋值不会触发这两个事件。空串或纯空白不可发送；有效内容的空格、换行原样保留。同一轮更新内，键盘和按钮多次触发最多发送一次。由父级决定是否清空草稿以及何时开始、结束生成。

```vue
<template>
  <wd-sender v-model="draft" :loading="loading" placeholder="今天想聊什么？" @submit="submit" @stop="loading = false" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import WdSender from '../../uni_modules/wot-ui-x/components/wd-sender/wd-sender.vue'

const draft = ref('')
const loading = ref(false)

function submit({ value }: { value: string }) {
  if (!value.trim()) return
  draft.value = ''
  loading.value = true
}
</script>
```

生成时主按钮只触发 `stop`，空草稿也可停止。此时仍可编辑下一条草稿、使用附件和语音入口。禁用或只读时禁止编辑、发送、停止、附件和语音操作。

Sender 自身 `disabled` 为 `true` 时始终禁用；否则优先使用显式设置的 `FormItem.disabled`（包括 `false`），未设置时继承 `Form.disabled`。附件插槽的 `disabled` 反映最终禁用状态。

## 附件和语音

```vue
<wd-sender v-model="draft" :show-voice="false" :max-height="88" :safe-area-bottom="16" @attachment="onAttachment">
  <template #attachment>
    <wd-icon name="folder-add" :size="22" />
  </template>
</wd-sender>
```

`attachment` 插槽只替换视觉内容，接收 `{ disabled, readonly, loading }`。实际点击由同层的原生叶子按钮处理，请勿在插槽中嵌套交互控件。

`attachment` 事件的 `capabilities` 包含 `album`、`camera`、`file` 和 `fileDegraded`。X 的 Web、微信小程序和 App 有默认文件路由，支付宝小程序按降级处理。`basis: 'conservative-route-default'`、`permission: 'runtime-managed'`、`runtimeVerified: false` 表示保守路由默认值，不代表已探测能力或已授权。业务负责处理取消、拒绝和 API 缺失。

Sender 不选择文件、不上传、不录音、不联网，也不调用模型或维护消息、流、会话与持久化。异步业务应使用公共契约的 `createAiGenerationGuard()`：每次生成取 `next()`，回写前检查 `isCurrent(token)`；停止、切换会话、清空数据和卸载时调用 `invalidate()`。该工具尚未从包入口导出。

## 键盘和安全区

紧凑的 `wd-textarea` 聚焦时外框扩高，内容随行数增长，达到 `max-height` 后在纵向 `scroll-view` 内滚动。Web 使用 Enter 发送、Shift + Enter 换行，过滤输入法选词和长按重复键，不再重复处理 `confirm`。其他目标使用与当前受控值一致的 `confirm`，忽略带输入法标记的事件。

组件向文本域传入 `adjust-position=false`，仅聚焦实例计算避让。非 Web 以本次 `focus` 携带的键盘高度为初值，后续 `keyboardheightchange` 替换旧值。Web 存在 `visualViewport` 时还按实际视口重叠更新。遵循 `computeAiKeyboardBottomInset` 契约，键盘显示时只保留键盘高度，收起或失焦时恢复 `safe-area-bottom`。**不要在外层重复预留键盘高度或底部安全区**；页面已处理安全区时保留默认值 `0`。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| v-model / model-value | 受控草稿 | string | `''` |
| placeholder | 输入用途提示 | string | `''` |
| disabled | 禁用输入和全部操作 | boolean | `false` |
| read-only / readonly | 只读，两种写法任一为真即生效 | boolean | `false` |
| loading | 生成中，主按钮切换为停止 | boolean | `false` |
| max-height | 输入区最大高度，建议传 px 数字；字符串取决于平台支持，无效数字回退至 120px | number / string | `120` |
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

原型通过 `WOT_AI_DESIGN_TOKEN_MAP` 和当前 Wot 主题令牌读取具体值。组件角色、Provider 映射、`pnpm build:x-roles`、中文操作标签的多语言接入及示例注册均待集成。纯逻辑或 Vue 适配层测试不等于 Vapor 编译和真端验收；Web 视口、输入法、滚动、读屏和各端键盘行为仍待验证。
