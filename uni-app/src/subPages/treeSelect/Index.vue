<template>
  <page-wraper>
    <view class="page-tree-select">
      <demo-group title="组件类型">
        <demo-group-item title="基础单选">
          <view class="page-tree-select__status">当前选中：{{ singleSummary }}</view>
          <view class="page-tree-select__box">
            <wd-tree-select v-model="singleValue" :options="departmentOptions" :height="240" @change="handleSingleChange" />
          </view>
        </demo-group-item>

        <demo-group-item title="跨分类多选与上限（最多 3 项）">
          <view class="page-tree-select__status">已选（{{ multiValue.length }}/3）：{{ multiSummary }}</view>
          <view class="page-tree-select__box">
            <wd-tree-select
              v-model="multiValue"
              :options="departmentOptions"
              multiple
              :max="3"
              show-selected-count
              :height="240"
              @limit="handleLimit"
            />
          </view>
        </demo-group-item>

        <demo-group-item title="自定义字段名（node-key / label-key / children-key）">
          <view class="page-tree-select__status">当前 ID：{{ String(customFieldValue) }}</view>
          <view class="page-tree-select__box">
            <wd-tree-select
              v-model="customFieldValue"
              :options="customFieldOptions"
              node-key="id"
              label-key="name"
              children-key="teams"
              disabled-key="locked"
              :height="220"
            />
          </view>
        </demo-group-item>
      </demo-group>

      <demo-group title="组件状态">
        <demo-group-item title="受控活动分类">
          <view class="page-tree-select__actions">
            <wd-button size="small" :type="controlledCategory === 'rd' ? 'primary' : 'info'" @click="controlledCategory = 'rd'">研发中心</wd-button>
            <wd-button size="small" :type="controlledCategory === 'design' ? 'primary' : 'info'" @click="controlledCategory = 'design'">
              产品设计
            </wd-button>
            <wd-button size="small" :type="controlledCategory === 'ops' ? 'primary' : 'info'" @click="controlledCategory = 'ops'">运营增长</wd-button>
          </view>
          <view class="page-tree-select__box">
            <wd-tree-select v-model="controlledValue" v-model:active-category="controlledCategory" :options="departmentOptions" :height="220" />
          </view>
        </demo-group-item>

        <demo-group-item title="禁用与空态">
          <view class="page-tree-select__box">
            <wd-tree-select v-model="stateValue" :options="stateOptions" empty-text="当前分类暂无可选项" :height="220" />
          </view>
        </demo-group-item>

        <demo-group-item title="空数据">
          <view class="page-tree-select__box">
            <wd-tree-select :options="[]" :height="140" />
          </view>
        </demo-group-item>
      </demo-group>

      <demo-group title="特殊样式">
        <demo-group-item title="自定义选项插槽与徽标">
          <view class="page-tree-select__box">
            <wd-tree-select v-model="slotValue" :options="slotOptions" :height="240">
              <template #option="{ option, selected, disabled }">
                <view class="page-tree-select__custom-option">
                  <view class="page-tree-select__custom-main">
                    <text :class="['page-tree-select__custom-title', { 'is-selected': selected, 'is-disabled': disabled }]">
                      {{ option.label }}
                    </text>
                    <text class="page-tree-select__custom-desc">{{ option.desc }}</text>
                  </view>
                  <wd-tag v-if="selected" type="primary" plain>已选</wd-tag>
                </view>
              </template>
            </wd-tree-select>
          </view>
        </demo-group-item>

        <demo-group-item title="嵌入弹层与长列表滚动">
          <view class="page-tree-select__status">弹层已选：{{ popupSummary }}</view>
          <wd-button block size="large" @click="popupVisible = true">打开分类选择弹层</wd-button>
        </demo-group-item>
      </demo-group>
    </view>

    <wd-popup v-model="popupVisible" position="bottom" safe-area-inset-bottom>
      <view class="page-tree-select__popup">
        <view class="page-tree-select__popup-header">
          <text class="page-tree-select__popup-title">选择所属类目</text>
          <wd-button size="small" type="primary" @click="popupVisible = false">完成</wd-button>
        </view>
        <wd-tree-select v-model="popupValue" :options="longOptions" multiple show-selected-count :height="320" />
      </view>
    </wd-popup>
  </page-wraper>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { useToast } from '@/uni_modules/wot-ui'
import type {
  TreeSelectChangePayload,
  TreeSelectKey,
  TreeSelectLimitPayload,
  TreeSelectOption
} from '@/uni_modules/wot-ui/components/wd-tree-select/types'

const toast = useToast()

const departmentOptions: TreeSelectOption[] = [
  {
    value: 'rd',
    label: '研发中心',
    children: [
      { value: 'fe', label: '前端架构组' },
      { value: 'be', label: '后端平台组' },
      { value: 'mobile', label: '移动端与跨端体验组' },
      { value: 'qa', label: '质量保障组' }
    ]
  },
  {
    value: 'design',
    label: '产品设计',
    children: [
      { value: 'pm', label: '核心产品组' },
      { value: 'ux', label: '交互设计组' },
      { value: 'ui', label: '视觉与品牌组' }
    ]
  },
  {
    value: 'ops',
    label: '运营增长',
    children: [
      { value: 'mkt', label: '市场推广组' },
      { value: 'cs', label: '客户成功与服务支持组' }
    ]
  }
]

const singleValue = ref<TreeSelectKey>('fe')
const singleSummary = computed(() => {
  for (const cat of departmentOptions) {
    const matched = (cat.children || []).find((item) => item.value === singleValue.value)
    if (matched) return `${cat.label} / ${matched.label}`
  }
  return '未选择'
})

function handleSingleChange(payload: TreeSelectChangePayload) {
  toast.show(`已选择：${payload.option.label}`)
}

const multiValue = ref<TreeSelectKey[]>(['fe', 'ux'])
const multiSummary = computed(() => (multiValue.value.length ? multiValue.value.join(', ') : '未选择'))

function handleLimit(payload: TreeSelectLimitPayload) {
  toast.warning(`最多可选 ${payload.max} 项`)
}

const customFieldValue = ref<TreeSelectKey>(0)
const customFieldOptions: TreeSelectOption[] = [
  {
    id: 0,
    name: '华东大区',
    teams: [
      { id: 0, name: '上海总部（key=0）' },
      { id: 'hz', name: '杭州研发中心' },
      { id: 'nj', name: '南京交付中心', locked: true }
    ]
  },
  {
    id: 'south',
    name: '华南大区',
    teams: [
      { id: 'sz', name: '深圳分部' },
      { id: 'gz', name: '广州分部' }
    ]
  }
]

const controlledCategory = ref<TreeSelectKey>('design')
const controlledValue = ref<TreeSelectKey>('ux')

const stateValue = ref<TreeSelectKey>('opt-1')
const stateOptions: TreeSelectOption[] = [
  {
    value: 'normal',
    label: '可选分类',
    children: [
      { value: 'opt-1', label: '正常可选项' },
      { value: 'opt-2', label: '禁用选项', disabled: true },
      { value: 'opt-3', label: '另一个正常选项' }
    ]
  },
  {
    value: 'disabled-cat',
    label: '禁用分类',
    disabled: true,
    children: [{ value: 'opt-d', label: '分类内选项' }]
  },
  {
    value: 'empty-cat',
    label: '空子项分类',
    children: []
  }
]

const slotValue = ref<TreeSelectKey>('s-fe')
const slotOptions: TreeSelectOption[] = [
  {
    value: 'tech',
    label: '技术部',
    dot: true,
    children: [
      { value: 's-fe', label: '前端工程组', desc: '18 人 · Web / 小程序 / 跨端' },
      { value: 's-be', label: '基础架构组', desc: '24 人 · 网关与存储' },
      { value: 's-ai', label: '智能算法组', desc: '12 人 · 暂不开放调入', disabled: true }
    ]
  },
  {
    value: 'biz',
    label: '商业化部',
    badge: '新',
    children: [
      { value: 's-ad', label: '广告平台组', desc: '15 人 · 投放与计费' },
      { value: 's-crm', label: '企业服务组', desc: '20 人 · 客户增长' }
    ]
  }
]

const popupVisible = ref(false)
const popupValue = ref<TreeSelectKey[]>(['c1-1'])
const longOptions: TreeSelectOption[] = Array.from({ length: 10 }, (_, catIdx) => ({
  value: `c${catIdx + 1}`,
  label: `一级类目 ${catIdx + 1}${catIdx === 2 ? '（超长分类名称用于验证换行与滚动）' : ''}`,
  children: Array.from({ length: 14 }, (_, optIdx) => ({
    value: `c${catIdx + 1}-${optIdx + 1}`,
    label: `类目 ${catIdx + 1} - 二级选项 ${optIdx + 1}${optIdx === 1 ? '（超长选项文案用于验证自动换行不挤压右侧勾选图标）' : ''}`
  }))
}))

const popupSummary = computed(() => (popupValue.value.length ? `已选 ${popupValue.value.length} 项` : '未选择'))
</script>

<style lang="scss" scoped>
.page-tree-select {
  &__status {
    margin-bottom: $spacing-tight;
    font-size: $typography-label-size-main;
    line-height: $typography-label-line-height-size-main;
    color: $text-auxiliary;
  }

  &__box {
    border: 1px solid $border-light;
    border-radius: $radius-large;
    overflow: hidden;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: $spacing-tight;
    margin-bottom: $spacing-tight;
  }

  &__custom-option {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    gap: $spacing-tight;
  }

  &__custom-main {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }

  &__custom-title {
    font-size: $typography-body-size-main;
    line-height: $typography-body-line-height-size-main;
    color: $text-main;

    &.is-selected {
      color: $primary-6;
      font-weight: $font-weight-medium;
    }

    &.is-disabled {
      color: $text-disabled;
    }
  }

  &__custom-desc {
    margin-top: $spacing-ultra-tight;
    font-size: $typography-label-size-main;
    line-height: $typography-label-line-height-size-main;
    color: $text-auxiliary;
  }

  &__popup {
    background: $filled-oppo;
  }

  &__popup-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: $padding-loose $padding-extra-loose;
    border-bottom: 1px solid $border-light;
  }

  &__popup-title {
    font-size: $typography-body-size-extra-large;
    font-weight: $font-weight-medium;
    color: $text-main;
  }
}
</style>
