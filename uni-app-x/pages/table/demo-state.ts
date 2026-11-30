import { computed, ref } from 'vue'
import type { SpanMethodParams, TableSortColumn } from '../../uni_modules/wot-ui-x/components/wd-table/types'

export interface TableData {
  name: string
  school: string
  major: string
  gender: string
  graduation: string
  grade: number
  compare: string
  hobby: string
}

const names = ['关羽', '刘备', '赵云', '赵云', '孔明', '赵云', '关羽', '刘备', '赵云', '孔明', '赵云', '关羽', '刘备', '赵云', '孔明']
const schools = [
  '武汉市阳逻绿豆学院',
  '武汉市阳逻编织学院',
  '武汉市阳逻妇幼保健学院',
  '武汉市阳逻妇幼保健学院',
  '武汉市阳逻卧龙学院',
  '武汉市阳逻妇幼保健学院',
  '武汉市阳逻绿豆学院',
  '武汉市阳逻编织学院',
  '武汉市阳逻妇幼保健学院',
  '武汉市阳逻卧龙学院',
  '武汉市阳逻妇幼保健学院',
  '武汉市阳逻绿豆学院',
  '武汉市阳逻编织学院',
  '武汉市阳逻妇幼保健学院',
  '武汉市阳逻卧龙学院'
]
const grades = [66, 68, 91, 91, 99, 36, 66, 68, 91, 99, 36, 66, 68, 91, 99]
const compares = ['48%', '21%', '12%', '12%', '18%', '48%', '48%', '21%', '12%', '18%', '48%', '48%', '21%', '12%', '18%']
const hobbies = ['颜良文丑，以吾观之，如土鸡瓦犬耳。', '我得空明，如鱼得水也', '子龙，子龙，世无双', '兴汉讨贼，克复中原']

/** 逐项对应旧 src/subPages/table/Index.vue 的 15 条数据与中文文案。 */
export function createRows(): TableData[] {
  return names.map((name, index) => ({
    name,
    school: schools[index],
    major: '计算机科学与技术专业',
    gender: '男',
    graduation: '2022年1月12日',
    grade: grades[index],
    compare: compares[index],
    hobby:
      hobbies[
        index === 4 || index === 9 || index === 14
          ? 3
          : index === 0 || index === 6 || index === 11
          ? 0
          : index === 1 || index === 7 || index === 12
          ? 1
          : 2
      ]
  }))
}

/** 每次进入示例页创建自己的数据，排序不会改变其他示例的初始状态。 */
export function useTableDemoData() {
  const dataList = ref<TableData[]>(createRows())
  const spanData = computed(() => dataList.value.slice(0, 5))

  function handleSort(_column: TableSortColumn) {
    dataList.value = dataList.value.reverse()
  }

  function handleRowClick({ rowIndex }: { rowIndex: number }) {
    console.log(rowIndex)
  }

  return { dataList, spanData, handleSort, handleRowClick }
}

/** 第一行跨两列，第三、四行姓名列跨两行。 */
export function handleSpan({ rowIndex, columnIndex }: SpanMethodParams) {
  if (rowIndex === 0 && columnIndex === 0) return { rowspan: 1, colspan: 2 }
  if (rowIndex === 0 && columnIndex === 1) return { rowspan: 0, colspan: 0 }
  if (rowIndex === 2 && columnIndex === 0) return { rowspan: 2, colspan: 1 }
  if (rowIndex === 3 && columnIndex === 0) return { rowspan: 0, colspan: 0 }
}

/** 非固定列区域合并两行，第四行求学之所与专业跨列。 */
export function handleFixedSpan({ rowIndex, columnIndex }: SpanMethodParams) {
  if (rowIndex === 1 && columnIndex === 1) return { rowspan: 2, colspan: 1 }
  if (rowIndex === 2 && columnIndex === 1) return { rowspan: 0, colspan: 0 }
  if (rowIndex === 3 && columnIndex === 3) return { rowspan: 1, colspan: 2 }
  if (rowIndex === 3 && columnIndex === 4) return { rowspan: 0, colspan: 0 }
}

/** 固定表头 + 合并：同校两行合并、同专业两行合并。 */
export function handleHeaderSpan({ rowIndex, columnIndex }: SpanMethodParams) {
  if (rowIndex === 0 && columnIndex === 2) return { rowspan: 2, colspan: 1 }
  if (rowIndex === 1 && columnIndex === 2) return { rowspan: 0, colspan: 0 }
  if (rowIndex === 4 && columnIndex === 3) return { rowspan: 2, colspan: 1 }
  if (rowIndex === 5 && columnIndex === 3) return { rowspan: 0, colspan: 0 }
}

/** 自定义列模板 + 合并。 */
export function handleCustomSpan({ rowIndex, columnIndex }: SpanMethodParams) {
  if (rowIndex === 0 && columnIndex === 0) return { rowspan: 2, colspan: 1 }
  if (rowIndex === 1 && columnIndex === 0) return { rowspan: 0, colspan: 0 }
  if (rowIndex === 3 && columnIndex === 2) return { rowspan: 1, colspan: 2 }
  if (rowIndex === 3 && columnIndex === 3) return { rowspan: 0, colspan: 0 }
}
