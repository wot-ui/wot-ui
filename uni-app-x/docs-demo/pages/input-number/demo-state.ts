import { ref, type Ref } from 'vue'
import type { InputNumberBeforeChange } from '../../uni_modules/wot-ui-x/components/wd-input-number/types'

/** 旧 Demo 异步变更的固定等待时间：500ms。 */
export const INPUT_NUMBER_ASYNC_DELAY = 500

/** 旧 Demo 中所有计数器共用的 change 记录；旧版只 console.log，这里改为内存记录供页面测试。 */
export interface InputNumberChangeRecord {
  value: number | string
}

export interface InputNumberDemo {
  themeDefault: Ref<string | number>
  themePrimary: Ref<string | number>
  themeOutlineSplit: Ref<string | number>
  themeOutline: Ref<string | number>
  disabled: Ref<string | number>
  disableInput: Ref<string | number>
  disableMinusDefault: Ref<string | number>
  disableMinusPrimary: Ref<string | number>
  disablePlusDefault: Ref<string | number>
  disablePlusPrimary: Ref<string | number>
  roundDefault: Ref<string | number>
  roundPrimary: Ref<string | number>
  roundOutlineSplit: Ref<string | number>
  roundOutline: Ref<string | number>
  step: Ref<string | number>
  range: Ref<string | number>
  precision: Ref<string | number>
  stepStrict: Ref<string | number>
  strictBounds: Ref<string | number>
  inputWidth: Ref<string | number>
  withoutInput: Ref<string | number>
  allowNull: Ref<string | number>
  tempEmpty: Ref<string | number>
  adjustPosition: Ref<string | number>
  immediate: Ref<string | number>
  notImmediate: Ref<string | number>
  updateOnInit: Ref<string | number>
  noUpdateOnInit: Ref<string | number>
  asyncChange: Ref<string | number>
  longPress: Ref<string | number>
  changes: InputNumberChangeRecord[]
  asyncStatus: Ref<string>
  beforeChange: InputNumberBeforeChange
  handleChange: (payload: { value: number | string }) => void
  dispose: () => void
}

/**
 * 复刻旧 `src/subPages/inputNumber/Index.vue` 的初值与回调。
 * 初值逐项与旧页一致：基础/圆角大部分为 1，disabled 为 2，precision 为字符串 '1.2'，
 * strictBounds 为 4，allowNull 为 ''；range 仍从 1 开始，交给组件初始化修正到 3。
 */
export function createInputNumberDemo(): InputNumberDemo {
  const changes: InputNumberChangeRecord[] = []
  const asyncStatus = ref('')
  let asyncVersion = 0
  const timers = new Set<ReturnType<typeof setTimeout>>()

  const beforeChange: InputNumberBeforeChange = (value) => {
    // 旧版用 Toast 展示“正在更新到{value}”；x 没有 Toast，改成页面局部状态文案。
    const current = ++asyncVersion
    asyncStatus.value = `正在更新到${value}`
    return new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => {
        timers.delete(timer)
        if (current === asyncVersion) asyncStatus.value = ''
        resolve(true)
      }, INPUT_NUMBER_ASYNC_DELAY)
      timers.add(timer)
    })
  }

  function handleChange(payload: { value: number | string }) {
    changes.push({ value: payload.value })
  }

  function dispose() {
    for (const timer of timers) clearTimeout(timer)
    timers.clear()
    asyncVersion++
    asyncStatus.value = ''
  }

  return {
    themeDefault: ref<string | number>(1),
    themePrimary: ref<string | number>(1),
    themeOutlineSplit: ref<string | number>(1),
    themeOutline: ref<string | number>(1),
    disabled: ref<string | number>(2),
    disableInput: ref<string | number>(1),
    disableMinusDefault: ref<string | number>(1),
    disableMinusPrimary: ref<string | number>(1),
    disablePlusDefault: ref<string | number>(1),
    disablePlusPrimary: ref<string | number>(1),
    roundDefault: ref<string | number>(1),
    roundPrimary: ref<string | number>(1),
    roundOutlineSplit: ref<string | number>(1),
    roundOutline: ref<string | number>(1),
    step: ref<string | number>(1),
    range: ref<string | number>(1),
    precision: ref<string | number>('1.2'),
    stepStrict: ref<string | number>(1),
    strictBounds: ref<string | number>(4),
    inputWidth: ref<string | number>(2),
    withoutInput: ref<string | number>(1),
    allowNull: ref<string | number>(''),
    tempEmpty: ref<string | number>(1),
    adjustPosition: ref<string | number>(1),
    immediate: ref<string | number>(1),
    notImmediate: ref<string | number>(1),
    updateOnInit: ref<string | number>(1),
    noUpdateOnInit: ref<string | number>(1),
    asyncChange: ref<string | number>(1),
    longPress: ref<string | number>(1),
    changes,
    asyncStatus,
    beforeChange,
    handleChange,
    dispose
  }
}
