import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('pagination')

/** 默认提示的三段文案；total 段为空字符串表示该段不渲染。 */
export interface PaginationMessageParts {
  page: string
  total: string
  size: string
}

/**
 * 拆出默认 message 的三段文案，与旧模板三个 text 节点一一对应。
 * 中间数据段只在 `total` 为真值时出现（旧模板 `v-if="total"`），0 与 NaN 不显示。
 */
export function formatPaginationMessage(modelValue: number, total: number, pageSize: number): PaginationMessageParts {
  return {
    page: translate('page', modelValue),
    total: total ? translate('total', total) : '',
    size: translate('size', pageSize)
  }
}
