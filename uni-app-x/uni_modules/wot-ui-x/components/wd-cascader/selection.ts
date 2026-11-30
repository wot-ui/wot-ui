import { computed, ref, shallowRef } from 'vue'
import type { CascaderConfirmPayload, CascaderOption, CascaderProps, CascaderTab } from './types'

type Value = string | number
/** 只克隆树结构；异步缓存不回写调用方 options。 */
export function cloneCascaderOptions(options: CascaderOption[], childrenKey: string): CascaderOption[] {
  return options.map((option) => {
    const copy = { ...option }
    if (Array.isArray(option[childrenKey])) copy[childrenKey] = cloneCascaderOptions(option[childrenKey], childrenKey)
    return copy
  })
}

/** 静态单值按旧版 DFS 恢复；显式 0 是合法值。 */
export function findCascaderPath(options: CascaderOption[], value: Value, valueKey: string, childrenKey: string): CascaderOption[] | null {
  for (const option of options) {
    if (option[valueKey] === value) return [option]
    const children = option[childrenKey]
    if (Array.isArray(children)) {
      const path = findCascaderPath(children, value, valueKey, childrenKey)
      if (path) return [option, ...path]
    }
  }
  return null
}

/** 级联选择状态。每次意图改变使旧加载/校验失效；不依赖组件实例或平台私有树。 */
export function createCascaderSelection(props: CascaderProps, confirm: (payload: CascaderConfirmPayload) => void) {
  const tabs = shallowRef<CascaderTab[]>([])
  const activeTab = ref(0)
  const loadingTabs = shallowRef<number[]>([])
  const restoring = ref(false)
  const confirming = ref(false)
  let tree: CascaderOption[] = []
  let epoch = 0
  let disposed = false
  let suspended = false
  const selectedOptions = computed(() => tabs.value.flatMap((tab) => (tab.selectedOption ? [tab.selectedOption] : [])))
  const canConfirm = computed(() => !restoring.value && !confirming.value && !suspended && !disposed)
  const valid = (request: number) => !disposed && !suspended && request === epoch

  function cancel() {
    epoch++
    loadingTabs.value = []
    restoring.value = false
    confirming.value = false
  }
  function setActive(index: number) {
    activeTab.value = Math.max(0, Math.min(index, tabs.value.length - 1))
  }
  function pathValues(): Value[] {
    if (Array.isArray(props.modelValue)) return [...props.modelValue]
    return props.modelValue != null && props.modelValue !== '' ? [props.modelValue] : []
  }
  function childrenOf(option: CascaderOption): CascaderOption[] | null {
    const children = option[props.childrenKey]
    return Array.isArray(children) ? children : null
  }
  function buildStatic(path: CascaderOption[]) {
    const result: CascaderTab[] = []
    for (let options = tree, level = 0; options.length; level++) {
      const selectedOption = path[level] || null
      result.push({ options, selectedOption })
      options = selectedOption ? childrenOf(selectedOption) || [] : []
    }
    tabs.value = result
    setActive(result.length - 1)
  }
  function load(parent: CascaderOption | null, level: number, request: number, done: (children: CascaderOption[]) => void) {
    const loader = props.lazyLoad
    if (!loader || !valid(request)) return
    loadingTabs.value = [...loadingTabs.value.filter((index) => index !== level), level]
    let settled = false
    try {
      loader(parent, level, (children) => {
        if (settled || !valid(request)) return
        settled = true
        loadingTabs.value = loadingTabs.value.filter((index) => index !== level)
        const options = cloneCascaderOptions(Array.isArray(children) ? children : [], props.childrenKey)
        if (parent) parent[props.childrenKey] = options
        else tree = options
        done(options)
      })
    } catch (error) {
      if (!settled && valid(request)) {
        settled = true
        loadingTabs.value = loadingTabs.value.filter((index) => index !== level)
        restoring.value = false
        console.warn('[wot-ui-x] Cascader lazyLoad 执行失败。', error)
      }
    }
  }
  function restore(path: Value[], request: number) {
    restoring.value = true
    tabs.value = []
    function level(index: number, parent: CascaderOption | null) {
      if (!valid(request)) return
      const cached = parent ? childrenOf(parent) : tree.length ? tree : null
      function accept(options: CascaderOption[]) {
        if (!valid(request)) return
        if (!options.length) {
          tabs.value = tabs.value.slice(0, index)
          setActive(index - 1)
          restoring.value = false
          return
        }
        const selectedOption = options.find((option) => option[props.valueKey] === path[index]) || null
        tabs.value = [...tabs.value.slice(0, index), { options, selectedOption }]
        setActive(index)
        if (!selectedOption || index === path.length - 1 || selectedOption[props.isLeafKey] === true) {
          restoring.value = false
          return
        }
        level(index + 1, selectedOption)
      }
      if (cached !== null) accept(cached)
      else {
        tabs.value = [...tabs.value.slice(0, index), { options: [], selectedOption: null }]
        setActive(index)
        load(parent, index, request, accept)
      }
    }
    level(0, null)
  }
  /** 外部模型、键或数据变动时由宿主调用；closed 状态不启动新的网络请求。 */
  function reset(replaceOptions = false, allowLoad = true) {
    if (disposed) return
    cancel()
    if (replaceOptions) tree = cloneCascaderOptions(props.options, props.childrenKey)
    const values = pathValues()
    const path = values.length ? findCascaderPath(tree, values[values.length - 1], props.valueKey, props.childrenKey) : null
    if (!props.lazyLoad || path) {
      buildStatic(path || [])
      return
    }
    buildStatic([])
    if (!allowLoad || suspended || disposed) return
    if (values.length) restore(values, epoch)
    else if (!tree.length) {
      tabs.value = [{ options: [], selectedOption: null }]
      load(null, 0, epoch, (options) => {
        tabs.value = [{ options, selectedOption: null }]
        setActive(0)
      })
    }
  }
  function finish() {
    if (disposed || suspended || !canConfirm.value) return
    const request = epoch
    const options = [...selectedOptions.value]
    const values = options.map((option) => option[props.valueKey]).filter((value) => value != null) as Value[]
    const leaf = values.length ? values[values.length - 1] : ''
    const payload = { value: props.lazyLoad ? values : leaf, selectedOptions: options }
    function commit(allowed: boolean) {
      if (!valid(request)) return
      confirming.value = false
      if (allowed) {
        cancel()
        confirm(payload)
      }
    }
    confirming.value = true
    try {
      const result = props.beforeConfirm ? props.beforeConfirm(leaf, options) : true
      if (result && typeof (result as Promise<boolean>).then === 'function') {
        Promise.resolve(result).then(commit, () => {
          if (valid(request)) confirming.value = false
        })
      } else commit(Boolean(result))
    } catch (error) {
      if (valid(request)) confirming.value = false
      console.warn('[wot-ui-x] Cascader beforeConfirm 执行失败。', error)
    }
  }
  function choose(tabIndex: number, index: number) {
    if (disposed || suspended || loadingTabs.value.includes(tabIndex)) return
    const tab = tabs.value[tabIndex]
    const item = tab?.options[index]
    if (!item || item.disabled) return
    cancel()
    const request = epoch
    const previous = tab.selectedOption
    setActive(tabIndex)
    if (props.checkStrictly && previous?.[props.valueKey] === item[props.valueKey]) {
      tabs.value = [...tabs.value.slice(0, tabIndex), { ...tab, selectedOption: null }]
      return
    }
    tabs.value = [...tabs.value.slice(0, tabIndex), { ...tab, selectedOption: item }]
    if (item[props.isLeafKey] === true) {
      finish()
      return
    }
    function accept(children: CascaderOption[]) {
      if (!valid(request)) return
      if (children.length) {
        tabs.value = [...tabs.value.slice(0, tabIndex + 1), { options: children, selectedOption: null }]
        setActive(tabIndex + 1)
      } else {
        tabs.value = tabs.value.slice(0, tabIndex + 1)
        setActive(tabIndex)
        finish()
      }
    }
    const children = childrenOf(item)
    if (children !== null || !props.lazyLoad) accept(children || [])
    else {
      tabs.value = [...tabs.value, { options: [], selectedOption: null }]
      setActive(tabIndex + 1)
      load(item, tabIndex + 1, request, accept)
    }
  }
  function suspend() {
    suspended = true
    cancel()
  }
  function resume() {
    suspended = false
  }
  function dispose() {
    disposed = true
    cancel()
    tree = []
    tabs.value = []
    activeTab.value = 0
    void selectedOptions.value
  }
  return {
    tabs,
    activeTab,
    loadingTabs,
    restoring,
    confirming,
    canConfirm,
    selectedOptions,
    choose,
    finish,
    reset,
    cancel,
    setActive,
    suspend,
    resume,
    dispose
  }
}
