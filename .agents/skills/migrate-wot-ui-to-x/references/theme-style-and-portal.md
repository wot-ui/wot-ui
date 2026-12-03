# 主题、样式与 Portal

按业务实际使用读取对应部分。这里记录公开接入方法；具体键、默认值和平台范围要核对目标版本，不进入库内部主题生成或节点实现。

## 主题入口与覆盖优先级

先盘点旧全局 SCSS、页面变量、主题类、Provider 和 `custom-style`，按用途迁移：

| 业务用途 | 优先核对的公开入口 |
| --- | --- |
| 统一品牌色或少量主题值 | ConfigProvider 的 `theme-vars` 与目标 `ConfigProviderThemeVars` |
| 多组品牌、明暗模式和组件分组 | `defineTheme()` 与 Provider 的 `theme-config` |
| 根节点布局、尺寸和局部外观 | 组件 props、`custom-class`、`custom-style` |
| 内部节点的局部外观 | 组件公开的细粒度属性或已支持的 CSS 变量 |

例如目标版本确认支持 `primary6` 时：

```vue
<wd-config-provider :theme-vars="{ primary6: '#0f766e' }">
  <wd-button type="primary" text="保存" />
</wd-config-provider>
```

使用目标版本定义的 Token 键和值格式。主题配置需要具体值时，不传入 `var(...)`、Sass 变量字符串或凭名称推测的 Token。业务需要调整公开主题配置，不为此修改依赖库的 Schema、Resolver 或生成文件。

核对旧版的全局、嵌套 Provider、局部变量、显式 props 与同节点 `custom-style` 的覆盖关系；迁移后验证动态修改、恢复默认及嵌套场景。不要仅以默认浅色截图判定主题已迁移。

深色模式接入业务现有主题状态，核对系统跟随、持久化和启动恢复。页面背景、原生导航栏、状态栏与 tabBar 仍按业务及平台接口单独管理，不假设组件 Provider 自动覆盖这些界面。

## 样式边界

从 `:deep()`、内部类名、全局主题类和样式共享中识别实际意图，再映射公开入口。保留原布局和优先级，避免为适配样式重新设计页面。

```vue
<wd-config-provider>
  <view class="order-page">
    <wd-button
      type="primary"
      text="提交订单"
      custom-class="order-page__submit"
      custom-style="width:100%;"
    />
  </view>
</wd-config-provider>
```

对于目标版本确认开放的 CSS 变量，核对真实节点、状态和平台范围。变量需要位于 Provider 内、Provider 根或实际外移内容时，将业务覆盖迁到对应边界；不要在无效祖先上重复声明。

使用平坦、可追踪的业务类名；目标平台专用规则放入现有条件编译分支。动态增删 CSS 自定义属性名等行为按当前 SDK 实测，必要时用稳定覆盖类切换，不把某次平台问题推广为所有 CSS 变量都不可用。

## 页内弹层与滚动锁

是否锁滚动与是否外移是两项独立契约。先查目标版本的弹层默认值和实际业务需求，不能因没有 `root-portal` 就跳过页面滚动锁。

| 页面需求 | 接入方式 |
| --- | --- |
| 不外移，也没有需要背景滚动锁的消费者 | 不为套用示例添加锁提供者或 Portal Host |
| 页内弹层启用 `lockScroll`，没有外移需求 | 页面 setup 调用一次 `providePageScrollLock()`，绑定真实滚动容器并接入生命周期；无需 Portal Host |
| 页面存在 RootPortal 外移需求 | 使用包含页面滚动锁的 `providePagePortal()` 及对应宿主，不再额外调用 `providePageScrollLock()` |

页内模式可以把以下逻辑合并到已有 setup，沿用现有 `visible`、主题和布局。示例以目标版本已公开这些接口为前提：

```ts
import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { providePageScrollLock } from '@/uni_modules/wot-ui-x'

const pageScroll = providePageScrollLock()
const { locked } = pageScroll

onHide(() => pageScroll.setActive(false))
onShow(() => pageScroll.setActive(true))
onUnload(() => pageScroll.dispose())
```

```vue
<scroll-view :direction="locked ? 'none' : 'vertical'" class="page-scroll">
  <wd-popup v-model="visible" :lock-scroll="true" :root-portal="false">
    <text>保留原有弹层内容</text>
  </wd-popup>
</scroll-view>
```

绑定页面实际滚动的容器，并保留其有效尺寸。使用页面原生滚动时，核对该目标的 page-meta 或其他公开锁定方式，不只新增一个未接入滚动的 `locked` 变量。复用页面已有的同一提供者，避免局部封装再次 provide 导致弹层与容器读取不同上下文。

验证打开停止背景滚动、关闭及最后一个锁所有者释放后恢复、多弹层叠加、页面隐藏/显示和卸载清理。出现遮罩、拦截遮罩触摸或 `rootPortal=false` 都不能证明背景已锁定；不自行复制库内部锁计数实现。

## 外移弹层与页面宿主

仅当业务启用或实际依赖 RootPortal 外移时接入对应宿主。先查目标版本的 Popup、RootPortal 和 `providePagePortal()` 公共契约，区分页内与外移模式。

当前公开接入形态包含：

- 页面 setup 内调用 `providePagePortal()`。
- App 和 H5 通过 `providePagePortal({ usePageRoot: true })` 将 `targetId` 绑定到页面根布局，确认存在可测量尺寸和正确层级。
- 页面隐藏、显示、卸载时同步活跃状态并释放资源。
- 将 `locked` 接到业务实际滚动容器的滚动控制，避免多套锁互相覆盖。

`providePagePortal()` 已包含页面滚动锁。已有该提供者时，页内和外移弹层共享同一页面上下文，不再为页内弹层额外创建独立锁提供者。

生命周期调用形态如下；生命周期函数的引入方式沿用目标工程：

```ts
const portal = providePagePortal()

onHide(() => portal.setActive(false))
onShow(() => portal.setActive(true))
onUnload(() => portal.dispose())
```

宿主属于实际页面，不能因为 App 根有一个节点就推断所有页面均可使用。保持已有滚动和安全区处理，不为了增加宿主重建整个页面布局，也不无条件给没有外移需求的所有页面加宿主。

外移内容的物理样式边界与逻辑祖先可能不同。把业务内容样式放到实际外移内容，按公开契约传递主题或局部覆盖；不使用跨层级 z-index、扩大 deep 或修改库内部节点来掩盖层级问题。

验证宿主缺失/重复、挂载未就绪、多个弹层、连续开关、隐藏恢复、返回卸载、滚动锁释放、主题切换及失败提示。外移失败应查明原因，不静默切换模式来冒充原行为。

## 查阅入口

可获取对应版本资料时，按需查阅 X 的“定制主题”“深色模式”“样式覆盖”、ConfigProvider、RootPortal 和 Popup 文档。业务项目不需要执行主题生成、CSS 准入或组件库发布检查。
