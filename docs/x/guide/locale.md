# 国际化

Wot UI X 通过 `Locale` 管理组件内置文案，默认使用简体中文（`zh-CN`）。已经挂载的组件会随语言切换即时更新。

## 全局切换语言

从 Wot UI X 的 `locale/lang` 目录导入语言包。在应用初始化或用户切换语言时调用 `Locale.use()`。

```ts
import { Locale } from '@/uni_modules/wot-ui-x'
import enUS from '@/uni_modules/wot-ui-x/locale/lang/en-US'

Locale.use('en-US', enUS)
Locale.use('zh-CN')
Locale.use('en-US')
```

第一次切换到其他语言时传入语言包，之后可只传语言代码。`useCurrentLang()` 返回当前语言的响应式引用，可用于在界面上显示所选语言。

### 提前注册语言包

如果希望在应用初始化时预先注册完整语言包，而不立即切换界面语言，可以使用 `Locale.add()`，等用户选择语言时再调用 `Locale.use()`。

```ts
import { Locale } from '@/uni_modules/wot-ui-x'
import enUS from '@/uni_modules/wot-ui-x/locale/lang/en-US'

// 初始化：注册英语语言包，保持当前语言不变
Locale.add({ 'en-US': enUS })

// 用户选择英语时切换
Locale.use('en-US')
```

`Locale.add()` 不改变当前语言代码；如果合并的是当前正在使用的语言包，对应文案可能即时更新。`Locale.use('en-US', enUS)` 仍可用于注册并立即切换语言。

## 按组件覆盖文案

`Locale.add()` 按语言和组件合并文案。只需传入希望修改的键，同组件的其余文案和其他组件继续使用原来的语言包。组件键沿用经典版语言包的命名，例如日历面板用 `calendarView`，步骤条用 `steps`，表格序号用 `tableCol`。

```ts
Locale.add({
  'en-US': {
    signature: { confirmText: 'Save signature' },
    calendarView: { weeks: { mon: 'Monday' } }
  }
})
```

使用 `Locale.use('en-US')` 切回英语时，已注册的覆盖仍然生效。只想调整一个实例时，使用该组件提供的文案属性或插槽。显式文案优先于语言包默认值。页面标题和业务内容可通过应用的语言字典管理。

## 内置语言包

| 语言代码 | 语言 |
| --- | --- |
| `ar-SA` | 阿拉伯语 |
| `de-DE` | 德语 |
| `en-US` | 英语 |
| `es-ES` | 西班牙语 |
| `fr-FR` | 法语 |
| `ja-JP` | 日语 |
| `ko-KR` | 韩语 |
| `pt-PT` | 葡萄牙语 |
| `ru-RU` | 俄语 |
| `th-TH` | 泰语 |
| `tr-TR` | 土耳其语 |
| `ug-CN` | 维吾尔语 |
| `vi-VN` | 越南语 |
| `zh-CN` | 简体中文 |
| `zh-HK` | 繁体中文（香港） |
| `zh-TW` | 繁体中文（台湾） |
