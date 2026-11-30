import { it, expect } from 'vitest'
import { ref } from 'vue'
import { useMediaWindow } from '../uni_modules/wot-ui-x/composables/use-media-window'
it('keeps a fully loaded set and detaches irrelevant current updates', () => {
  const keys = ref([1, 2, 3]),
    current = ref(0)
  let reads = 0
  const set = useMediaWindow(
    () => keys.value,
    () => {
      reads++
      return current.value
    },
    () => 1,
    () => true,
    () => true
  )
  const first = set.value
  current.value = 1
  expect(set.value).toBe(first)
  const before = reads
  current.value = 2
  expect(set.value).toBe(first)
  expect(reads).toBe(before)
})
it('detects in-place replacement after full loading and removes old identities', () => {
  const keys = ref([1, 2, 3]),
    current = ref(0)
  const set = useMediaWindow(
    () => keys.value,
    () => current.value,
    () => 1,
    () => true,
    () => true
  )
  const old = set.value
  current.value = 1
  void set.value
  keys.value[1] = 4
  expect([...set.value].sort()).toEqual([1, 3, 4])
  expect(set.value).not.toBe(old)
})
it('keeps equal partial membership without hiding later newly visited items', () => {
  const keys = ref([1, 2, 3, 4, 5]),
    current = ref(0),
    count = ref(1)
  const set = useMediaWindow(
    () => keys.value,
    () => current.value,
    () => count.value,
    () => true,
    () => true
  )
  const first = set.value
  count.value = 1
  expect(set.value).toBe(first)
  current.value = 2
  expect([...set.value].sort()).toEqual([1, 2, 3, 4, 5])
  expect(set.value).not.toBe(first)
})
