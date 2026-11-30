---
demoUrl: /x/demo/index.html#/pages/index-bar/index
---

# IndexBar 索引栏

用于列表的索引分类显示和快速定位。`wd-index-bar` 创建可滚动内容区和右侧字母索引，`wd-index-anchor` 定义分组锚点。

## 组件类型

### 基础用法

为索引栏的父容器设置明确高度。每个分组由一个 `wd-index-anchor` 和对应列表内容组成。

```html
<view class="wrapper">
  <wd-index-bar sticky>
    <view v-for="group in groups" :key="group.index">
      <wd-index-anchor :index="group.index" />
      <wd-cell
        v-for="city in group.data"
        :key="city"
        border
        clickable
        :title="city"
      />
    </view>
  </wd-index-bar>
</view>
```

```scss
.wrapper {
  height: 500px;
}
```

## 特殊用法

### 搜索过滤与更新列表

可以在上方放置搜索组件，过滤后的分组继续作为 `wd-index-bar` 的子节点。成员变化后，组件会重新查询顺序并测量锚点。

```html
<view class="page-index-bar">
  <wd-search
    v-model="keyword"
    hide-cancel
    placeholder="搜索城市"
  />
  <view class="page-index-bar__stage">
    <wd-index-bar sticky>
      <view v-for="group in filteredGroups" :key="group.index">
        <wd-index-anchor :index="group.index" />
        <wd-cell
          v-for="city in group.data"
          :key="city"
          border
          clickable
          :title="city"
        />
      </view>
    </wd-index-bar>
  </view>
</view>
```

## 组件状态

### 吸顶索引

设置 `sticky` 后，当前分组标题会在内容区域内吸顶。吸顶位置受下一锚点和内容底部约束，旧标题会被下一组推走。

```html
<wd-index-bar sticky>
  <!-- 锚点与列表 -->
</wd-index-bar>
```

### 点击与滑动定位

右侧索引支持点击和连续拖动。定位以锚点的稳定身份和测得位置为依据。布局尚未就绪或测量失败时，组件不会用旧位置猜测目标，布局恢复后会自动重测。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| sticky | 索引是否吸顶 | `boolean` | `false` |

## Slots

| name | 说明 |
| --- | --- |
| default | 索引分组和列表内容 |

## IndexAnchor Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| index | 索引字符，字符串和数字按严格身份区分 | `string \| number` | 必填 |
| custom-style | 根节点自定义样式 | `string` | `''` |
| custom-class | 根节点自定义类名 | `string` | `''` |

## IndexAnchor Slots

| name | 说明 |
| --- | --- |
| default | 自定义锚点标题内容 |

## IndexAnchor Methods

| 方法名 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| top | 最近一次测量时的视口顶部位置，仅作公开参考 | - | `number` |

## 平台说明

索引栏的父容器必须有确定高度。组件内部使用 `scroll-view` 承载列表滚动，不会把页面自身滚动当作内容滚动。动态数据或布局变化后，组件会重新查询成员顺序和锚点位置，并在页面重新显示时恢复测量。

[返回 X 版安装指南](/x/guide/quick-use)
