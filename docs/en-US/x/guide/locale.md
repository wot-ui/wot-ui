# Internationalization

Wot UI X uses `Locale` to manage built-in component copy. The default language is Simplified Chinese (`zh-CN`). Mounted components update when the language changes.

## Switch the global language

Import a language pack from the Wot UI X `locale/lang` directory. Call `Locale.use()` during application setup or when the user selects a language.

```ts
import { Locale } from '@/uni_modules/wot-ui-x'
import enUS from '@/uni_modules/wot-ui-x/locale/lang/en-US'

Locale.use('en-US', enUS)
Locale.use('zh-CN')
Locale.use('en-US')
```

Pass the pack the first time you select a language. Subsequent calls can use the language code alone. `useCurrentLang()` returns a reactive reference to the current language.

## Override component copy

`Locale.add()` merges copy by language and component. Supply only the keys you want to change. Other keys keep their existing values. Component keys match the classic language packs. For example, use `calendarView` for CalendarView, `steps` for Steps, and `tableCol` for the table index label.

```ts
Locale.add({
  'en-US': {
    signature: { confirmText: 'Save signature' },
    calendarView: { weeks: { mon: 'Monday' } }
  }
})
```

Overrides remain active when you switch back using `Locale.use('en-US')`. Use a documented text prop or slot to customize a single instance. Explicit copy takes precedence over the language pack. Use your application dictionary for page titles and application content.

## Built-in language packs

| Language code | Language |
| --- | --- |
| `ar-SA` | Arabic |
| `de-DE` | German |
| `en-US` | English |
| `es-ES` | Spanish |
| `fr-FR` | French |
| `ja-JP` | Japanese |
| `ko-KR` | Korean |
| `pt-PT` | Portuguese |
| `ru-RU` | Russian |
| `th-TH` | Thai |
| `tr-TR` | Turkish |
| `ug-CN` | Uyghur |
| `vi-VN` | Vietnamese |
| `zh-CN` | Simplified Chinese |
| `zh-HK` | Traditional Chinese (Hong Kong) |
| `zh-TW` | Traditional Chinese (Taiwan) |
