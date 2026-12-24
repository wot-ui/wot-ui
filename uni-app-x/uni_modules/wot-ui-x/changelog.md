# 更新日志

## [2.6.0](https://github.com/wot-ui/wot-ui/compare/v2.5.1...v2.6.0) (2026-12-21)

### uni-app x

- 修复 CellGroup、Locale 与主题简写在消费端开启 `noUncheckedIndexedAccess` 时的 TypeScript 类型错误。

- 修复 X 版 Navbar 在固定且避让系统胶囊时标题偏移的问题，并避免搜索等标题插槽与两侧操作重叠。

- 修复 npm 接入时，默认 easycom 通配规则误识别富文本、表格和键盘的内部组件，导致组件使用或从包根导入工具函数时编译失败的问题。

- 修复 Web 蒸汽模式下 Tabs 无法读取子项顺序、导航标题不显示且无法切换的问题。

- 修复 Watermark 首次获取画布上下文期间收到 ready 事件后，获取失败时未重试导致水印空白的问题。

- 修复 `wd-watermark` 在 H5 开启摇树优化后因别名访问 `uni` 导致 `createCanvasContextAsync` 被剔除、水印画布空白的问题，并保持严格 TypeScript 类型检查通过。

### 两端共用

- 修复 CalendarView 日期面板的空值、无效值或越界选中值导致的滚动位置异常：先回退到今天，再限制到可选日期范围，双框架行为保持一致。滚动定位不修改选中值或触发 change。

- 修复 Search 隐藏取消按钮时仍保留默认右侧间距的问题，并保留经典版 CSS 变量及 X 版显式主题配置、组件与 ConfigProvider customStyle 中 CSS 变量的覆盖能力。

- SelectPicker 支持省略 modelValue 或传入 undefined，补齐未选择时的 beforeConfirm 类型与确认载荷契约。修复经典版外部选中值同步时的类型及数组边界碰撞、取消时回退旧值以及已取消的异步校验仍会提交的问题。

  修复 uni-app x Android 反复挂载 SelectPicker 时，Popup 已打开但面板偶尔不可见的问题。

# 0.1.0-alpha.0

- 建立独立 uni_modules 模块，普通组件采用 `.vue`、TypeScript 与样式隔离 2.0。
- 提供 ConfigProvider、Icon、Button、Loading、Overlay 原型及对应示例。
- Loading 增加圆形、旋转条、圆点和波形四种形态，支持文字、方向、动态颜色与尺寸；明确原生圆形外观及 inheritColor 差异。
- 生成 231 个主题令牌、305 个图标映射及本地字体。
- Overlay 增加显隐、点击、淡入淡出及页面滚动锁计数；提供多遮罩 Demo 和独立 Teleport 探针，原生验收待完成。
- 增加 RootPortal、PortalHost 与 providePagePortal 原型：页面独立目标、就绪及实际挂载检查、主题再注入、隐藏恢复和失败诊断；提供页内模式与生命周期 Demo。
- 增加配置继承、主题解析、组件行为测试和模块引用闭合检查。
- 已有 iOS 模拟器和微信编译及部分交互证据；逐组件验证边界见 readme，Android/Harmony 与完整真机验收仍未完成。
- 增加 Transition 原型：11 个单动画、进出时长、懒渲染、display 隐藏、生命周期及中断清理；提供动画 Demo，组合名称和自定义阶段类暂不支持。
- 增加 Popup 原型：受控显隐、五个位置、遮罩/关闭图标、页面外移、主题、独立滚动锁和生命周期清理；修复 iOS 遮罩层级与事件命中问题，安全区自动适配暂未实现。

- 增加 Tabs/Tab 显式注册与排序原型及动态 Demo：公开元素遍历、嵌套隔离、过期查询取消、失败停止切换；iOS 代表场景通过，微信作用域查询失败与 Web 运行阻塞仍保留为验收缺口。

- Tabs 补回单一公共指示线的 300ms 位置/宽度过渡、lineTheme/lineWidth/lineHeight 和 updateLineStyle；增加隐藏恢复、过期测量取消及卸载清理，补齐 Demo 与契约测试，iOS 录屏确认滑动中间帧。
