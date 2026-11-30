import { describe, expect, it } from 'vitest'
import { computed, effectScope, ref } from 'vue'
import { useResolvedStyleProperty } from '../uni_modules/wot-ui-x/styles/use-resolved-style'

describe('原生属性最终 CSS 读值', () => {
  it('作用域销毁后忽略在途读取结果', () => {
    const scope = effectScope()
    const bridge = scope.run(() =>
      useResolvedStyleProperty(
        'color',
        computed(() => 'revision'),
        computed(() => '#123456'),
        computed(() => true)
      )
    )!
    bridge.onResolved({ color: '#abcdef' }, 'revision')
    expect(bridge.value.value).toBe('#abcdef')
    scope.stop()
    bridge.onResolved({ color: '#654321' }, 'revision')
    expect(bridge.value.value).toBe('#abcdef')
  })
  it('SCSS 开关独立于表达式格式，并拒绝旧版本或未标记回调', () => {
    const scope = effectScope()
    try {
      scope.run(() => {
        const revision = ref('normal:1'),
          enabled = ref(true),
          fallback = ref('#123456')
        const bridge = useResolvedStyleProperty(
          'color',
          computed(() => revision.value),
          computed(() => fallback.value),
          computed(() => enabled.value)
        )
        expect(bridge.enabled.value).toBe(true)
        bridge.onResolved({ color: '#abcdef' })
        expect(bridge.value.value).toBe('#123456')
        bridge.onResolved({ color: '#abcdef' }, 'normal:1')
        expect(bridge.value.value).toBe('#abcdef')
        revision.value = 'disabled:2'
        fallback.value = '#654321'
        bridge.onResolved({ color: '#old' }, 'normal:1')
        expect(bridge.value.value).toBe('#654321')
        bridge.onResolved({ color: '#abcdef' }, 'disabled:2')
        expect(bridge.value.value).toBe('#abcdef')
        enabled.value = false
        bridge.onResolved({ color: '#old' }, 'disabled:2')
        expect(bridge.value.value).toBe('#654321')
        enabled.value = true
        expect(bridge.value.value).toBe('#654321')
      })
    } finally {
      scope.stop()
    }
  })
  it('表达式变动后先使用本次具体回退，最终值相同也可重新关联；撤销时不沿用旧读值', () => {
    const scope = effectScope()
    try {
      scope.run(() => {
        const expression = ref('var(--wot-input-inner-placeholder-color, #123456)')
        const fallback = ref('#123456')
        const bridge = useResolvedStyleProperty(
          'color',
          computed(() => expression.value),
          computed(() => fallback.value)
        )
        expect(bridge.enabled.value).toBe(true)
        expect(bridge.value.value).toBe('#123456')
        bridge.onResolved({ color: 'rgb(90, 100, 110)' })
        expect(bridge.value.value).toBe('rgb(90, 100, 110)')
        fallback.value = '#654321'
        expression.value = 'var(--wot-input-inner-placeholder-color, #654321)'
        expect(bridge.value.value).toBe('#654321')
        bridge.onResolved({ color: 'rgb(90, 100, 110)' })
        expect(bridge.value.value).toBe('rgb(90, 100, 110)')
        expression.value = '#654321'
        expect(bridge.enabled.value).toBe(false)
        expect(bridge.value.value).toBe('#654321')
        expression.value = 'var(--wot-input-inner-placeholder-color, #654321)'
        expect(bridge.value.value).toBe('#654321')
        bridge.onResolved({})
        expect(bridge.value.value).toBe('#654321')
      })
    } finally {
      scope.stop()
    }
  })
})
