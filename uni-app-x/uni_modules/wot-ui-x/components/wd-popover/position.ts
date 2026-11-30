export type PlacementType =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'left-start'
  | 'left-end'
  | 'right'
  | 'right-start'
  | 'right-end'

/**
 * 偏移量类型，支持三种格式
 * 类型: number | number[] | { x: number; y: number }
 */
export type PopoverOffset = number | number[] | { x: number; y: number }

/**
 * 菜单模式下的列表项数据结构
 */
export interface PopoverMenuItem {
  /** 菜单项显示文本 */
  content: string
  /** 菜单项图标类名 */
  iconClass?: string
}

/** 保留旧版 12 方位及 offset 的计算语义（数组第二项 0 沿用旧回退规则）。 */
export function resolvePopoverPosition(
  width: number,
  height: number,
  popWidth: number,
  popHeight: number,
  placement: PlacementType,
  offset: PopoverOffset,
  visibleArrow: boolean
) {
  // arrow size
  const arrowSize = visibleArrow ? 9 : 0
  // 上下位（纵轴）对应的距离左边的距离
  const verticalX = width / 2
  // 上下位（纵轴）对应的距离底部的距离
  const verticalY = arrowSize + height + 5
  // 左右位（横轴）对应的距离左边的距离
  const horizontalX = width + arrowSize + 5
  // 左右位（横轴）对应的距离底部的距离
  const horizontalY = height / 2

  let offsetX = 0
  let offsetY = 0
  if (Array.isArray(offset)) {
    offsetX = (verticalX - 17 > 0 ? 0 : verticalX - 25) + offset[0]
    offsetY = (horizontalY - 17 > 0 ? 0 : horizontalY - 25) + (offset[1] ? offset[1] : offset[0])
  } else if (typeof offset === 'object') {
    offsetX = (verticalX - 17 > 0 ? 0 : verticalX - 25) + offset.x
    offsetY = (horizontalY - 17 > 0 ? 0 : horizontalY - 25) + offset.y
  } else {
    offsetX = (verticalX - 17 > 0 ? 0 : verticalX - 25) + offset
    offsetY = (horizontalY - 17 > 0 ? 0 : horizontalY - 25) + offset
  }
  // const offsetX = (verticalX - 17 > 0 ? 0 : verticalX - 25) + offset
  // const offsetY = (horizontalY - 17 > 0 ? 0 : horizontalY - 25) + offset

  const placements = new Map([
    // 上
    ['top', [`left: ${verticalX}px; bottom: ${verticalY}px; transform: translateX(-50%);`, 'left: 50%;']],
    ['top-start', [`left: ${offsetX}px; bottom: ${verticalY}px;`, `left: ${(popWidth >= width ? width / 2 : popWidth - 25) - offsetX}px;`]],
    [
      'top-end',
      [
        `right: ${offsetX}px; bottom: ${verticalY}px;`,
        `right: ${(popWidth >= width ? width / 2 : popWidth - 25) - offsetX}px; transform: translateX(50%);`
      ]
    ],
    // 下
    ['bottom', [`left: ${verticalX}px; top: ${verticalY}px; transform: translateX(-50%);`, 'left: 50%;']],
    ['bottom-start', [`left: ${offsetX}px; top: ${verticalY}px;`, `left: ${(popWidth >= width ? width / 2 : popWidth - 25) - offsetX}px;`]],
    [
      'bottom-end',
      [
        `right: ${offsetX}px; top: ${verticalY}px;`,
        `right: ${(popWidth >= width ? width / 2 : popWidth - 25) - offsetX}px; transform: translateX(50%);`
      ]
    ],
    // 左
    ['left', [`right: ${horizontalX}px; top: ${horizontalY}px; transform: translateY(-50%);`, 'top: 50%']],
    ['left-start', [`right: ${horizontalX}px; top: ${offsetY}px;`, `top: ${(popHeight >= height ? height / 2 : popHeight - 20) - offsetY}px;`]],
    [
      'left-end',
      [
        `right: ${horizontalX}px; bottom: ${offsetY}px;`,
        `bottom: ${(popHeight >= height ? height / 2 : popHeight - 20) - offsetY}px; transform: translateY(50%);`
      ]
    ],
    // 右
    ['right', [`left: ${horizontalX}px; top: ${horizontalY}px; transform: translateY(-50%);`, 'top: 50%']],
    ['right-start', [`left: ${horizontalX}px; top: ${offsetY}px;`, `top: ${(popHeight >= height ? height / 2 : popHeight - 20) - offsetY}px;`]],
    [
      'right-end',
      [
        `left: ${horizontalX}px; bottom: ${offsetY}px;`,
        `bottom: ${(popHeight >= height ? height / 2 : popHeight - 20) - offsetY}px; transform: translateY(50%);`
      ]
    ]
  ])
  const value = placements.get(placement) || placements.get('bottom')!
  return { pop: value[0], arrow: value[1] }
}
