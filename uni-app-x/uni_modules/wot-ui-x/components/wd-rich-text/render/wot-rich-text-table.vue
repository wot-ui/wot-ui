<template>
  <scroll-view direction="horizontal" class="wd-rich-text__scroll" :show-scrollbar="false">
    <view :id="rootDomId" class="wd-rich-text__table" :style="tableStyle">
      <view
        v-for="(caption, captionIndex) in props.node.table.captions"
        :id="captionDomId(captionIndex)"
        :key="caption.id"
        class="wd-rich-text__caption"
        :style="caption.style"
      >
        <wot-rich-text-node v-for="child in caption.children" :key="child.id" :node="child" />
      </view>
      <view v-for="row in rows" :id="rowDomId(row.index)" :key="row.key" class="wd-rich-text__table-row">
        <template v-for="slot in row.slots" :key="slot.key">
          <view v-if="slot.kind === 'spacer'" class="wd-rich-text__table-spacer" :style="slot.widthStyle" />
          <view
            v-else-if="slot.kind === 'placeholder'"
            :id="slotDomId(slot.cell!.id)"
            class="wd-rich-text__table-cell"
            :style="placeholderStyle(slot)"
          >
            <template v-if="!spanRects[slot.cell!.id]">
              <wot-rich-text-node v-for="child in slot.cell!.children" :key="child.id" :node="child" />
            </template>
          </view>
          <view v-else :id="slotDomId(slot.cell!.id)" class="wd-rich-text__table-cell" :style="slot.style">
            <wot-rich-text-node v-for="child in slot.cell!.children" :key="child.id" :node="child" />
          </view>
        </template>
      </view>
      <view
        v-for="span in measuredSpans"
        :key="`span-${span.cell.id}`"
        class="wd-rich-text__table-cell wd-rich-text__table-cell--span"
        :style="span.style"
      >
        <wot-rich-text-node v-for="child in span.cell.children" :key="child.id" :node="child" />
      </view>
    </view>
  </scroll-view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, inject, nextTick, onBeforeUnmount, onMounted, ref, type PropType } from 'vue'
import WotRichTextNode from './wot-rich-text-node.vue'
import { measureAnchorRect } from '../anchor'
import { buildTableRows, type RichTextTableSlot } from '../table-view'
import { createRichTextDomId } from '../ids'
import { richTextContextKey, type RichTextTableNode } from '../types'

/**
 * 交互表格：逐行 flex 保持列对齐；跨行合并单元格在公开测量后绝对定位覆盖。
 * App 原生视图没有 grid，不能照搬 Web 的 grid-row / grid-column。
 */
interface TableQueryNode {
  boundingClientRect: (callback?: (rect: unknown) => void) => TableQueryNode
}
interface TableQuery {
  in?: (scope: unknown) => TableQuery
  select: (selector: string) => TableQueryNode
  exec: (callback?: (result: unknown) => void) => void
}
declare const uni: { createSelectorQuery?: () => TableQuery }

interface TableRect {
  top: number
  left: number
  width: number
  height: number
}

const props = defineProps({ node: { type: Object as PropType<RichTextTableNode>, required: true } })
const instance = getCurrentInstance()
const context = inject(richTextContextKey)
const prefix = createRichTextDomId('wd-rt-table')
const rootDomId = `${prefix}-root`
const rowDomId = (index: number) => `${prefix}-row-${index}`
const slotDomId = (cellId: string) => `${prefix}-slot-${cellId}`
const captionDomId = (index: number) => `${prefix}-caption-${index}`
const layout = computed(() => buildTableRows(props.node.table))
const rows = computed(() => layout.value.rows)
const spanCells = computed(() => layout.value.spanCells)
interface SpanRect {
  top: number
  left: number
  width: number
  height: number
}
const spanRects = ref<Record<string, SpanRect>>({})
/** 只保存测量几何，样式每次从当前节点读取，主题切换后合并单元格不会残留旧颜色。 */
const measuredSpans = computed(() =>
  spanCells.value
    .filter((cell) => !!spanRects.value[cell.id])
    .map((cell) => {
      const rect = spanRects.value[cell.id]
      return {
        cell,
        style: `${cell.style}position:absolute;top:${rect.top}px;left:${rect.left}px;width:${rect.width}px;height:${rect.height}px;box-sizing:border-box;z-index:1;`
      }
    })
)
const tableStyle = computed(() => `${props.node.table.style}display:flex;flex-direction:column;`)

function placeholderStyle(slot: RichTextTableSlot): string {
  return spanRects.value[slot.cell!.id] ? `${slot.style}opacity:0;` : slot.style
}

let disposed = false
let measureToken = 0
let measureTimer: ReturnType<typeof setTimeout> | undefined
const unregisterAnchors: (() => void)[] = []

/** td/th 与 caption 的内容 id 在表格组件自身作用域测量，不跨组件查询。 */
function registerAnchors() {
  for (const cell of props.node.table.cells) {
    if (!cell.anchorId) continue
    const domId = slotDomId(cell.id)
    const remove = context?.registerAnchor(cell.anchorId, () => measureAnchorRect(domId, instance?.proxy))
    if (remove) unregisterAnchors.push(remove)
  }
  for (const [index, caption] of props.node.table.captions.entries()) {
    const anchorId = caption.anchorId
    if (!anchorId) continue
    const domId = captionDomId(index)
    const remove = context?.registerAnchor(anchorId, () => measureAnchorRect(domId, instance?.proxy))
    if (remove) unregisterAnchors.push(remove)
  }
}

const toFinite = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null)
function readRect(raw: unknown): TableRect | null {
  if (!raw || typeof raw !== 'object') return null
  const source = raw as Record<string, unknown>
  const top = toFinite(source.top)
  const left = toFinite(source.left)
  const width = toFinite(source.width)
  const height = toFinite(source.height)
  if (top === null || left === null || width === null || height === null) return null
  return { top, left, width, height }
}

/** 一次批量查询容器、行和跨行占位；超时或缺失只影响合并单元格的定位。 */
async function measureSpans() {
  if (disposed || !spanCells.value.length) return
  const token = ++measureToken
  await nextTick()
  if (disposed || token !== measureToken) return
  if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') return
  try {
    const base = uni.createSelectorQuery()
    if (!base) return
    const scoped = instance?.proxy != null && typeof base.in === 'function' ? base.in(instance.proxy) : base
    scoped.select(`#${rootDomId}`).boundingClientRect()
    for (const row of rows.value) scoped.select(`#${rowDomId(row.index)}`).boundingClientRect()
    for (const cell of spanCells.value) scoped.select(`#${slotDomId(cell.id)}`).boundingClientRect()
    const result = await new Promise<unknown>((resolve) => {
      let finished = false
      const finish = (value: unknown) => {
        if (finished) return
        finished = true
        if (measureTimer) clearTimeout(measureTimer)
        measureTimer = undefined
        resolve(value)
      }
      measureTimer = setTimeout(() => finish(null), 500)
      scoped.exec((value) => finish(value))
    })
    if (disposed || token !== measureToken || !Array.isArray(result)) return
    const rootRect = readRect(result[0])
    if (!rootRect) return
    const rowRects = rows.value.map((_, index) => readRect(result[1 + index]))
    const slotOffset = 1 + rows.value.length
    const rects: Record<string, SpanRect> = {}
    spanCells.value.forEach((cell, index) => {
      const start = rowRects[cell.row - 1]
      const end = rowRects[cell.row + cell.rowSpan - 2]
      const slot = readRect(result[slotOffset + index])
      if (!start || !end || !slot) return
      const top = start.top - rootRect.top
      const height = end.top + end.height - start.top
      const left = slot.left - rootRect.left
      if (!Number.isFinite(top) || !Number.isFinite(height) || !Number.isFinite(left) || height <= 0) return
      rects[cell.id] = { top, left, width: slot.width, height }
    })
    spanRects.value = rects
  } catch {
    // 测量失败保持逐行回退，不伪造合并位置。
  }
}

onMounted(() => {
  registerAnchors()
  void measureSpans()
})
onBeforeUnmount(() => {
  disposed = true
  measureToken++
  if (measureTimer) clearTimeout(measureTimer)
  measureTimer = undefined
  unregisterAnchors.splice(0).forEach((remove) => remove())
})
</script>

<style lang="scss">
@use '../index.scss';
</style>
