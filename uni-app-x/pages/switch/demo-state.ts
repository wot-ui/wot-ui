import { ref, type Ref } from 'vue'
import type { Dialog } from '../../uni_modules/wot-ui-x/components/wd-dialog'
import type { SwitchBeforeChange, SwitchValue } from '../../uni_modules/wot-ui-x/components/wd-switch/types'

/**
 * Switch 演示页状态。
 * before-change 沿用旧页 `useDialog().confirm()`：确认 resolve true，取消/关闭 resolve false。
 */

/** 一次 change 事件的内存记录，替代旧 Demo 的 console.log。 */
export interface SwitchChangeRecord {
  source: string
  value: SwitchValue
}

/** 演示页状态与事件记录。 */
export interface SwitchDemo {
  checked1: Ref<boolean>
  checked2: Ref<string>
  checked3: Ref<boolean>
  checked4: Ref<boolean>
  checked5: Ref<boolean>
  checked6: Ref<boolean>
  checked7: Ref<boolean>
  checked8: Ref<boolean>
  checked9: Ref<boolean>
  checked10: Ref<boolean>
  checked11: Ref<boolean>
  checked12: Ref<boolean>
  checked13: Ref<boolean>
  changes: Ref<SwitchChangeRecord[]>
  beforeChange: SwitchBeforeChange
  handleChange1: (payload: { value: SwitchValue }) => void
  handleChange2: (payload: { value: SwitchValue }) => void
  handleChange3: (payload: { value: SwitchValue }) => void
  handleChange5: (payload: { value: SwitchValue }) => void
}

/**
 * 初值与旧 src/subPages/switch/Index.vue 逐一对应，含共享的 checked4/checked9/checked10。
 * dialog 由页面在 setup 中通过 useDialog() 注入，测试可替换为同形状的确认实现。
 */
export function createSwitchDemo(dialog: Pick<Dialog, 'confirm'>): SwitchDemo {
  const checked1 = ref(true)
  const checked2 = ref('上班')
  const checked3 = ref(true)
  const checked4 = ref(true)
  const checked5 = ref(true)
  const checked6 = ref(false)
  const checked7 = ref(false)
  const checked8 = ref(true)
  const checked9 = ref(true)
  const checked10 = ref(false)
  const checked11 = ref(false)
  const checked12 = ref(false)
  const checked13 = ref(false)
  const changes = ref<SwitchChangeRecord[]>([])

  function recorder(source: string) {
    return (payload: { value: SwitchValue }) => {
      changes.value.push({ source, value: payload.value })
    }
  }

  return {
    checked1,
    checked2,
    checked3,
    checked4,
    checked5,
    checked6,
    checked7,
    checked8,
    checked9,
    checked10,
    checked11,
    checked12,
    checked13,
    changes,
    beforeChange: () =>
      dialog
        .confirm('是否切换开关')
        .then(() => true)
        .catch(() => false),
    handleChange1: recorder('checked1'),
    handleChange2: recorder('checked2'),
    handleChange3: recorder('checked3'),
    handleChange5: recorder('checked7')
  }
}
