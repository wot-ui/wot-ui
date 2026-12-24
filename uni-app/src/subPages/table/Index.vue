<template>
  <page-wraper>
    <demo-group :title="$t('zu-jian-lei-xing')">
      <demo-group-item :title="$t('jiBenYongFa')">
        <wd-table :data="dataList" :height="400" @sort-method="handleSort" @row-click="handleRowClick">
          <wd-table-column prop="name" :label="$t('xing-ming')" align="center" width="50%"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" align="center" width="50%"></wd-table-column>
        </wd-table>
      </demo-group-item>
      <demo-group-item :title="$t('gu-ding-lie')">
        <wd-table :data="dataList" :height="400" @sort-method="handleSort" @row-click="handleRowClick">
          <wd-table-column prop="name" :label="$t('xing-ming')" fixed sortable align="center"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" fixed sortable align="center"></wd-table-column>
          <wd-table-column prop="hobby" :label="$t('yi-yan-yi-bi-zhi')" sortable :width="160"></wd-table-column>
          <wd-table-column prop="school" :label="$t('qiu-xue-zhi-suo')" :width="180"></wd-table-column>
          <wd-table-column prop="major" :label="$t('zhuan-ye')"></wd-table-column>
          <wd-table-column prop="gender" :label="$t('xing-bie')"></wd-table-column>
        </wd-table>
      </demo-group-item>
      <demo-group-item :title="$t('table-fixed-right')">
        <wd-table :data="dataList" :height="400" @sort-method="handleSort" @row-click="handleRowClick">
          <wd-table-column prop="name" :label="$t('xing-ming')" fixed="left" sortable align="center" :width="90"></wd-table-column>
          <wd-table-column prop="hobby" :label="$t('yi-yan-yi-bi-zhi')" :width="160"></wd-table-column>
          <wd-table-column prop="school" :label="$t('qiu-xue-zhi-suo')" :width="180"></wd-table-column>
          <wd-table-column prop="major" :label="$t('zhuan-ye')" :width="160"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" fixed="right" sortable align="center" :width="80"></wd-table-column>
          <wd-table-column prop="action" :label="$t('table-fixed-right-action')" fixed="right" align="center" :width="80">
            <template #value="{ row }">
              <text class="page-table__action-link" @click.stop="handleActionClick(row)">{{ $t('table-fixed-right-view') }}</text>
            </template>
          </wd-table-column>
        </wd-table>
      </demo-group-item>
      <demo-group-item :title="$t('xian-shi-suo-yin')">
        <wd-table :data="dataList" :height="400" :index="{ align: 'center' }" @sort-method="handleSort">
          <wd-table-column prop="name" :label="$t('xing-ming')" sortable align="center"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" sortable align="center"></wd-table-column>
          <wd-table-column prop="hobby" :label="$t('yi-yan-yi-bi-zhi')" sortable :width="160"></wd-table-column>
          <wd-table-column prop="school" :label="$t('qiu-xue-zhi-suo')" :width="180"></wd-table-column>
          <wd-table-column prop="major" :label="$t('zhuan-ye-0')"></wd-table-column>
          <wd-table-column prop="gender" :label="$t('xing-bie')"></wd-table-column>
        </wd-table>
      </demo-group-item>
      <demo-group-item :title="$t('zi-ding-yi-lie-mo-ban')">
        <wd-table :data="dataList" :height="400" @sort-method="handleSort" @row-click="handleRowClick">
          <wd-table-column prop="name" :label="$t('xing-ming')" fixed sortable align="center"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" fixed sortable align="center">
            <template #value="{ row }">
              <view class="page-table__custom-cell">
                <text>{{ row.grade }}</text>
                <text>{{ $t('tong-bi-rowcompare', [row.compare]) }}</text>
              </view>
            </template>
          </wd-table-column>
          <wd-table-column prop="hobby" :label="$t('yi-yan-yi-bi-zhi')" sortable :width="160"></wd-table-column>
          <wd-table-column prop="school" :label="$t('qiu-xue-zhi-suo')" :width="180"></wd-table-column>
          <wd-table-column prop="major" :label="$t('zhuan-ye-1')"></wd-table-column>
          <wd-table-column prop="gender" :label="$t('xing-bie')"></wd-table-column>
          <wd-table-column prop="graduation" :label="$t('xue-cheng-shi-jian')"></wd-table-column>
        </wd-table>
      </demo-group-item>
      <demo-group-item :title="$t('he-bing-dan-yuan-ge')">
        <wd-table :data="spanData" :span-method="handleSpan" :height="400">
          <wd-table-column prop="name" :label="$t('xing-ming')" align="center"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" align="center"></wd-table-column>
          <wd-table-column prop="school" :label="$t('qiu-xue-zhi-suo')"></wd-table-column>
          <wd-table-column prop="major" :label="$t('zhuan-ye')"></wd-table-column>
        </wd-table>
      </demo-group-item>
      <demo-group-item :title="$t('he-bing-zi-ding-yi-lie')">
        <wd-table :data="spanData" :span-method="handleCustomSpan" :height="400">
          <wd-table-column prop="name" :label="$t('xing-ming')" fixed sortable align="center"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" align="center">
            <template #value="{ row }">
              <view class="page-table__custom-cell">
                <text>{{ row.grade }}</text>
                <text>{{ $t('tong-bi-rowcompare-0', [row.compare]) }}</text>
              </view>
            </template>
          </wd-table-column>
          <wd-table-column prop="hobby" :label="$t('yi-yan-yi-bi-zhi')" :width="160"></wd-table-column>
          <wd-table-column prop="school" :label="$t('qiu-xue-zhi-suo')" :width="180"></wd-table-column>
          <wd-table-column prop="major" :label="$t('zhuan-ye')"></wd-table-column>
        </wd-table>
      </demo-group-item>
      <demo-group-item :title="$t('gu-ding-lie-he-bing')">
        <wd-table :data="spanData" :span-method="handleFixedSpan" :height="400">
          <wd-table-column prop="name" :label="$t('xing-ming')" fixed align="center"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" align="center"></wd-table-column>
          <wd-table-column prop="hobby" :label="$t('yi-yan-yi-bi-zhi')" :width="160"></wd-table-column>
          <wd-table-column prop="school" :label="$t('qiu-xue-zhi-suo')" :width="180"></wd-table-column>
          <wd-table-column prop="major" :label="$t('zhuan-ye')"></wd-table-column>
          <wd-table-column prop="gender" :label="$t('xing-bie')"></wd-table-column>
        </wd-table>
      </demo-group-item>
      <demo-group-item :title="$t('gu-ding-tou-he-bing')">
        <wd-table :data="dataList" :span-method="handleHeaderSpan" :height="300">
          <wd-table-column prop="name" :label="$t('xing-ming')" align="center"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" align="center"></wd-table-column>
          <wd-table-column prop="school" :label="$t('qiu-xue-zhi-suo')"></wd-table-column>
          <wd-table-column prop="major" :label="$t('zhuan-ye')"></wd-table-column>
        </wd-table>
      </demo-group-item>
      <demo-group-item :title="$t('xu-ni-gun-dong')">
        <view class="page-table__hint">{{ $t('table-virtual-rows', [virtualData.length]) }}</view>
        <wd-table :data="virtualData" :height="400" virtual :row-height="50">
          <wd-table-column prop="index" :label="$t('xu-hao')" width="80px" align="center"></wd-table-column>
          <wd-table-column prop="name" :label="$t('xing-ming')" width="120px" align="center"></wd-table-column>
          <wd-table-column prop="score" :label="$t('fen-shu')" width="100px" align="center"></wd-table-column>
          <wd-table-column prop="remark" :label="$t('bei-zhu')" width="200px"></wd-table-column>
        </wd-table>
      </demo-group-item>
      <demo-group-item :title="$t('table-virtual-custom-slots')">
        <view class="page-table__hint">{{ $t('table-virtual-edit-hint') }}</view>
        <wd-table :data="editableVirtualData" :height="320" virtual :row-height="64" :index="{ fixed: true, width: 60, align: 'center' }">
          <wd-table-column prop="id" :label="$t('xing-ming')" width="calc(100% - 220px)">
            <template #value="{ row, index }">
              <view class="page-table__virtual-cell">
                <text>{{ $t('shu-bingi-1-hao', [row.id]) }}</text>
                <text class="page-table__row-position">{{ $t('table-row-position', [index + 1]) }}</text>
              </view>
            </template>
          </wd-table-column>
          <wd-table-column prop="quantity" :label="$t('table-quantity')" :width="160" align="center">
            <template #value="{ row }">
              <!-- 稳定业务 key 隔离插槽组件实例，数量保存在行数据中。 -->
              <view v-for="item in [row]" :key="item.id">
                <wd-input-number v-model="item.quantity" :min="0" :max="99" />
              </view>
            </template>
          </wd-table-column>
        </wd-table>
      </demo-group-item>
    </demo-group>

    <demo-group :title="$t('zu-jian-zhuang-tai')">
      <demo-group-item :title="$t('wu-bian-kuang')">
        <wd-table :data="dataList" :height="400" :border="false" @sort-method="handleSort" @row-click="handleRowClick">
          <wd-table-column prop="name" :label="$t('xing-ming')" align="center" width="50%"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" align="center" width="50%"></wd-table-column>
        </wd-table>
      </demo-group-item>
      <demo-group-item :title="$t('wu-ban-ma-wen')">
        <wd-table :data="dataList" :height="400" :stripe="false" @sort-method="handleSort" @row-click="handleRowClick">
          <wd-table-column prop="name" :label="$t('xing-ming')" align="center" width="50%"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" align="center" width="50%"></wd-table-column>
        </wd-table>
      </demo-group-item>
      <demo-group-item :title="$t('bu-zhan-shi-biao-tou')">
        <wd-table :data="dataList" :height="400" :show-header="false" @sort-method="handleSort" @row-click="handleRowClick">
          <wd-table-column prop="name" :label="$t('xing-ming')" align="center" width="50%"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" align="center" width="50%"></wd-table-column>
        </wd-table>
      </demo-group-item>
      <demo-group-item :title="$t('table-empty-state')">
        <view class="page-table__empty-actions">
          <wd-button size="small" plain @click="showEmptyState = !showEmptyState">
            {{ showEmptyState ? $t('table-empty-toggle-show') : $t('table-empty-toggle-hide') }}
          </wd-button>
        </view>
        <wd-table :data="emptyData" :show-empty="showEmptyState">
          <wd-table-column prop="name" :label="$t('xing-ming')" align="center" width="50%"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" align="center" width="50%"></wd-table-column>
        </wd-table>
      </demo-group-item>
      <demo-group-item :title="$t('table-empty-custom')">
        <wd-table :data="emptyData" :empty-text="$t('table-empty-custom-text')">
          <wd-table-column prop="name" :label="$t('xing-ming')" align="center" width="50%"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" align="center" width="50%"></wd-table-column>
          <template #empty>
            <view class="page-table__custom-empty">
              <text class="page-table__custom-empty-text">{{ $t('table-empty-slot-text') }}</text>
            </view>
          </template>
        </wd-table>
      </demo-group-item>
      <demo-group-item :title="$t('table-empty-constrained')">
        <view class="page-table__empty-actions">
          <wd-button size="small" :plain="emptyConstrainedMode !== 'short'" @click="emptyConstrainedMode = 'short'">
            {{ $t('table-empty-mode-short') }}
          </wd-button>
          <wd-button size="small" :plain="emptyConstrainedMode !== 'small'" @click="emptyConstrainedMode = 'small'">
            {{ $t('table-empty-mode-small') }}
          </wd-button>
          <wd-button size="small" :plain="emptyConstrainedMode !== 'tall'" @click="emptyConstrainedMode = 'tall'">
            {{ $t('table-empty-mode-tall') }}
          </wd-button>
        </view>
        <wd-table v-if="emptyConstrainedMode === 'small'" :data="emptyData" height="80px">
          <wd-table-column prop="name" :label="$t('xing-ming')" align="center" width="50%"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" align="center" width="50%"></wd-table-column>
        </wd-table>
        <wd-table v-else-if="emptyConstrainedMode === 'tall'" :data="emptyData" height="200px">
          <wd-table-column prop="name" :label="$t('xing-ming')" align="center" width="50%"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" align="center" width="50%"></wd-table-column>
          <template #empty>
            <view class="page-table__tall-empty">
              <text class="page-table__tall-empty-marker" data-testid="tall-empty-top">{{ $t('table-empty-tall-top') }}</text>
              <text class="page-table__tall-empty-marker" data-testid="tall-empty-bottom">{{ $t('table-empty-tall-bottom') }}</text>
            </view>
          </template>
        </wd-table>
        <wd-table v-else :data="emptyData" height="200px">
          <wd-table-column prop="name" :label="$t('xing-ming')" align="center" width="50%"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" align="center" width="50%"></wd-table-column>
        </wd-table>
      </demo-group-item>
    </demo-group>

    <demo-group :title="$t('te-shu-yang-shi')">
      <demo-group-item :title="$t('bu-gu-ding-biao-tou-jie-he-fen-ye-qi')">
        <wd-table :data="paginationData" :fixed-header="false">
          <wd-table-column prop="name" :label="$t('xing-ming')" fixed align="center"></wd-table-column>
          <wd-table-column prop="grade" :label="$t('fen-shu')" fixed align="center"></wd-table-column>
          <wd-table-column prop="hobby" :label="$t('yi-yan-yi-bi-zhi')" :width="160"></wd-table-column>
          <wd-table-column prop="school" :label="$t('qiu-xue-zhi-suo')" :width="180"></wd-table-column>
          <wd-table-column prop="major" :label="$t('zhuan-ye-2')"></wd-table-column>
          <wd-table-column prop="gender" :label="$t('xing-bie')"></wd-table-column>
        </wd-table>
        <wd-pagination v-model="page" :total="total"></wd-pagination>
      </demo-group-item>
    </demo-group>
  </page-wraper>
</template>
<script lang="ts" setup>
import type { TableColumn } from '@/uni_modules/wot-ui/components/wd-table-column/types'
import type { SpanMethodParams } from '@/uni_modules/wot-ui/components/wd-table/types'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

interface TableData {
  name: string
  school: string
  major: string
  gender: string
  graduation: string
  grade: number
  compare: string
  hobby: string
}

const dataList = ref<TableData[]>([
  {
    name: t('guan-yu'),
    school: t('wu-han-shi-yang-luo-lv-dou-xue-yuan'),
    major: t('ji-suan-ji-ke-xue-yu-ji-shu-zhuan-ye'),
    gender: t('nan'),
    graduation: t('2022-nian-1-yue-12-ri'),
    grade: 66,
    compare: '48%',
    hobby: t('yan-liang-wen-chou-yi-wu-guan-zhi-ru-tu-ji-wa-quan-er')
  },
  {
    name: t('liu-bei'),
    school: t('wu-han-shi-yang-luo-bian-zhi-xue-yuan'),
    major: t('ji-suan-ji-ke-xue-yu-ji-shu-zhuan-ye-0'),
    gender: t('nan-0'),
    graduation: t('2022-nian-1-yue-12-ri-0'),
    grade: 68,
    compare: '21%',
    hobby: t('wo-de-kong-ming-ru-yu-de-shui-ye')
  },
  {
    name: t('zhao-yun'),
    school: t('wu-han-shi-yang-luo-fu-you-bao-jian-xue-yuan'),
    major: t('ji-suan-ji-ke-xue-yu-ji-shu-zhuan-ye-1'),
    gender: t('nan-1'),
    graduation: t('2022-nian-1-yue-12-ri-1'),
    grade: 91,
    compare: '12%',
    hobby: t('zi-long-zi-long-shi-wu-shuang')
  },
  {
    name: t('zhao-yun'),
    school: t('wu-han-shi-yang-luo-fu-you-bao-jian-xue-yuan'),
    major: t('ji-suan-ji-ke-xue-yu-ji-shu-zhuan-ye-2'),
    gender: t('nan-2'),
    graduation: t('2022-nian-1-yue-12-ri-2'),
    grade: 91,
    compare: '12%',
    hobby: t('zi-long-zi-long-shi-wu-shuang-0')
  },
  {
    name: t('kong-ming'),
    school: t('wu-han-shi-yang-luo-wo-long-xue-yuan'),
    major: t('ji-suan-ji-ke-xue-yu-ji-shu-zhuan-ye-3'),
    gender: t('nan-3'),
    graduation: t('2022-nian-1-yue-12-ri-3'),
    grade: 99,
    compare: '18%',
    hobby: t('xing-han-tao-zei-ke-fu-zhong-yuan')
  },
  {
    name: t('zhao-yun'),
    school: t('wu-han-shi-yang-luo-fu-you-bao-jian-xue-yuan'),
    major: t('ji-suan-ji-ke-xue-yu-ji-shu-zhuan-ye-4'),
    gender: t('nan-4'),
    graduation: t('2022-nian-1-yue-12-ri-4'),
    grade: 36,
    compare: '48%',
    hobby: t('zi-long-zi-long-shi-wu-shuang-1')
  },
  {
    name: t('guan-yu-0'),
    school: t('wu-han-shi-yang-luo-lv-dou-xue-yuan'),
    major: t('ji-suan-ji-ke-xue-yu-ji-shu-zhuan-ye-5'),
    gender: t('nan-5'),
    graduation: t('2022-nian-1-yue-12-ri-5'),
    grade: 66,
    compare: '48%',
    hobby: t('yan-liang-wen-chou-yi-wu-guan-zhi-ru-tu-ji-wa-quan-er-0')
  },
  {
    name: t('liu-bei'),
    school: t('wu-han-shi-yang-luo-bian-zhi-xue-yuan'),
    major: t('ji-suan-ji-ke-xue-yu-ji-shu-zhuan-ye-6'),
    gender: t('nan-6'),
    graduation: t('2022-nian-1-yue-12-ri-6'),
    grade: 68,
    compare: '21%',
    hobby: t('wo-de-kong-ming-ru-yu-de-shui-ye-0')
  },
  {
    name: t('zhao-yun'),
    school: t('wu-han-shi-yang-luo-fu-you-bao-jian-xue-yuan'),
    major: t('ji-suan-ji-ke-xue-yu-ji-shu-zhuan-ye-7'),
    gender: t('nan-7'),
    graduation: t('2022-nian-1-yue-12-ri-7'),
    grade: 91,
    compare: '12%',
    hobby: t('zi-long-zi-long-shi-wu-shuang-2')
  },
  {
    name: t('kong-ming-0'),
    school: t('wu-han-shi-yang-luo-wo-long-xue-yuan'),
    major: t('ji-suan-ji-ke-xue-yu-ji-shu-zhuan-ye-8'),
    gender: t('nan-8'),
    graduation: t('2022-nian-1-yue-12-ri-8'),
    grade: 99,
    compare: '18%',
    hobby: t('xing-han-tao-zei-ke-fu-zhong-yuan')
  },
  {
    name: t('zhao-yun'),
    school: t('wu-han-shi-yang-luo-fu-you-bao-jian-xue-yuan'),
    major: t('ji-suan-ji-ke-xue-yu-ji-shu-zhuan-ye-9'),
    gender: t('nan-9'),
    graduation: t('2022-nian-1-yue-12-ri-9'),
    grade: 36,
    compare: '48%',
    hobby: t('zi-long-zi-long-shi-wu-shuang-3')
  },
  {
    name: t('guan-yu-1'),
    school: t('wu-han-shi-yang-luo-lv-dou-xue-yuan'),
    major: t('ji-suan-ji-ke-xue-yu-ji-shu-zhuan-ye-10'),
    gender: t('nan-10'),
    graduation: t('2022-nian-1-yue-12-ri-10'),
    grade: 66,
    compare: '48%',
    hobby: t('yan-liang-wen-chou-yi-wu-guan-zhi-ru-tu-ji-wa-quan-er-1')
  },
  {
    name: t('liu-bei'),
    school: t('wu-han-shi-yang-luo-bian-zhi-xue-yuan'),
    major: t('ji-suan-ji-ke-xue-yu-ji-shu-zhuan-ye-11'),
    gender: t('nan-11'),
    graduation: t('2022-nian-1-yue-12-ri-11'),
    grade: 68,
    compare: '21%',
    hobby: t('wo-de-kong-ming-ru-yu-de-shui-ye-1')
  },
  {
    name: t('zhao-yun'),
    school: t('wu-han-shi-yang-luo-fu-you-bao-jian-xue-yuan'),
    major: t('ji-suan-ji-ke-xue-yu-ji-shu-zhuan-ye-12'),
    gender: t('nan-12'),
    graduation: t('2022-nian-1-yue-12-ri-12'),
    grade: 91,
    compare: '12%',
    hobby: t('zi-long-zi-long-shi-wu-shuang-4')
  },
  {
    name: t('kong-ming-1'),
    school: t('wu-han-shi-yang-luo-wo-long-xue-yuan'),
    major: t('ji-suan-ji-ke-xue-yu-ji-shu-zhuan-ye-13'),
    gender: t('nan-13'),
    graduation: t('2022-nian-1-yue-12-ri-13'),
    grade: 99,
    compare: '18%',
    hobby: t('xing-han-tao-zei-ke-fu-zhong-yuan')
  }
])
const page = ref<number>(1)
const pageSize = ref<number>(10)
const emptyData = ref<TableData[]>([])
const showEmptyState = ref<boolean>(true)
const emptyConstrainedMode = ref<'short' | 'small' | 'tall'>('short')

const total = ref<number>(dataList.value.length)

const paginationData = computed(() => {
  // 按页码和每页条数截取数据
  return dataList.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value)
})

/**
 * 排序
 * @param e
 */
/** 合并单元格示例数据（取前 5 条） */
/** 虚拟滚动 demo 数据（10000 行） */
const virtualData = computed(() => {
  return Array.from({ length: 10000 }, (_, i) => ({
    index: i + 1,
    name: t('shu-bingi-1-hao', [i + 1]),
    score: Math.floor(Math.random() * 100),
    remark: t('zhe-shi-shu-bingi-1-hao-de-bei-zhu-xin-xi', [i + 1])
  }))
})

/** 可编辑虚拟列表：使用稳定 ID，编辑值随行数据保存。 */
const editableVirtualData = ref(Array.from({ length: 200 }, (_, index) => ({ id: index + 1, quantity: index % 10 })))

const spanData = computed(() => dataList.value.slice(0, 5))

/**
 * 合并单元格方法
 * 演示跨列与跨行两种合并方式
 */
function handleSpan({ rowIndex, columnIndex }: SpanMethodParams) {
  // 第一行：姓名 + 分数 合并为一列
  if (rowIndex === 0 && columnIndex === 0) {
    return { rowspan: 1, colspan: 2 }
  }
  if (rowIndex === 0 && columnIndex === 1) {
    return { rowspan: 0, colspan: 0 }
  }
  // 第三行 ~ 第四行：姓名列合并两行
  if (rowIndex === 2 && columnIndex === 0) {
    return { rowspan: 2, colspan: 1 }
  }
  if (rowIndex === 3 && columnIndex === 0) {
    return { rowspan: 0, colspan: 0 }
  }
}

/**
 * 固定列 + 合并单元格方法
 * 非固定列区域合并两行
 */
function handleFixedSpan({ rowIndex, columnIndex }: SpanMethodParams) {
  // 第二行 ~ 第三行：分数列合并两行
  if (rowIndex === 1 && columnIndex === 1) {
    return { rowspan: 2, colspan: 1 }
  }
  if (rowIndex === 2 && columnIndex === 1) {
    return { rowspan: 0, colspan: 0 }
  }
  // 第四行：求学之所 + 专业 合并为一列
  if (rowIndex === 3 && columnIndex === 3) {
    return { rowspan: 1, colspan: 2 }
  }
  if (rowIndex === 3 && columnIndex === 4) {
    return { rowspan: 0, colspan: 0 }
  }
}

/**
 * 固定表头 + 合并单元格方法
 * 同一求学之所的行合并显示
 */
function handleHeaderSpan({ rowIndex, columnIndex }: SpanMethodParams) {
  // 第一行 ~ 第二行：求学之所列合并两行（因为数据相同）
  if (rowIndex === 0 && columnIndex === 2) {
    return { rowspan: 2, colspan: 1 }
  }
  if (rowIndex === 1 && columnIndex === 2) {
    return { rowspan: 0, colspan: 0 }
  }
  // 第五行 ~ 第六行：专业列合并两行
  if (rowIndex === 4 && columnIndex === 3) {
    return { rowspan: 2, colspan: 1 }
  }
  if (rowIndex === 5 && columnIndex === 3) {
    return { rowspan: 0, colspan: 0 }
  }
}

/**
 * 合并单元格 + 自定义列模板方法
 * 第一行~第二行：姓名列合并两行，自定义分数列同时展示
 */
function handleCustomSpan({ rowIndex, columnIndex }: SpanMethodParams) {
  // 第一行 ~ 第二行：姓名列合并两行
  if (rowIndex === 0 && columnIndex === 0) {
    return { rowspan: 2, colspan: 1 }
  }
  if (rowIndex === 1 && columnIndex === 0) {
    return { rowspan: 0, colspan: 0 }
  }
  // 第四行：一言以蔽之 + 求学之所 合并为一列
  if (rowIndex === 3 && columnIndex === 2) {
    return { rowspan: 1, colspan: 2 }
  }
  if (rowIndex === 3 && columnIndex === 3) {
    return { rowspan: 0, colspan: 0 }
  }
}

function handleSort(column: TableColumn) {
  dataList.value = dataList.value.reverse()
}

function handleRowClick({ rowIndex }: any) {
  console.log(rowIndex)
}

function handleActionClick(row: Record<string, any>) {
  console.log(row.name)
}
</script>
<style lang="scss" scoped>
.page-table {
  &__hint {
    margin-bottom: $spacing-main;
    color: $text-secondary;
    font-size: $typography-label-size-small;
  }

  &__empty-actions {
    display: flex;
    flex-wrap: wrap;
    gap: $spacing-tight;
    margin-bottom: $spacing-main;
  }

  &__tall-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    height: 300px;
  }

  &__tall-empty-marker {
    color: $text-secondary;
    font-size: $typography-body-size-main;
    line-height: $typography-body-line-height-size-main;
  }

  &__action-link {
    color: $primary-6;
    font-size: $typography-body-size-main;
  }

  &__custom-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: $spacing-tight;
  }

  &__custom-empty-text {
    color: $text-secondary;
    font-size: $typography-body-size-main;
  }

  &__virtual-cell {
    display: flex;
    flex-direction: column;
  }

  &__row-position {
    color: $text-secondary;
    font-size: $typography-label-size-small;
  }

  &__custom-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 220rpx;
    height: 80rpx;
  }
}
</style>
