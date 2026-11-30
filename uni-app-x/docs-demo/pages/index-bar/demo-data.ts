/**
 * 旧 Demo src/subPages/indexBar/Index.vue 的完整城市数据（A–H）。
 * 文案取自 src/locale/zh-CN.json 的 zh-CN 值；x Demo 暂不接运行时 i18n。
 */
export interface CityGroup {
  index: string
  data: string[]
}

export const CITY_GROUPS: CityGroup[] = [
  {
    index: 'A',
    data: ['阿坝', '阿拉善', '阿里', '安康', '安庆', '鞍山', '安顺', '安阳', '澳门']
  },
  {
    index: 'B',
    data: ['北京', '白银', '保定', '宝鸡', '保山', '包头', '巴中', '北海', '蚌埠', '本溪', '毕节', '滨州', '百色', '亳州']
  },
  {
    index: 'C',
    data: [
      '重庆',
      '成都',
      '长沙',
      '长春',
      '沧州',
      '常德',
      '昌都',
      '长治',
      '常州',
      '巢湖',
      '潮州',
      '承德',
      '郴州',
      '赤峰',
      '池州',
      '崇左',
      '楚雄',
      '滁州',
      '朝阳'
    ]
  },
  {
    index: 'D',
    data: ['大连', '东莞', '大理', '丹东', '大庆', '大同', '大兴安岭', '德宏', '德阳', '德州', '定西', '迪庆', '东营']
  },
  {
    index: 'E',
    data: ['鄂尔多斯', '恩施', '鄂州']
  },
  {
    index: 'F',
    data: ['福州', '防城港', '佛山', '抚顺', '抚州', '阜新', '阜阳']
  },
  {
    index: 'G',
    data: ['广州', '桂林', '贵阳', '甘南', '赣州', '甘孜', '广安', '广元', '贵港', '果洛']
  },
  {
    index: 'H',
    data: [
      '杭州',
      '哈尔滨',
      '合肥',
      '海口',
      '呼和浩特',
      '海北',
      '海东',
      '海南',
      '海西',
      '邯郸',
      '汉中',
      '鹤壁',
      '河池',
      '鹤岗',
      '黑河',
      '衡水',
      '衡阳',
      '河源',
      '贺州',
      '红河',
      '淮安',
      '淮北',
      '怀化',
      '淮南',
      '黄冈',
      '黄南',
      '黄山',
      '黄石',
      '惠州',
      '葫芦岛',
      '呼伦贝尔',
      '湖州',
      '菏泽'
    ]
  }
]

/**
 * 旧实现只判断“组内是否有城市包含 keyword”，命中后仍展示该组全部城市；
 * 这里保持同样语义（不裁剪城市、不 trim keyword），避免迁移时悄悄改变搜索结果。
 */
export function filterCityGroups(keyword: string): CityGroup[] {
  if (keyword) {
    return CITY_GROUPS.filter((group) => group.data.some((city) => city.includes(keyword))).map((group) => ({
      index: group.index,
      data: [...group.data]
    }))
  }
  return CITY_GROUPS.map((group) => ({ index: group.index, data: [...group.data] }))
}
