import type { TreeSelectKey, TreeSelectModelValue, TreeSelectOption } from './types'

export type TreeSelectFieldConfig = {
  nodeKey: string
  labelKey: string
  childrenKey: string
  disabledKey: string
}

export type NormalizedTreeOption = {
  index: number
  categoryIndex: number
  categoryKey: TreeSelectKey | null
  key: TreeSelectKey | null
  hasValidKey: boolean
  renderKey: string
  label: string
  disabled: boolean
  ownDisabled: boolean
  raw: TreeSelectOption
}

export type NormalizedTreeCategory = {
  index: number
  key: TreeSelectKey | null
  hasValidKey: boolean
  renderKey: string
  label: string
  disabled: boolean
  ownDisabled: boolean
  badge?: string | number
  dot: boolean
  raw: TreeSelectOption
  children: NormalizedTreeOption[]
}

export type NormalizedTreeData = {
  categories: NormalizedTreeCategory[]
  categoryByKey: Map<TreeSelectKey, NormalizedTreeCategory>
  optionByKey: Map<TreeSelectKey, NormalizedTreeOption>
  optionCategoryKeyByOptionKey: Map<TreeSelectKey, TreeSelectKey>
  duplicateCategoryKeys: TreeSelectKey[]
  duplicateOptionKeys: TreeSelectKey[]
}

export type SelectOptionOutcome = {
  changed: boolean
  clicked: boolean
  limitExceeded: boolean
  nextValue: TreeSelectKey | TreeSelectKey[] | undefined
  selected: boolean
  selectedOptions: TreeSelectOption[]
}

/**
 * 校验值是否为有效的树节点 key。
 * 0 与空字符串 '' 均被视为合法有效 key；NaN、Infinity、null、undefined 与对象均为无效 key。
 */
export function isValidTreeSelectKey(value: unknown): value is TreeSelectKey {
  if (typeof value === 'string') return true
  if (typeof value === 'number') return Number.isFinite(value)
  return false
}

/**
 * 规范化自定义字段配置，防止空字符串或非法字段名导致读值异常。
 */
export function normalizeFieldConfig(fields: Partial<TreeSelectFieldConfig> = {}): TreeSelectFieldConfig {
  return {
    nodeKey: typeof fields.nodeKey === 'string' && fields.nodeKey.length > 0 ? fields.nodeKey : 'value',
    labelKey: typeof fields.labelKey === 'string' && fields.labelKey.length > 0 ? fields.labelKey : 'label',
    childrenKey: typeof fields.childrenKey === 'string' && fields.childrenKey.length > 0 ? fields.childrenKey : 'children',
    disabledKey: typeof fields.disabledKey === 'string' && fields.disabledKey.length > 0 ? fields.disabledKey : 'disabled'
  }
}

function buildKeyTag(key: TreeSelectKey | null): string {
  if (key === null) return 'invalid'
  return `${typeof key}:${String(key)}`
}

/**
 * 将原始两级树形数据规范化为稳定的渲染结构与索引表。
 * 规则：
 * - 第一层为左侧分类，第二层 children 为右侧可选项；
 * - 重复 key 采用首次出现优先（first-wins）策略，同时为渲染列表生成唯一 renderKey 避免 v-for key 冲突；
 * - 组件禁用或分类禁用会向下传递至该分类内的选项节点。
 */
export function normalizeTreeOptions(
  rawOptions: readonly TreeSelectOption[] | null | undefined,
  fields: Partial<TreeSelectFieldConfig> = {},
  componentDisabled = false
): NormalizedTreeData {
  const config = normalizeFieldConfig(fields)
  const categories: NormalizedTreeCategory[] = []
  const categoryByKey = new Map<TreeSelectKey, NormalizedTreeCategory>()
  const optionByKey = new Map<TreeSelectKey, NormalizedTreeOption>()
  const optionCategoryKeyByOptionKey = new Map<TreeSelectKey, TreeSelectKey>()
  const duplicateCategoryKeySet = new Set<TreeSelectKey>()
  const duplicateOptionKeySet = new Set<TreeSelectKey>()

  if (!Array.isArray(rawOptions)) {
    return {
      categories,
      categoryByKey,
      optionByKey,
      optionCategoryKeyByOptionKey,
      duplicateCategoryKeys: [],
      duplicateOptionKeys: []
    }
  }

  for (let catIndex = 0; catIndex < rawOptions.length; catIndex++) {
    const rawCat = rawOptions[catIndex]
    if (!rawCat || typeof rawCat !== 'object') continue

    const rawCatKey = rawCat[config.nodeKey]
    const hasValidCatKey = isValidTreeSelectKey(rawCatKey)
    const catKey: TreeSelectKey | null = hasValidCatKey ? rawCatKey : null
    const ownCatDisabled = Boolean(rawCat[config.disabledKey])
    const catDisabled = Boolean(componentDisabled || ownCatDisabled)
    const rawCatLabel = rawCat[config.labelKey]
    const catLabel = rawCatLabel === null || rawCatLabel === undefined ? '' : String(rawCatLabel)
    const rawChildren = rawCat[config.childrenKey]
    const childrenList: NormalizedTreeOption[] = []

    if (Array.isArray(rawChildren)) {
      for (let optIndex = 0; optIndex < rawChildren.length; optIndex++) {
        const rawOpt = rawChildren[optIndex]
        if (!rawOpt || typeof rawOpt !== 'object') continue

        const rawOptKey = rawOpt[config.nodeKey]
        const hasValidOptKey = isValidTreeSelectKey(rawOptKey)
        const optKey: TreeSelectKey | null = hasValidOptKey ? rawOptKey : null
        const ownOptDisabled = Boolean(rawOpt[config.disabledKey])
        const optDisabled = Boolean(catDisabled || ownOptDisabled)
        const rawOptLabel = rawOpt[config.labelKey]
        const optLabel = rawOptLabel === null || rawOptLabel === undefined ? '' : String(rawOptLabel)

        const normalizedOpt: NormalizedTreeOption = {
          index: optIndex,
          categoryIndex: catIndex,
          categoryKey: catKey,
          key: optKey,
          hasValidKey: hasValidOptKey,
          renderKey: `opt-${catIndex}-${optIndex}-${buildKeyTag(optKey)}`,
          label: optLabel,
          disabled: optDisabled,
          ownDisabled: ownOptDisabled,
          raw: rawOpt
        }
        childrenList.push(normalizedOpt)

        if (optKey !== null) {
          if (optionByKey.has(optKey)) {
            duplicateOptionKeySet.add(optKey)
          } else {
            optionByKey.set(optKey, normalizedOpt)
            if (catKey !== null) {
              optionCategoryKeyByOptionKey.set(optKey, catKey)
            }
          }
        }
      }
    }

    const normalizedCat: NormalizedTreeCategory = {
      index: catIndex,
      key: catKey,
      hasValidKey: hasValidCatKey,
      renderKey: `cat-${catIndex}-${buildKeyTag(catKey)}`,
      label: catLabel,
      disabled: catDisabled,
      ownDisabled: ownCatDisabled,
      badge: rawCat.badge,
      dot: Boolean(rawCat.dot),
      raw: rawCat,
      children: childrenList
    }
    categories.push(normalizedCat)

    if (catKey !== null) {
      if (categoryByKey.has(catKey)) {
        duplicateCategoryKeySet.add(catKey)
      } else {
        categoryByKey.set(catKey, normalizedCat)
      }
    }
  }

  return {
    categories,
    categoryByKey,
    optionByKey,
    optionCategoryKeyByOptionKey,
    duplicateCategoryKeys: Array.from(duplicateCategoryKeySet),
    duplicateOptionKeys: Array.from(duplicateOptionKeySet)
  }
}

/**
 * 将外部 modelValue 规范化为去重后的有效 key 数组（保留首次出现顺序，严格区分 0、'0' 与 ''）。
 */
export function normalizeSelectedKeys(modelValue: TreeSelectModelValue, multiple: boolean): TreeSelectKey[] {
  if (multiple) {
    if (!Array.isArray(modelValue)) return []
    const result: TreeSelectKey[] = []
    const seen = new Set<TreeSelectKey>()
    for (let i = 0; i < modelValue.length; i++) {
      const item = modelValue[i]
      if (isValidTreeSelectKey(item) && !seen.has(item)) {
        seen.add(item)
        result.push(item)
      }
    }
    return result
  }

  if (isValidTreeSelectKey(modelValue)) {
    return [modelValue]
  }
  return []
}

/**
 * 解析当前应激活的左侧分类：
 * - 受控模式（controlledActiveCategory !== undefined）：严格按传入值匹配，未命中返回 null；
 * - 非受控模式（controlledActiveCategory === undefined）：
 *   1. 若内部激活 key 在当前树中仍存在，沿用之；
 *   2. 否则定位到第一个已选中选项所属的分类；
 *   3. 否则选择第一个未禁用的分类；
 *   4. 若全部禁用则退回第一个分类。
 */
export function resolveActiveCategory(
  tree: NormalizedTreeData,
  controlledActiveCategory: TreeSelectKey | undefined,
  internalActiveCategory: TreeSelectKey | undefined,
  selectedKeys: readonly TreeSelectKey[]
): NormalizedTreeCategory | null {
  if (tree.categories.length === 0) return null

  if (controlledActiveCategory !== undefined) {
    if (!isValidTreeSelectKey(controlledActiveCategory)) return null
    return tree.categoryByKey.get(controlledActiveCategory) ?? null
  }

  if (internalActiveCategory !== undefined && isValidTreeSelectKey(internalActiveCategory)) {
    const matched = tree.categoryByKey.get(internalActiveCategory)
    if (matched) return matched
  }

  for (let i = 0; i < selectedKeys.length; i++) {
    const key = selectedKeys[i]
    if (key === undefined) continue
    const catKey = tree.optionCategoryKeyByOptionKey.get(key)
    if (catKey !== undefined) {
      const matched = tree.categoryByKey.get(catKey)
      if (matched) return matched
    }
  }

  const firstEnabled = tree.categories.find((cat) => !cat.ownDisabled)
  return firstEnabled ?? tree.categories[0] ?? null
}

/**
 * 统计单个分类内已选中的不重复选项 key 数量。
 */
export function countSelectedInCategory(category: NormalizedTreeCategory, selectedKeySet: ReadonlySet<TreeSelectKey>): number {
  if (selectedKeySet.size === 0 || category.children.length === 0) return 0
  const matched = new Set<TreeSelectKey>()
  for (let i = 0; i < category.children.length; i++) {
    const child = category.children[i]
    if (child && child.key !== null && selectedKeySet.has(child.key)) {
      matched.add(child.key)
    }
  }
  return matched.size
}

/**
 * 按 selectedKeys 顺序解析当前树中匹配到的原始选项对象列表。
 */
export function resolveSelectedOptions(tree: NormalizedTreeData, selectedKeys: readonly TreeSelectKey[]): TreeSelectOption[] {
  const result: TreeSelectOption[] = []
  for (let i = 0; i < selectedKeys.length; i++) {
    const key = selectedKeys[i]
    if (key === undefined) continue
    const matched = tree.optionByKey.get(key)
    if (matched) {
      result.push(matched.raw)
    }
  }
  return result
}

/**
 * 执行一次右侧选项点击的选择计算（纯函数，不修改外部输入）。
 */
export function selectOption(
  tree: NormalizedTreeData,
  currentModelValue: TreeSelectModelValue,
  multiple: boolean,
  max: number,
  option: NormalizedTreeOption,
  category: NormalizedTreeCategory
): SelectOptionOutcome {
  const currentKeys = normalizeSelectedKeys(currentModelValue, multiple)
  const currentSet = new Set<TreeSelectKey>(currentKeys)

  if (option.disabled || category.disabled || !option.hasValidKey || option.key === null) {
    return {
      changed: false,
      clicked: false,
      limitExceeded: false,
      nextValue: currentModelValue,
      selected: option.key !== null && currentSet.has(option.key),
      selectedOptions: resolveSelectedOptions(tree, currentKeys)
    }
  }

  const targetKey = option.key

  if (!multiple) {
    const alreadySelected = currentSet.has(targetKey)
    const nextKeys: TreeSelectKey[] = [targetKey]
    return {
      changed: !alreadySelected,
      clicked: true,
      limitExceeded: false,
      nextValue: targetKey,
      selected: true,
      selectedOptions: resolveSelectedOptions(tree, nextKeys)
    }
  }

  if (currentSet.has(targetKey)) {
    const nextKeys = currentKeys.filter((item) => item !== targetKey)
    return {
      changed: true,
      clicked: true,
      limitExceeded: false,
      nextValue: nextKeys,
      selected: false,
      selectedOptions: resolveSelectedOptions(tree, nextKeys)
    }
  }

  const hasMaxLimit = typeof max === 'number' && Number.isFinite(max) && max > 0
  const effectiveMax = hasMaxLimit ? Math.floor(max) : 0
  if (hasMaxLimit && currentKeys.length >= effectiveMax) {
    return {
      changed: false,
      clicked: true,
      limitExceeded: true,
      nextValue: currentKeys,
      selected: false,
      selectedOptions: resolveSelectedOptions(tree, currentKeys)
    }
  }

  const nextKeys = [...currentKeys, targetKey]
  return {
    changed: true,
    clicked: true,
    limitExceeded: false,
    nextValue: nextKeys,
    selected: true,
    selectedOptions: resolveSelectedOptions(tree, nextKeys)
  }
}
