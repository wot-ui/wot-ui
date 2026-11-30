---
demoUrl: /x/demo/index.html#/pages/toast/index
---

# Toast 轻提示

Toast 用于展示操作结果、加载状态和短消息。页面放置 `wd-toast` 挂载点后，在页面或组件 `setup` 中通过 `useToast()` 进行命令式调用。

## 组件类型

### 基本用法

```html
<wd-toast />
```

```ts
import { useToast } from '@/uni_modules/wot-ui-x/components/wd-toast'

const toast = useToast()

toast.show('提示信息')
```

### 类型提示

`success`、`error`、`warning`、`info` 会自动使用对应的结果图标。

```ts
toast.success('操作成功')
toast.error('操作失败，请稍后重试')
toast.warning('请检查输入内容')
toast.info('这是一条常规提示')
```

## 组件状态

### 加载提示

`loading()` 默认常驻并显示遮罩。需要自动关闭时，应显式传入正数 `duration`。

```ts
toast.loading({
  msg: '加载中',
  duration: 3000,
  loadingType: 'spinner'
})
```

`loadingType` 可选值为 `circular`、`spinner`、`dots`。

### 展示时长与关闭

`duration` 小于等于 `0` 时常驻，调用 `close()` 可手动关闭。

```ts
toast.show({ msg: '常驻提示', duration: 0 })
toast.close()
```

未传 `duration` 时，`show`、`error`、`warning`、`info` 默认展示 2000ms，`success` 默认展示 1500ms，`loading` 默认常驻。

### 生命周期回调

`opened` 会在完全展示后调用，`closed` 会在完全关闭后调用。每次新请求都会使上一轮尚未结算的回调失效。

```ts
toast.show({
  msg: '显示完成',
  duration: 1000,
  opened() {
    console.log('opened')
  },
  closed() {
    console.log('closed')
  }
})
```

## 组件样式

### 使用图标

`iconClass` 接受组件库内置图标名称。

```ts
toast.show({ msg: '使用内置图标', iconClass: 'star' })
```

通过 `iconName` 可显示成功、错误、警告、加载或信息结果图标。uni-app x 的 Toast 使用内置图标名称，不支持经典版的 `classPrefix` 字形扩展。

### 提示位置

`position` 可选值为 `top`、`middle-top`、`middle`、`bottom`。

```ts
toast.show({ msg: '顶部提示', position: 'top' })
toast.show({ msg: '居中提示', position: 'middle' })
toast.show({ msg: '底部提示', position: 'bottom' })
```

### 排版方向

`direction` 可选值为 `horizontal`、`vertical`。

```ts
toast.success({
  msg: '一段较长文案',
  direction: 'vertical'
})
```

## 特殊用法

### 通道隔离

不同 `selector` 各自维护展示状态。调用 `useToast(selector)` 时传入与挂载点一致的标识。

```html
<wd-toast />
<wd-toast selector="secondary" />
```

```ts
const primaryToast = useToast()
const secondaryToast = useToast('secondary')

secondaryToast.show({ msg: '独立通道提示', position: 'bottom', duration: 0 })
secondaryToast.close()
```

`useToast()` 应在页面或组件 `setup` 作用域内调用。挂载点卸载后，对应 selector 不再渲染提示。

## Toast Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| selector | 挂载通道标识，与 `useToast(selector)` 对应 | `string` | `''` |
| msg | 默认提示文案 | `string` | `''` |
| direction | 默认排版方向，可选值为 `horizontal`、`vertical` | `ToastDirection` | `horizontal` |
| icon-name | 默认结果图标，可选值为 `success`、`error`、`warning`、`loading`、`info`，空字符串表示不指定结果图标 | `ToastIconType \| ''` | `''` |
| icon-size | 图标尺寸，数字按 `px` 处理 | `string \| number` | 组件令牌默认值 |
| loading-type | 默认加载形态，可选值为 `circular`、`spinner`、`dots` | `ToastLoadingType` | `circular` |
| loading-color | 加载指示器颜色 | `string` | `#ffffff` |
| loading-size | 加载指示器尺寸，数字按 `px` 处理 | `string \| number` | Loading 默认值 |
| icon-color | 图标颜色 | `string` | 主题 `textWhite` |
| position | 默认位置，可选值为 `top`、`middle-top`、`middle`、`bottom` | `ToastPositionType` | `middle` |
| z-index | 提示层级 | `number` | `100` |
| cover | 是否显示遮罩并阻止背景点击 | `boolean` | `false` |
| icon-class | 组件库内置图标名称 | `string` | `''` |
| opened | 完全展示后的回调 | `() => void` | - |
| closed | 完全关闭后的回调 | `() => void` | - |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Toast Options

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| msg | 提示文案 | `string` | `''` |
| duration | 展示时长，单位为毫秒，小于等于 `0` 时常驻 | `number` | `show/error/info/warning` 为 `2000`，`success` 为 `1500`，`loading` 为 `0` |
| direction | 排版方向，可选值为 `horizontal`、`vertical` | `ToastDirection` | `horizontal` |
| iconName | 结果图标，可选值为 `success`、`error`、`warning`、`loading`、`info` | `ToastIconType` | 按调用方法设置 |
| iconSize | 图标尺寸 | `string \| number` | 组件默认值 |
| loadingType | 加载形态，可选值为 `circular`、`spinner`、`dots` | `ToastLoadingType` | `circular` |
| loadingColor | 加载指示器颜色 | `string` | `#ffffff` |
| loadingSize | 加载指示器尺寸 | `string \| number` | Loading 默认值 |
| iconColor | 图标颜色 | `string` | 主题 `textWhite` |
| position | 位置，可选值为 `top`、`middle-top`、`middle`、`bottom` | `ToastPositionType` | `middle` |
| show | 内部展示开关，调用方通常无需传入 | `boolean` | - |
| zIndex | 提示层级 | `number` | `100` |
| cover | 是否显示遮罩并阻止背景点击 | `boolean` | `loading` 为 `true`，其他调用为 `false` |
| iconClass | 组件库内置图标名称 | `string` | `''` |
| opened | 完全展示后的回调 | `() => void` | - |
| closed | 完全关闭后的回调 | `() => void` | - |

## Toast Methods

| 方法名 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| show | 展示普通提示 | `options: ToastOptions \| string` | `void` |
| success | 展示成功提示 | `options: ToastOptions \| string` | `void` |
| error | 展示错误提示 | `options: ToastOptions \| string` | `void` |
| warning | 展示警告提示 | `options: ToastOptions \| string` | `void` |
| info | 展示常规提示 | `options: ToastOptions \| string` | `void` |
| loading | 展示加载提示 | `options: ToastOptions \| string` | `void` |
| close | 关闭当前通道提示 | - | `void` |

Options 中显式传入的字段会覆盖挂载组件上的同名属性。`Toast` 组件本身不对外提供事件和实例方法，展示反馈通过 Options 中的 `opened`、`closed` 回调获取。
