---
demoUrl: /x/demo/index.html#/pages/empty/index
---

# Empty 缺省提示

Empty 用于列表、搜索、网络异常和操作结果等场景的缺省占位展示。

## 内容形态

通过 `icon` 设置缺省图标或图片，通过 `tip` 设置提示文案。

```html
<wd-empty icon="no-result" tip="当前搜索无结果" />
<wd-empty icon="no-wifi" tip="当前网络不可用，请检查网络设置" />
<wd-empty icon="no-content" tip="暂无内容" />
<wd-empty icon="no-collection" tip="暂无收藏" />
<wd-empty icon="no-comment" tip="暂无评论" />
<wd-empty icon="failpayment" tip="支付失败，请重新订购" />
<wd-empty icon="no-message" tip="已订阅全部消息" />
```

## 组件样式

### 自定义大小

`icon-size` 支持数字和带单位的字符串，数字按 `px` 处理。

```html
<wd-empty icon="no-result" tip="当前搜索无结果" :icon-size="140" />
```

数字 `0` 会回退组件默认尺寸，字符串 `'0'` 表示 `0px`。

## 特殊样式

### 自定义图片

`icon` 中包含 `/` 时按图片路径渲染。

```html
<wd-empty icon="/static/demo/curtain/black-mao-1.png" tip="查看我的头像" />
```

### 自定义图片插槽

```html
<wd-empty tip="使用插槽展示图标">
  <template #image>
    <wd-icon name="sun-fill" size="100px" />
  </template>
</wd-empty>
```

### 底部插槽

```html
<wd-empty icon="no-content" tip="当前没有内容">
  <template #bottom>
    <wd-button type="info" text="重新加载" />
  </template>
</wd-empty>
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| icon | 缺省图标名称或图片路径 | `string` | `empty` |
| icon-size | 图标或图片尺寸，数字按 `px` 处理 | `string \| number` | `98px` |
| tip | 提示文案，为空时不渲染文本节点 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Slots

| name | 说明 | 参数 |
| --- | --- | --- |
| image | 自定义图标或图片区域 | - |
| bottom | 在提示文案底部追加内容 | - |

组件不对外提供事件和实例方法。

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |
