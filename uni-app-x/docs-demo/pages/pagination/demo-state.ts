import { ref, type Ref } from 'vue'
import { resolveTotalPage } from '../../uni_modules/wot-ui-x/components/wd-pagination/total-page'
import type { PaginationChangePayload } from '../../uni_modules/wot-ui-x/components/wd-pagination/types'

/** 旧 Demo 的七个分页页数初值全部为 1；总数与 page-size 与旧页面逐项一致。 */
export interface PaginationDemoChange {
  source: string
  value: number
}

export interface PaginationDemo {
  page1: Ref<number>
  total1: Ref<number>
  page2: Ref<number>
  total2: Ref<number>
  page3: Ref<number>
  total3: Ref<number>
  pageSize3: Ref<number>
  page4: Ref<number>
  total4: Ref<number>
  page5: Ref<number>
  total5: Ref<number>
  page6: Ref<number>
  total6: Ref<number>
  page7: Ref<number>
  total7: Ref<number>
  changes: PaginationDemoChange[]
  handleChange1: (payload: PaginationChangePayload) => void
  handleChange2: (payload: PaginationChangePayload) => void
  handleChange3: (payload: PaginationChangePayload) => void
  handleChange4: (payload: PaginationChangePayload) => void
  handleChange5: (payload: PaginationChangePayload) => void
  handleChange6: (payload: PaginationChangePayload) => void
  handleChange7: (payload: PaginationChangePayload) => void
  prevPage7: () => void
  nextPage7: () => void
}

/** 自定义 message 插槽文案：旧 i18n `dang-qian-di-page7-ye-gong-total-tiao-shu-ju` 的 zh-CN 结果。 */
export function formatCustomMessage(page: number, total: number): string {
  return `当前第${page}页，共${total}条数据`
}

/**
 * 复刻旧 `src/subPages/pagination/Index.vue` 的初值与七个 change 回调。
 * 旧回调只 `console.log(value)`；这里改成记录到内存数组，页面不再输出控制台日志。
 * 回调本身不修改页数：页码由父级 `v-model` 接收 `update:modelValue` 后更新。
 */
export function createPaginationDemo(): PaginationDemo {
  const page1 = ref<number>(1)
  const total1 = ref<number>(190)
  const page2 = ref<number>(1)
  const total2 = ref<number>(19)
  const page3 = ref<number>(1)
  const total3 = ref<number>(160)
  const pageSize3 = ref<number>(20)
  const page4 = ref<number>(1)
  const total4 = ref<number>(190)
  const page5 = ref<number>(1)
  const total5 = ref<number>(190)
  const page6 = ref<number>(1)
  const total6 = ref<number>(190)
  const page7 = ref<number>(1)
  const total7 = ref<number>(190)
  const changes: PaginationDemoChange[] = []

  const record = (source: string) => (payload: PaginationChangePayload) => {
    changes.push({ source, value: payload.value })
  }

  const totalPageNum7 = resolveTotalPage({ total: total7.value, totalPage: 1, pageSize: 10 })

  return {
    page1,
    total1,
    page2,
    total2,
    page3,
    total3,
    pageSize3,
    page4,
    total4,
    page5,
    total5,
    page6,
    total6,
    page7,
    total7,
    changes,
    handleChange1: record('page1'),
    handleChange2: record('page2'),
    handleChange3: record('page3'),
    handleChange4: record('page4'),
    handleChange5: record('page5'),
    handleChange6: record('page6'),
    handleChange7: record('page7'),
    // 自定义插槽按钮沿用旧页面“直接改 v-model”的写法，不伪造组件 change 事件；
    // disabled 已在边界挡住点击，这里再守一层，避免越界值。
    prevPage7: () => {
      if (page7.value > 1) page7.value -= 1
    },
    nextPage7: () => {
      if (page7.value < totalPageNum7) page7.value += 1
    }
  }
}
