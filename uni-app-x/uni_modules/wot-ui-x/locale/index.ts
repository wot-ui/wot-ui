import { reactive, ref } from 'vue'
import zhCN from './lang/zh-CN'

export type LocaleFormatter = (...args: never[]) => string

export interface LocaleMessages {
  [key: string]: string | LocaleFormatter | LocaleMessages
}

const lang = ref('zh-CN')
const messages = reactive<Record<string, LocaleMessages>>({})

function isMessageTree(value: unknown): value is LocaleMessages {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** 递归合并组件文案，复制新分支以免覆盖调用方导入的语言包。 */
function mergeMessages(target: LocaleMessages, source: LocaleMessages) {
  for (const key of Object.keys(source)) {
    if (key === '__proto__' || key === 'prototype' || key === 'constructor') continue
    const value = source[key]
    if (value === undefined) continue
    if (isMessageTree(value)) {
      const current = target[key]
      const branch = isMessageTree(current) ? current : {}
      mergeMessages(branch, value)
      if (branch !== current) target[key] = branch
    } else {
      target[key] = value
    }
  }
}

export const Locale = {
  messages(): LocaleMessages | undefined {
    const code = lang.value
    return code in messages && Object.prototype.hasOwnProperty.call(messages, code) ? messages[code] : undefined
  },

  use(newLang: string, newMessage?: LocaleMessages) {
    if (newMessage) Locale.add({ [newLang]: newMessage })
    lang.value = newLang
  },

  add(newMessages: Record<string, LocaleMessages> = {}) {
    mergeMessages(messages, newMessages)
  }
}

Locale.add({ 'zh-CN': zhCN })

export const useCurrentLang = () => lang

export default Locale
