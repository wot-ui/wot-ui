---
demoUrl: /x/demo/index.html#/pages/card/index
---

# Card 卡片

用于承载标题、正文和底部操作等分组内容。

## 组件类型

### 基本使用

通过 `title` 设置标题，默认插槽传入内容，`footer` 插槽用于底部操作区。

```html
<wd-card title="岳阳楼记">
  <text class="card-content">
    至若春和景明，波澜不惊，上下天光，一碧万顷，沙鸥翔集，锦鳞游泳，岸芷汀兰，郁郁青青。
  </text>
  <template #footer>
    <wd-button size="small" variant="plain">阅读全文</wd-button>
  </template>
</wd-card>
```

### 矩形卡片

设置 `type="rectangle"` 使用通栏矩形卡片样式。

```html
<wd-card title="生活记录" type="rectangle">
  <view class="record">
    <image src="/static/demo/card.png" class="record__image" mode="aspectFill" />
    <view class="record__content">
      <text class="record__title">今天天气真好</text>
      <text class="record__desc">2026年2月11日 晴天 22℃</text>
    </view>
  </view>
  <template #footer>
    <wd-button size="small" variant="plain">点赞</wd-button>
  </template>
</wd-card>
```

## 组件样式

### 复杂卡片

默认插槽可以组合图片、标签、属性列表等业务内容。

```html
<wd-card title="宠物档案">
  <view class="pet-profile">...</view>
  <template #footer>
    <wd-button size="small" variant="plain">点赞 (1.2w)</wd-button>
  </template>
</wd-card>
```

## 内容形态

### 自定义标题

传入 `title` 插槽后，标题区域完全由插槽内容决定。

```html
<wd-card type="rectangle">
  <template #title>
    <view class="custom-title">
      <text class="custom-title__text">兴趣爱好</text>
      <view class="custom-title__tip">
        <wd-icon name="heart" size="14px" />
        <text class="custom-title__tip-text">快乐源泉</text>
      </view>
    </view>
  </template>
  <view class="record-list">...</view>
</wd-card>
```

## 特殊样式

### 去除 Footer

未传入 `footer` 插槽时，底部区域不会渲染。

```html
<wd-card title="精彩瞬间" type="rectangle">
  <view class="moment-card">...</view>
</wd-card>
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| title | 卡片标题；`title` 插槽存在时插槽优先 | `string` | - |
| type | 卡片类型；`rectangle` 表示通栏矩形卡片 | `CardType` | - |
| custom-title-class | 标题区域外部样式类 | `string` | `''` |
| custom-content-class | 默认插槽内容容器的外部样式类 | `string` | `''` |
| custom-footer-class | 底部区域外部样式类 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

Card 未声明公开事件。

## Slots

| 名称 | 说明 |
| --- | --- |
| default | 卡片正文内容 |
| title | 自定义标题区域，优先于 `title` 属性 |
| footer | 底部操作区域；不传入时不渲染 |

## Methods

Card 未暴露公开实例方法。
