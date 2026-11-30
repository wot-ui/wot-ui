import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { analyseThemeSchema } from '../theme-schema'
import { checkThemeStyleCss, checkThemeStyleNodes, reachableThemeTemplates, reachableThemeStylesheets } from '../check-theme-style-css'

const use = {
  token: 'button-bg',
  consumer: 'button.root',
  property: 'background-color',
  selector: '.wd-button--primary',
  node: 'view',
  state: 'primary'
} as const
const row = {
  name: use.token,
  value: '#fff',
  owner: 'wd-button',
  node: '根',
  state: use.state,
  consumers: [{ id: use.consumer, node: '根', state: use.state, properties: [use.property] }]
}
const schema = analyseThemeSchema(
  { version: 1, tokens: { 'button-bg': { layer: 'component', valueType: 'color', value: '#fff', owner: 'wd-button', cssVar: '--wot-button-bg' } } },
  ['wd-button']
)
const key = 'button.root|button-bg|background-color|.wd-button--primary'
const css = `.wd-button--primary { /*! wot-theme-use ${key} */ background-color: #fff; /*! wot-theme-css ${key} */ background-color: var(--wot-button-bg, #fff); }`
test('内层模板按各自目录解析，循环去重；未挂载、类型导入与越界来源不计入真实渲染链', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-nested-theme-'))
  try {
    const owner = path.join(dir, 'components/wd-button')
    fs.mkdirSync(path.join(owner, 'key'), { recursive: true })
    fs.writeFileSync(
      path.join(owner, 'wd-button.vue'),
      String.raw`<template><Key/><Unused/><Escaped/></template><script setup>import Key from './key/wd-key.vue';import type Unused from './unused.vue';import Escaped from '../escaped.vue'</script>`
    )
    fs.writeFileSync(
      path.join(owner, 'key/wd-key.vue'),
      String.raw`<template><Content/></template><script setup>import Content from '../content.vue'</script><style lang="scss">@use './index.scss';</style>`
    )
    fs.writeFileSync(
      path.join(owner, 'content.vue'),
      String.raw`<template><Key/></template><script setup>import Key from './key/wd-key.vue'</script>`
    )
    fs.writeFileSync(path.join(owner, 'unused.vue'), '<template><view/></template>')
    fs.writeFileSync(path.join(dir, 'components/escaped.vue'), '<template><view/></template>')
    fs.writeFileSync(path.join(owner, 'key/index.scss'), '.wd-button { color:red; }')
    assert.deepEqual([...reachableThemeTemplates(dir, 'wd-button')], ['wd-button.vue', 'key/wd-key.vue', 'content.vue'])
    assert.deepEqual([...reachableThemeStylesheets(dir, 'wd-button')], ['key/index.scss'])
    fs.writeFileSync(path.join(owner, 'key/wd-key.vue'), '<template><view/></template>')
    assert.deepEqual([...reachableThemeStylesheets(dir, 'wd-button')], [])
    fs.writeFileSync(path.join(owner, 'key/wd-key.vue'), '<template><view/></template><style src="./index.scss"/>')
    assert.deepEqual([...reachableThemeStylesheets(dir, 'wd-button')], ['key/index.scss'])
    fs.unlinkSync(path.join(owner, 'key/wd-key.vue'))
    fs.symlinkSync(path.join(dir, 'components/escaped.vue'), path.join(owner, 'key/wd-key.vue'))
    assert.deepEqual([...reachableThemeTemplates(dir, 'wd-button')], ['wd-button.vue'])
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
test('内部模板必须实际挂载，透传类须来自真实导入的单根组件', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-forwarded-node-'))
  try {
    const owner = path.join(dir, 'components/wd-button')
    fs.mkdirSync(owner, { recursive: true })
    fs.mkdirSync(path.join(dir, 'components/wd-transition'))
    const child = String.raw`<template><wd-transition class="wd-button" /></template><script setup>import WdTransition from '../wd-transition/wd-transition.vue'</script>`
    fs.writeFileSync(path.join(owner, 'content.vue'), child)
    fs.writeFileSync(path.join(owner, 'unused.vue'), '<template><view class="wd-button"/></template>')
    fs.writeFileSync(
      path.join(owner, 'wd-button.vue'),
      String.raw`<template><Content/></template><script setup>import Content from './content.vue';import Unused from './unused.vue'</script>`
    )
    assert.deepEqual([...reachableThemeTemplates(dir, 'wd-button')], ['wd-button.vue', 'content.vue'])
    const forwarded = { ...use, via: 'component-root' as const, component: 'wd-transition', template: 'content.vue' }
    const context = { filename: path.join(owner, 'content.vue'), moduleRoot: dir }
    const receiver = path.join(dir, 'components/wd-transition/wd-transition.vue')
    fs.writeFileSync(receiver, '<template><view v-if="shown"><slot/></view></template>')
    checkThemeStyleNodes(child, [forwarded], context)
    assert.throws(() => checkThemeStyleNodes(child.replace('../wd-transition/wd-transition.vue', './fake.vue'), [forwarded], context), /真实节点/)
    fs.writeFileSync(receiver, '<template><view/><view/></template>')
    assert.throws(() => checkThemeStyleNodes(child, [forwarded], context), /单一 view/)
    fs.writeFileSync(receiver, '<template><view/></template><script setup>defineOptions({inheritAttrs:false})</script>')
    assert.throws(() => checkThemeStyleNodes(child, [forwarded], context), /单一 view/)
    fs.writeFileSync(
      path.join(owner, 'wd-button.vue'),
      String.raw`<template><view/></template><script setup>import Content from './content.vue'</script>`
    )
    assert.deepEqual([...reachableThemeTemplates(dir, 'wd-button')], ['wd-button.vue'])
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
test('受控样式接收节点须来自模块内真实 StyleResolver，且具有版本/key和原生输出绑定', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-adapter-node-'))
  try {
    fs.mkdirSync(path.join(dir, 'styles'))
    fs.mkdirSync(path.join(dir, 'components/wd-button'), { recursive: true })
    fs.writeFileSync(path.join(dir, 'styles/style-resolver.vue'), '<template><view /></template>')
    const source = String.raw`<template><WotStyleResolver class="wd-button" :key="revision" :revision="revision"/><input class="wd-button__inner" :placeholder-style="value" /></template><script setup>import WotStyleResolver from '../../styles/style-resolver.vue'</script>`
    const adapted = {
      ...use,
      via: 'style-resolver' as const,
      outputs: [{ kind: 'native-property' as const, node: 'input', selector: '.wd-button__inner', property: 'placeholder-style' }]
    }
    const context = { filename: path.join(dir, 'components/wd-button/wd-button.vue'), moduleRoot: dir }
    checkThemeStyleNodes(source, [adapted], context)
    assert.throws(() => checkThemeStyleNodes(source.replace(':key="revision"', ''), [adapted], context), /真实节点/)
    assert.throws(() => checkThemeStyleNodes(source.replace('../../styles/style-resolver.vue', './fake.vue'), [adapted], context), /真实节点/)
    assert.throws(() => checkThemeStyleNodes(source.replace(':placeholder-style="value"', ''), [adapted], context), /输出缺少/)
    fs.writeFileSync(path.join(dir, 'styles/style-resolver.vue'), '<template><text /></template>')
    assert.throws(() => checkThemeStyleNodes(source, [adapted], context), /单一 view/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
test('编译后双向匹配具体回退、CSS 与真实节点，不用 grep var 证明支持', () => {
  assert.equal(checkThemeStyleCss(css, 'wd-button', schema, [row], [use]).consumed.length, 1)
  checkThemeStyleNodes(`<template><view :class="['${row.owner}', {'wd-button--primary': true}]" /></template>`, [use])
  assert.throws(() => checkThemeStyleNodes('<template><text class="wd-button" /></template>', [use]), /真实节点/)
  assert.throws(() => checkThemeStyleNodes('<template><view class="wd-button__child" /></template>', [use]), /真实节点/)
  assert.throws(() => checkThemeStyleNodes('<template><view custom-class="wd-button" /></template>', [use]), /真实节点/)
})
test('组件输出与 custom-class 须核对真实导入、单根及根节点的显式透传', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-custom-class-node-'))
  try {
    fs.mkdirSync(path.join(dir, 'styles'))
    fs.mkdirSync(path.join(dir, 'components/wd-button'), { recursive: true })
    fs.mkdirSync(path.join(dir, 'components/wd-icon'))
    fs.writeFileSync(path.join(dir, 'styles/style-resolver.vue'), '<template><view /></template>')
    const receiver = path.join(dir, 'components/wd-icon/wd-icon.vue')
    fs.writeFileSync(receiver, '<template><view :class="[\'wd-icon\', props.customClass]" /></template>')
    const source = String.raw`<template><WotStyleResolver class="wd-button" :key="revision" :revision="revision"/><ActualIcon custom-class="wd-button__glyph" :size="size" /></template><script setup>import WotStyleResolver from '../../styles/style-resolver.vue';import ActualIcon from '../wd-icon/wd-icon.vue'</script>`
    const context = { filename: path.join(dir, 'components/wd-button/wd-button.vue'), moduleRoot: dir }
    const adapted = {
      ...use,
      via: 'style-resolver' as const,
      outputs: [{ kind: 'component-prop' as const, node: 'wd-icon', selector: '.wd-button__glyph', property: 'size' }]
    }
    checkThemeStyleNodes(source, [adapted], context)
    assert.throws(() => checkThemeStyleNodes(source.replace('../wd-icon/wd-icon.vue', './fake.vue'), [adapted], context), /输出缺少/)
    assert.throws(() => checkThemeStyleNodes(source.replace(':size="size"', ''), [adapted], context), /输出缺少/)
    assert.throws(() => checkThemeStyleNodes(source.replace('wd-button__glyph', 'wd-button__other'), [adapted], context), /输出缺少/)
    fs.writeFileSync(receiver, '<template><view class="wd-icon" title="props.customClass" /></template>')
    assert.throws(() => checkThemeStyleNodes(source, [adapted], context), /未显式绑定/)
    fs.writeFileSync(receiver, '<template><view/><view :class="props.customClass"/></template>')
    assert.throws(() => checkThemeStyleNodes(source, [adapted], context), /单一 view/)
    fs.writeFileSync(receiver, '<template><view :class="props.customClass"/></template>')
    const forwarded = { ...use, selector: '.wd-button__glyph', via: 'component-root' as const, component: 'wd-icon' }
    checkThemeStyleNodes(source, [forwarded], context)
    const native = source.replace('<ActualIcon ', '<view ')
    assert.throws(() => checkThemeStyleNodes(native, [forwarded], context), /真实节点/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
test('归属目录内的输出组件须位于真实挂载链，拒绝未挂载、越界和外指链接', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-inner-output-'))
  try {
    const owner = path.join(dir, 'components/wd-button')
    fs.mkdirSync(path.join(owner, 'key'), { recursive: true })
    fs.mkdirSync(path.join(dir, 'styles'))
    fs.writeFileSync(path.join(dir, 'styles/style-resolver.vue'), '<template><view/></template>')
    const source = String.raw`<template><Probe class="wd-button" :key="version" :revision="version"/><Key class="wd-button__key" :color="color"/></template><script setup>import Probe from '../../styles/style-resolver.vue';import Key from './key/wd-key.vue'</script>`
    const main = path.join(owner, 'wd-button.vue')
    fs.writeFileSync(main, source)
    const receiver = path.join(owner, 'key/wd-key.vue')
    fs.writeFileSync(receiver, '<template><view/></template>')
    const adapted = {
      ...use,
      via: 'style-resolver' as const,
      outputs: [{ kind: 'component-prop' as const, node: 'wd-key', selector: '.wd-button__key', property: 'color', template: 'key/wd-key.vue' }]
    }
    const context = { moduleRoot: dir, filename: main }
    checkThemeStyleNodes(source, [adapted], context)
    fs.writeFileSync(main, source.replace('<Key class="wd-button__key" :color="color"/>', ''))
    assert.throws(() => checkThemeStyleNodes(source, [adapted], context), /真实挂载链/)
    fs.writeFileSync(main, source)
    assert.throws(
      () => checkThemeStyleNodes(source, [{ ...adapted, outputs: [{ ...adapted.outputs[0], template: '../escaped.vue' }] }], context),
      /真实挂载链/
    )
    fs.writeFileSync(path.join(dir, 'outside.vue'), '<template><view/></template>')
    fs.unlinkSync(receiver)
    fs.symlinkSync(path.join(dir, 'outside.vue'), receiver)
    assert.throws(() => checkThemeStyleNodes(source, [adapted], context), /真实挂载链/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
test('少消费、多消费、错状态选择器/属性/回退、关系选择器和绕过入口均失败', () => {
  const check = (text: string) => checkThemeStyleCss(text, 'wd-button', schema, [row], [use])
  assert.throws(() => check('.wd-button--primary {background-color:#fff;}'), /缺少实际消费/)
  assert.throws(() => checkThemeStyleCss(css, 'wd-button', schema, [row], []), /未准入/)
  assert.throws(() => check(css.replaceAll('.wd-button--primary', '.wd-button--disabled')), /未准入/)
  assert.throws(() => check(css.replace('background-color: var', 'color: var')), /丢失属性/)
  assert.throws(() => check(css.replace('var(--wot-button-bg, #fff)', 'var(--wot-button-bg, var(--wot-other))')), /嵌套变量/)
  assert.throws(() => check(css.replaceAll('.wd-button--primary', '.wd-button .wd-button--primary')), /平坦选择器/)
  assert.throws(() => check('.wd-button { color: var(--wot-button-bg); }'), /绕过公共/)
  assert.throws(() => check(css.replace('background-color: #fff', 'background-color: #000')), /错误的回退/)
  assert.throws(() => check(css.replace('/*! wot-theme-css', `/*! wot-theme-use ${key} */background-color:#fff;/*! wot-theme-css`)), /重复消费/)
})
