---
demoUrl: /x/demo/index.html#/pages/img/index
---

# Img 图片

图片组件提供填充模式、懒加载、加载与失败占位，以及点击预览。

## 组件类型

### 基本用法

使用 `src` 指定图片地址。数字尺寸按 px 处理，也可传入带单位的长度或百分比。宽高取 `0` 时保留零尺寸。

```vue
<wd-img :width="100" :height="100" src="/static/photo.jpg" />
<wd-img width="50%" height="100px" mode="aspectFit" src="/static/photo.jpg" />
```

## 组件状态

### 加载中提示

图片加载中默认显示占位图标。可使用 `loading` 插槽替换其内容，或将 `show-loading` 设为 `false` 隐藏加载占位。尚未传入 `src` 时，组件也显示加载占位。

```vue
<wd-img :width="120" :height="80" :src="imageUrl">
  <template #loading><wd-loading /></template>
</wd-img>
```

### 加载失败提示

可用 `error` 插槽展示业务提示，或将 `show-error` 设为 `false` 隐藏失败占位。更换 `src` 会重新进入加载态。

```vue
<wd-img :width="120" :height="80" :src="imageUrl">
  <template #error><text>图片暂时无法显示</text></template>
</wd-img>
```

## 组件样式

### 填充模式

`mode` 透传给平台的 `image`。用 `aspectFit` 保留整张图的比例，用 `aspectFill` 等比填满容器。方向定位模式的实际表现随目标平台而定。

```vue
<wd-img :width="120" :height="80" mode="aspectFit" :src="imageUrl" />
```

### 圆形

设置相同的宽高并开启 `round` 可得到圆形图片。

```vue
<wd-img round :width="80" :height="80" mode="aspectFill" :src="imageUrl" />
```

### 圆角

`radius` 设置圆角，显式传入时覆盖 `round` 的圆角值。

```vue
<wd-img :radius="8" :width="120" :height="80" :src="imageUrl" />
```

## 特殊用法

### 可预览

设置 `enable-preview` 后，点击已加载成功的图片会调用平台的 `uni.previewImage`。是否可打开预览取决于平台能力和资源地址。

```vue
<wd-img width="120px" mode="widthFix" :src="imageUrl" enable-preview />
```

### 指定预览图片

用 `preview-src` 为缩略图指定原图。省略该属性时预览 `src`。

```vue
<wd-img width="120px" mode="widthFix" :src="thumbnailUrl" :preview-src="originalUrl" enable-preview />
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| src | 图片链接 | `string` | - |
| preview-src | 预览图片链接 | `string` | - |
| width | 宽度，支持数字（单位 `px`）或字符串 | `string \| number` | - |
| height | 高度，支持数字（单位 `px`）或字符串 | `string \| number` | - |
| mode | 填充模式，可选值为 `top left`、`top right`、`bottom left`、`bottom right`、`right`、`left`、`center`、`bottom`、`top`、`heightFix`、`widthFix`、`scaleToFill`、`aspectFit`、`aspectFill` | `ImageMode` | `scaleToFill` |
| round | 是否显示为圆形 | `boolean` | `false` |
| radius | 圆角大小，默认单位为 `px` | `string \| number` | - |
| lazy-load | 是否开启图片懒加载 | `boolean` | `false` |
| enable-preview | 是否支持点击预览 | `boolean` | `false` |
| show-menu-by-longpress | 是否开启长按图片显示识别小程序码菜单，仅微信小程序平台有效 | `boolean` | `false` |
| show-loading | 是否显示加载占位，包括自定义插槽 | `boolean` | `true` |
| show-error | 是否显示失败占位，包括自定义插槽 | `boolean` | `true` |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |
| custom-image | 内部 `image` 节点自定义类名 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| click | 点击组件根节点时触发 | `event: unknown`，平台点击事件 |
| load | 图片加载成功时触发 | `event: unknown`，平台图片事件 |
| error | 图片加载失败时触发 | `event: unknown`，平台图片事件 |

## Slots

| 名称 | 说明 |
| --- | --- |
| loading | 自定义图片加载中的展示内容 |
| error | 自定义图片加载失败后的展示内容 |
