const { defineCases } = require('./helpers/assertions')
defineCases('icon', [
  {
    id: 'icon.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'size',
        selector: '.wd-icon',
        property: 'width',
        expected: 24,
        tolerance: 1
      },
      { kind: 'style', selector: '.wd-icon', property: 'background-color', expected: '#fef3c7' },
      {
        kind: 'text',
        selector: '.wd-icon__glyph',
        expected: '\uE728'
      },
      {
        kind: 'style',
        selector: '.wd-icon__glyph',
        property: 'color',
        expected: '#1c64f2'
      }
    ]
  },
  {
    id: 'icon.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'size',
        selector: '.wd-icon',
        property: 'width',
        expected: 24,
        tolerance: 1
      },
      { kind: 'style', selector: '.wd-icon', property: 'background-color', expected: '#fef3c7' },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'size',
        selector: '.wd-icon',
        property: 'width',
        expected: 36,
        tolerance: 1
      },
      {
        kind: 'text',
        selector: '.wd-icon__glyph',
        expected: '\uE726'
      },
      {
        kind: 'style',
        selector: '.wd-icon__glyph',
        property: 'color',
        expected: '#0f766e'
      }
    ]
  },
  {
    id: 'icon.click',
    title: '点击图标触发一次公开事件',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-icon'
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'clicks:1'
      },
      { kind: 'text', selector: '#payload', expected: 'payload:object' }
    ]
  },
  {
    id: 'icon.defaults',
    title: '省略尺寸颜色时使用默认主题并响应暗色',
    steps: [
      { kind: 'tap', selector: '#default' },
      { kind: 'size', selector: '.wd-icon', property: 'width', expected: 14, tolerance: 1 },
      { kind: 'size', selector: '.wd-icon', property: 'height', expected: 14, tolerance: 1 },
      { kind: 'style', selector: '.wd-icon__glyph', property: 'font-size', expected: '14px' },
      { kind: 'style', selector: '.wd-icon__glyph', property: 'color', expected: '#1d1f29' },
      { kind: 'tap', selector: '#dark' },
      { kind: 'style', selector: '.wd-icon__glyph', property: 'color', expected: '#f7f8fa' }
    ]
  },
  {
    id: 'icon.theme',
    title: '主题覆盖更新默认尺寸颜色且显式属性保持优先',
    steps: [
      { kind: 'tap', selector: '#default' },
      { kind: 'tap', selector: '#theme' },
      { kind: 'size', selector: '.wd-icon', property: 'width', expected: 30, tolerance: 1 },
      { kind: 'style', selector: '.wd-icon__glyph', property: 'color', expected: '#a21caf' },
      { kind: 'tap', selector: '#string-size' },
      { kind: 'size', selector: '.wd-icon', property: 'width', expected: 28, tolerance: 1 },
      { kind: 'style', selector: '.wd-icon__glyph', property: 'font-size', expected: '28px' },
      { kind: 'style', selector: '.wd-icon__glyph', property: 'color', expected: '#1c64f2' }
    ]
  },
  {
    id: 'icon.image',
    title: '图片名称切换到真实本地图片并保留尺寸和点击',
    steps: [
      { kind: 'tap', selector: '#image' },
      { kind: 'count', selector: '.wd-icon__glyph', expected: 0 },
      { kind: 'count', selector: '.wd-icon__image', expected: 1 },
      { kind: 'size', selector: '.wd-icon__image', property: 'width', expected: 32, tolerance: 1 },
      { kind: 'size', selector: '.wd-icon__image', property: 'height', expected: 32, tolerance: 1 },
      { kind: 'tap', selector: '.wd-icon__image' },
      { kind: 'text', selector: '#events', expected: 'clicks:1' },
      { kind: 'text', selector: '#payload', expected: 'payload:object' }
    ]
  },
  {
    id: 'icon.unknown-empty',
    title: '未知及空名称渲染空字形并能恢复内置图标',
    steps: [
      { kind: 'tap', selector: '#unknown' },
      { kind: 'text', selector: '.wd-icon__glyph', expected: '' },
      { kind: 'count', selector: '.wd-icon__image', expected: 0 },
      { kind: 'tap', selector: '#empty' },
      { kind: 'text', selector: '.wd-icon__glyph', expected: '' },
      { kind: 'tap', selector: '#string-size' },
      { kind: 'text', selector: '.wd-icon__glyph', expected: '\uE728' },
      { kind: 'size', selector: '.wd-icon', property: 'width', expected: 28, tolerance: 1 }
    ]
  },
  {
    id: 'icon.custom-style',
    title: '根 customStyle 覆盖根尺寸及外部类背景并保留字形尺寸',
    steps: [
      { kind: 'tap', selector: '#custom' },
      { kind: 'size', selector: '.wd-icon', property: 'width', expected: 48, tolerance: 1 },
      { kind: 'size', selector: '.wd-icon', property: 'height', expected: 40, tolerance: 1 },
      { kind: 'style', selector: '.wd-icon', property: 'background-color', expected: '#dbeafe' },
      { kind: 'style', selector: '.wd-icon__glyph', property: 'font-size', expected: '24px' },
      { kind: 'text', selector: '.wd-icon__glyph', expected: '\uE728' }
    ]
  }
])
