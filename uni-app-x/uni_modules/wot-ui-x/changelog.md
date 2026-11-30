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
