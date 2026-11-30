import { Locale, type LocaleMessages } from '../locale'

export function useTranslate(name?: string) {
  const namespace = name?.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase())
  const prefix = namespace ? namespace + '.' : ''

  function translate(key: string, ...args: unknown[]): string {
    const path = prefix + key
    let message: LocaleMessages[string] | undefined = Locale.messages()
    for (const segment of path.split('.')) {
      if (!message || typeof message !== 'object' || !(segment in message) || !Object.prototype.hasOwnProperty.call(message, segment)) {
        return path
      }
      message = message[segment]
    }
    if (typeof message === 'function') return (message as (...params: unknown[]) => string)(...args)
    return typeof message === 'string' ? message : path
  }

  return { translate }
}
