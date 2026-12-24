---
'@wot-ui/ui': minor
'@wot-ui/x': minor
---

feat(button): 新增 `icon-placement` 属性支持后置图标与加载指示器

- 新增 `ButtonIconPlacement` 类型（`'start' | 'end'`）与 `icon-placement` 属性（默认值 `'start'`）
- `icon-placement="end"` 时图标与 `loading` 加载指示器均置于按钮文本之后，并同步将与文本的间距切换至左侧（图标按尺寸应用间距，经典版加载指示器沿用 `$button-loading-spacing`）
