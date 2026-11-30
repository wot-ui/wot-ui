import { useTranslate } from '../../composables/use-translate'
import type { StepStatus } from './types'

const { translate } = useTranslate('steps')

/** 与旧版 getCurrentTitle 一致：未知、空状态或非四种合法状态都回退“未开始”。 */
export function stepDefaultTitle(status: StepStatus | ''): string {
  switch (status) {
    case 'finished':
      return translate('finished')
    case 'process':
      return translate('process')
    case 'error':
      return translate('failed')
    default:
      return translate('wait')
  }
}
