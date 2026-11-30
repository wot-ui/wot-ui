# 样式覆盖

Wot UI X 组件使用 uni-app x 原生渲染和隔离样式。业务侧优先使用组件公开属性、`custom-class`、`custom-style`、主题变量和插槽完成定制。

## 外部样式类

组件根节点公开 `custom-class`。类名可以用于根节点的布局或外观扩展：

```vue
<template>
  <wd-button
    type="primary"
    text="主要按钮"
    custom-class="action-button"
    custom-style="width:100%;"
  />
</template>

<style lang="scss">
.action-button {
  margin-top: 12px;
}
</style>
```

`custom-style` 字符串作用于组件根节点。同一属性同时由组件状态样式和 `custom-style` 提供时，用户样式保持最终覆盖顺序。

## 根节点样式

只用 `custom-style` 调整根节点布局时，直接传入声明字符串：

```vue
<wd-button
  type="primary"
  block
  text="提交"
  custom-style="margin-top:16px;"
/>
```

需要复用类或参与父容器布局时，优先使用 `custom-class`。复杂样式写成平坦 BEM 类，并显式声明 flex 方向。

```vue
<view class="form-actions">
  <wd-button
    type="primary"
    text="保存"
    custom-class="form-actions__save"
  />
</view>

<style lang="scss">
.form-actions {
  display: flex;
  flex-direction: row;
  width: 100%;
}

.form-actions__save {
  flex: 1;
}
</style>
```

## 主题变量

组件内部节点通过公开主题变量定制时，把变量写在 Provider 内实际容器上：

```vue
<wd-config-provider>
  <view class="campaign">
    <wd-button type="primary" text="活动按钮" />
  </view>
</wd-config-provider>

<style lang="scss">
.campaign {
  --wot-button-primary-bg: #e5484d;
  --wot-button-primary-bg-active: #c9363b;
}
</style>
```

Provider 外部普通祖先上的同名变量不会穿过主题边界。可改写在 Provider 根节点上：

```vue
<wd-config-provider custom-style="--wot-button-primary-bg:#e5484d;">
  <wd-button type="primary" text="活动按钮" />
</wd-config-provider>
```

全局品牌色优先使用 `themeVars`：

```vue
<wd-config-provider :theme-vars="{ primary6: '#7c3aed', primary7: '#6d28d9' }">
  <wd-button type="primary" text="品牌按钮" />
</wd-config-provider>
```

每个组件的实际节点、状态和平台范围见组件页。没有列入公开消费范围的 CSS 变量不能作为跨端契约。

## 选择器边界

uni-app x 的目标平台使用原生渲染。业务样式应优先依赖组件根节点外置类和普通页面容器类。

- 使用平坦类名，避免深层关系选择器。
- 需要跨组件定制时，优先使用公开 CSS 变量。
- 组件视觉根节点使用 `custom-class`。
- 内部节点使用 `custom-style` 或组件公开的细粒度 class 属性。
- 浮层和外移内容把样式放在实际渲染位置。
- 动态主题值通过 `themeVars` 或稳定覆盖类切换。

业务代码中的平台专用选择器应放入对应条件编译块，并在目标平台完成实际编译和渲染检查。

## 显式属性优先

组件已有明确属性时，优先传属性：

```vue
<wd-button
  type="primary"
  size="large"
  round
  block
  text="确认提交"
/>
```

主题变量适合统一调整视觉值。组件 props 适合表达组件明确支持的状态、尺寸和变体。两类入口会保留组件原有优先级。

## RootPortal 外移内容

外移弹层的样式边界在物理根节点。逻辑祖先上的页面类不会自动应用到外移位置。

```vue
<wd-popup
  v-model="visible"
  root-portal
  custom-style="--wot-popup-radius:16px;"
>
  <view class="popup-content">
    <wd-button type="primary" text="确认" />
  </view>
</wd-popup>
```

业务内容样式放在 `popup-content` 上。需要修改弹层内部按钮色时，在外移内容内再声明对应变量。

## 动态局部样式

固定变量名的值可以响应式更新。Android App Vapor 在动态增加或删除自定义属性名称时可能残留旧值，切换局部覆盖时优先增删稳定 class。

```vue
<view :class="highlighted ? 'campaign campaign--highlighted' : 'campaign'">
  <wd-button type="primary" text="活动按钮" />
</view>

<style lang="scss">
.campaign--highlighted {
  --wot-button-primary-bg: #e5484d;
}
</style>
```

## 平台验收

Web 预览适合检查组件根节点、页面布局和基本交互。App 与小程序需要核对这些样式是否落到目标原生节点。Canvas、原生按钮、滚动手势和系统界面分别验收。

jsdom 或浏览器逻辑测试只说明公开逻辑契约。目标平台的样式结果应以 HBuilder 编译、模拟器或设备日志和实际截图为准。

## 相关文档

- [定制主题](/x/guide/custom-theme)
- [深色模式](/x/guide/dark-mode)
- [常见问题](/x/guide/common-problems)
- [ConfigProvider 全局配置](/x/component/config-provider)
