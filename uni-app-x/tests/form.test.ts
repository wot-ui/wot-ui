import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdForm from '../uni_modules/wot-ui-x/components/wd-form/wd-form.vue'
import WdFormItem from '../uni_modules/wot-ui-x/components/wd-form-item/wd-form-item.vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdInput from '../uni_modules/wot-ui-x/components/wd-input/wd-input.vue'
import WdToast from '../uni_modules/wot-ui-x/components/wd-toast/wd-toast.vue'
import { zodAdapter } from '../uni_modules/wot-ui-x/components/wd-form/adapters/zod'
import { FORM_SCHEMA_ERROR_NAME, type FormExpose, type FormSchema, type FormSchemaIssue } from '../uni_modules/wot-ui-x/components/wd-form/types'

enableAutoUnmount(afterEach)

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'

const global = { components: { WdForm, WdFormItem, WdCell, WdInput, WdToast } }

async function flush(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

function formVm(wrapper: ReturnType<typeof mount>): FormExpose {
  return wrapper.findComponent({ ref: 'form' }).vm as unknown as FormExpose
}

/** 各表单项当前的错误提示文本；空字符串表示该项没有提示。 */
function errorTexts(wrapper: ReturnType<typeof mount>): string[] {
  return wrapper.findAll('.wd-form-item').map((item) => {
    const error = item.find('.wd-form-item__error-message')
    return error.exists() ? error.text() : ''
  })
}

function toastText(wrapper: ReturnType<typeof mount>): string {
  const msg = wrapper.find('.wd-toast__msg')
  return msg.exists() ? msg.text() : ''
}

/** 手动控制 resolve 时机的 schema，用于并发与迟到结果。 */
function createDeferredSchema() {
  const calls: Array<{ model: Record<string, any>; resolve: (issues: FormSchemaIssue[]) => void; reject: (error: unknown) => void }> = []
  const schema: FormSchema = {
    validate(model) {
      return new Promise<FormSchemaIssue[]>((resolve, reject) => {
        calls.push({ model, resolve, reject })
      })
    }
  }
  return { schema, calls }
}

describe('Form 基础契约', () => {
  it('渲染根类名、customClass 与 customStyle，并保留默认插槽', async () => {
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form :model="model" custom-class="my-form" custom-style="padding: 4px;">
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' } }
      }
    })
    await flush()
    const form = wrapper.find('.wd-form')
    expect(form.exists()).toBe(true)
    expect(form.classes()).toContain('my-form')
    expect(form.attributes('style')).toContain('padding: 4px')
    expect(form.text()).toContain('姓名')
  })

  it('没有 schema 时校验合法通过，且不产生错误提示', async () => {
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model">
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' } }
      }
    })
    await flush()
    const result = await formVm(wrapper).validate()
    expect(result).toEqual({ valid: true, errors: [] })
    expect(errorTexts(wrapper)).toEqual([''])
  })

  it('同步 schema 的 issue 路径按点拼接并保留数组下标', async () => {
    const schema: FormSchema = {
      validate: () => [
        { path: ['name'], message: '请输入姓名' },
        { path: ['phones', 0, 'value'], message: '请输入号码' }
      ]
    }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" />
          <wd-form-item title="号码 0" prop="phones.0.value" />
        </wd-form>
      `,
      data() {
        return { model: { name: '', phones: [{ value: '' }] }, schema }
      }
    })
    await flush()
    const result = await formVm(wrapper).validate()
    expect(result.valid).toBe(false)
    expect(result.errors).toEqual([
      { prop: 'name', message: '请输入姓名' },
      { prop: 'phones.0.value', message: '请输入号码' }
    ])
    await flush()
    expect(errorTexts(wrapper)).toEqual(['请输入姓名', '请输入号码'])
  })

  it('异步 schema 返回的 issue 同样生效', async () => {
    const schema: FormSchema = {
      async validate(model) {
        await Promise.resolve()
        return model.name ? [] : [{ path: ['name'], message: '请输入姓名' }]
      }
    }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    const invalid = await formVm(wrapper).validate()
    expect(invalid.valid).toBe(false)
    ;(wrapper.vm as unknown as { model: { name: string } }).model.name = 'wot'
    await flush()
    const valid = await formVm(wrapper).validate()
    expect(valid).toEqual({ valid: true, errors: [] })
  })

  it('schema 同步抛错时 validate() 拒绝，且不写任何提示', async () => {
    const schema: FormSchema = {
      validate() {
        throw new Error('规则未就绪')
      }
    }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    await expect(formVm(wrapper).validate()).rejects.toMatchObject({
      name: FORM_SCHEMA_ERROR_NAME,
      message: '表单校验执行失败：规则未就绪'
    })
    await flush()
    expect(errorTexts(wrapper)).toEqual([''])
  })

  it('schema 返回拒绝的 Promise 时 validate() 同样拒绝', async () => {
    const schema: FormSchema = {
      validate: () => Promise.reject(new Error('网络失败'))
    }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    await expect(formVm(wrapper).validate()).rejects.toMatchObject({ message: '表单校验执行失败：网络失败' })
  })

  it('schema 返回非数组时拒绝，不静默当作通过', async () => {
    const schema = { validate: () => undefined as unknown as FormSchemaIssue[] }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    await expect(formVm(wrapper).validate()).rejects.toMatchObject({ name: FORM_SCHEMA_ERROR_NAME })
  })
})

describe('Form 字段过滤与路径匹配', () => {
  const schema: FormSchema = {
    validate: () => [
      { path: ['name'], message: '姓名必填' },
      { path: ['age'], message: '年龄必填' },
      { path: ['user', 'name'], message: '用户名必填' }
    ]
  }

  function mountFiltered() {
    return mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" />
          <wd-form-item title="年龄" prop="age" />
          <wd-form-item title="用户" prop="user" />
        </wd-form>
      `,
      data() {
        return { model: { name: '', age: '', user: { name: '' } }, schema }
      }
    })
  }

  it('指定单字段只返回与该字段相关的错误', async () => {
    const wrapper = mountFiltered()
    await flush()
    const result = await formVm(wrapper).validate('age')
    expect(result.errors.map((error) => error.prop)).toEqual(['age'])
  })

  it('指定字段数组按下发顺序返回所有命中项', async () => {
    const wrapper = mountFiltered()
    await flush()
    const result = await formVm(wrapper).validate(['name', 'user'])
    expect(result.errors.map((error) => error.prop)).toEqual(['name', 'user.name'])
  })

  it('父路径表单项接收子路径错误，且返回的 prop 仍是 schema 路径', async () => {
    const wrapper = mountFiltered()
    await flush()
    const result = await formVm(wrapper).validate()
    expect(result.errors.map((error) => error.prop)).toEqual(['name', 'age', 'user.name'])
    await flush()
    expect(errorTexts(wrapper)).toEqual(['姓名必填', '年龄必填', '用户名必填'])
  })

  it('子路径表单项接收父路径错误', async () => {
    const parentSchema: FormSchema = { validate: () => [{ path: ['user'], message: '用户信息不完整' }] }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="用户名" prop="user.name" />
        </wd-form>
      `,
      data() {
        return { model: { user: { name: '' } }, schema: parentSchema }
      }
    })
    await flush()
    const result = await formVm(wrapper).validate()
    expect(result.valid).toBe(false)
    await flush()
    expect(errorTexts(wrapper)).toEqual(['用户信息不完整'])
  })

  it('`user` 不会匹配 `username` 这类同前缀但不同层级的字段', async () => {
    const nearSchema: FormSchema = { validate: () => [{ path: ['user'], message: '用户必填' }] }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="用户名" prop="username" />
        </wd-form>
      `,
      data() {
        return { model: { username: '' }, schema: nearSchema }
      }
    })
    await flush()
    const result = await formVm(wrapper).validate()
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('未注册路径与无 prop 表单项都不参与匹配', async () => {
    const orphanSchema: FormSchema = { validate: () => [{ path: ['ghost'], message: '未注册字段' }] }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="无 prop" />
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '', ghost: '' }, schema: orphanSchema }
      }
    })
    await flush()
    const result = await formVm(wrapper).validate()
    expect(result).toEqual({ valid: true, errors: [] })
    expect(errorTexts(wrapper)).toEqual(['', ''])
  })
})

describe('Form 错误展示方式', () => {
  const schema: FormSchema = {
    validate: () => [
      { path: ['name'], message: '姓名第一条' },
      { path: ['name'], message: '姓名第二条' },
      { path: ['age'], message: '年龄必填' }
    ]
  }

  function mountWithErrorType(errorType: 'toast' | 'message' | 'none') {
    return mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema" :error-type="errorType">
          <wd-form-item title="年龄" prop="age" />
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '', age: '' }, schema, errorType }
      }
    })
  }

  it('message 每个表单项只展示首条消息，并保持表单项顺序', async () => {
    const wrapper = mountWithErrorType('message')
    await flush()
    const result = await formVm(wrapper).validate()
    expect(result.errors).toHaveLength(3)
    await flush()
    // 表单项顺序是 age、name；消息顺序跟随表单项，而不是 schema 顺序。
    expect(errorTexts(wrapper)).toEqual(['年龄必填', '姓名第一条'])
  })

  it('toast 只展示表单项顺序中的首条错误，且不写字段提示', async () => {
    const wrapper = mountWithErrorType('toast')
    await flush()
    await formVm(wrapper).validate()
    await flush()
    expect(toastText(wrapper)).toBe('年龄必填')
    expect(errorTexts(wrapper)).toEqual(['', ''])
  })

  it('none 不展示任何提示，但返回结果仍是失败', async () => {
    const wrapper = mountWithErrorType('none')
    await flush()
    const result = await formVm(wrapper).validate()
    expect(result.valid).toBe(false)
    expect(result.errors).toHaveLength(3)
    await flush()
    expect(errorTexts(wrapper)).toEqual(['', ''])
    expect(toastText(wrapper)).toBe('')
  })

  it('部分校验通过时只清理目标字段，不抹掉无关错误', async () => {
    const partialSchema: FormSchema = {
      validate(model) {
        const issues: FormSchemaIssue[] = []
        if (!model.name) issues.push({ path: ['name'], message: '姓名必填' })
        if (!model.age) issues.push({ path: ['age'], message: '年龄必填' })
        return issues
      }
    }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema" :reset-on-change="false">
          <wd-form-item title="姓名" prop="name" />
          <wd-form-item title="年龄" prop="age" />
        </wd-form>
      `,
      data() {
        return { model: { name: '', age: '' }, schema: partialSchema }
      }
    })
    await flush()
    await formVm(wrapper).validate()
    await flush()
    expect(errorTexts(wrapper)).toEqual(['姓名必填', '年龄必填'])
    ;(wrapper.vm as unknown as { model: { name: string } }).model.name = 'wot'
    await flush()
    const partial = await formVm(wrapper).validate('name')
    expect(partial.valid).toBe(true)
    await flush()
    expect(errorTexts(wrapper)).toEqual(['', '年龄必填'])
    const all = await formVm(wrapper).validate()
    expect(all.valid).toBe(false)
    expect(all.errors.map((error) => error.prop)).toEqual(['age'])
  })

  it('reset 只清提示，不修改 model', async () => {
    const wrapper = mountWithErrorType('message')
    await flush()
    await formVm(wrapper).validate()
    await flush()
    expect(errorTexts(wrapper)).toEqual(['年龄必填', '姓名第一条'])
    formVm(wrapper).reset()
    await flush()
    expect(errorTexts(wrapper)).toEqual(['', ''])
    expect((wrapper.vm as unknown as { model: Record<string, string> }).model).toEqual({ name: '', age: '' })
  })

  it('resetOnChange 默认清理提示；显式 false 时保留', async () => {
    const resetSchema: FormSchema = { validate: () => [{ path: ['name'], message: '姓名必填' }] }
    const makeWrapper = (resetOnChange: boolean) =>
      mount({
        components: global.components,
        template: `
          <wd-form ref="form" :model="model" :schema="schema" :reset-on-change="resetOnChange">
            <wd-form-item title="姓名" prop="name" />
          </wd-form>
        `,
        data() {
          return { model: { name: '' }, schema: resetSchema, resetOnChange }
        }
      })

    const defaultWrapper = makeWrapper(true)
    await flush()
    await formVm(defaultWrapper).validate()
    await flush()
    expect(errorTexts(defaultWrapper)).toEqual(['姓名必填'])
    ;(defaultWrapper.vm as unknown as { model: { name: string } }).model.name = 'a'
    await flush()
    expect(errorTexts(defaultWrapper)).toEqual([''])

    const keepWrapper = makeWrapper(false)
    await flush()
    await formVm(keepWrapper).validate()
    await flush()
    expect(errorTexts(keepWrapper)).toEqual(['姓名必填'])
    ;(keepWrapper.vm as unknown as { model: { name: string } }).model.name = 'a'
    await flush()
    expect(errorTexts(keepWrapper)).toEqual(['姓名必填'])
  })
})

describe('Form 动态字段、重复 prop 与嵌套', () => {
  it('v-if 卸载后不参与校验，重新显示后再次参与', async () => {
    const schema: FormSchema = {
      validate: () => [
        { path: ['name'], message: '姓名必填' },
        { path: ['age'], message: '年龄必填' }
      ]
    }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" />
          <wd-form-item v-if="showAge" title="年龄" prop="age" />
        </wd-form>
      `,
      data() {
        return { model: { name: '', age: '' }, showAge: false, schema }
      }
    })
    await flush()
    const hidden = await formVm(wrapper).validate()
    expect(hidden.errors.map((error) => error.prop)).toEqual(['name'])
    ;(wrapper.vm as unknown as { showAge: boolean }).showAge = true
    await flush()
    const shown = await formVm(wrapper).validate()
    expect(shown.errors.map((error) => error.prop)).toEqual(['name', 'age'])
  })

  it('v-show 隐藏时仍保留注册并参与校验', async () => {
    const schema: FormSchema = { validate: () => [{ path: ['age'], message: '年龄必填' }] }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item v-show="showAge" title="年龄" prop="age" />
        </wd-form>
      `,
      data() {
        return { model: { age: '' }, showAge: false, schema }
      }
    })
    await flush()
    const result = await formVm(wrapper).validate()
    expect(result.valid).toBe(false)
    await flush()
    expect(errorTexts(wrapper)).toEqual(['年龄必填'])
  })

  it('prop 动态变化后按新路径参与匹配', async () => {
    const schema: FormSchema = {
      validate: () => [
        { path: ['first'], message: '第一个字段错误' },
        { path: ['second'], message: '第二个字段错误' }
      ]
    }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="动态字段" :prop="current" />
        </wd-form>
      `,
      data() {
        return { model: { first: '', second: '' }, schema, current: 'first' }
      }
    })
    await flush()
    const first = await formVm(wrapper).validate()
    expect(first.errors.map((error) => error.prop)).toEqual(['first'])
    ;(wrapper.vm as unknown as { current: string }).current = 'second'
    await flush()
    const second = await formVm(wrapper).validate()
    expect(second.errors.map((error) => error.prop)).toEqual(['second'])
    await flush()
    expect(errorTexts(wrapper)).toEqual(['第二个字段错误'])
  })

  it('重复 prop 共用一个消息键：结果只出现一次，两个表单项都显示同一条消息', async () => {
    const schema: FormSchema = { validate: () => [{ path: ['name'], message: '姓名必填' }] }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="姓名一" prop="name" />
          <wd-form-item title="姓名二" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    const result = await formVm(wrapper).validate()
    expect(result.errors.map((error) => error.prop)).toEqual(['name'])
    await flush()
    // 旧实现按 prop 作为消息键，重复 prop 共享一个键，因此两个表单项都读到同一条消息。
    expect(errorTexts(wrapper)).toEqual(['姓名必填', '姓名必填'])
  })

  it('嵌套 Form 各自校验，互不清除对方提示', async () => {
    const outerSchema: FormSchema = { validate: () => [{ path: ['outer'], message: '外层必填' }] }
    const innerSchema: FormSchema = { validate: () => [{ path: ['inner'], message: '内层必填' }] }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="外层" prop="outer" />
          <wd-form ref="innerForm" :model="model" :schema="innerSchema">
            <wd-form-item title="内层" prop="inner" />
          </wd-form>
        </wd-form>
      `,
      data() {
        return { model: { outer: '', inner: '' }, schema: outerSchema, innerSchema }
      }
    })
    await flush()
    const innerForm = wrapper.findComponent({ ref: 'innerForm' }).vm as unknown as FormExpose
    const outer = await formVm(wrapper).validate()
    const inner = await innerForm.validate()
    expect(outer.errors.map((error) => error.prop)).toEqual(['outer'])
    expect(inner.errors.map((error) => error.prop)).toEqual(['inner'])
    await flush()
    expect(errorTexts(wrapper)).toEqual(['外层必填', '内层必填'])
  })
})

describe('Form 异步校验的陈旧结果与并发', () => {
  it('reset 之后旧结果不写回，但调用方 Promise 仍然结束并返回真实结果', async () => {
    const { schema, calls } = createDeferredSchema()
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    const pending = formVm(wrapper).validate()
    formVm(wrapper).reset()
    calls[0].resolve([{ path: ['name'], message: '姓名必填' }])
    const result = await pending
    expect(result.valid).toBe(false)
    await flush()
    expect(errorTexts(wrapper)).toEqual([''])
  })

  it('模型变更后旧结果不写回（resetOnChange=false 也失效）', async () => {
    const { schema, calls } = createDeferredSchema()
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema" :reset-on-change="false">
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    const pending = formVm(wrapper).validate()
    ;(wrapper.vm as unknown as { model: { name: string } }).model.name = 'wot'
    await flush()
    calls[0].resolve([{ path: ['name'], message: '姓名必填' }])
    await pending
    await flush()
    expect(errorTexts(wrapper)).toEqual([''])
  })

  it('schema 替换后旧 schema 的结果不写回', async () => {
    const { schema, calls } = createDeferredSchema()
    const nextSchema: FormSchema = { validate: () => [] }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    const pending = formVm(wrapper).validate()
    ;(wrapper.vm as unknown as { schema: FormSchema }).schema = nextSchema
    await flush()
    calls[0].resolve([{ path: ['name'], message: '旧规则错误' }])
    await pending
    await flush()
    expect(errorTexts(wrapper)).toEqual([''])
  })

  it('组件卸载后旧结果不写回也不抛出', async () => {
    const { schema, calls } = createDeferredSchema()
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    const pending = formVm(wrapper).validate()
    wrapper.unmount()
    calls[0].resolve([{ path: ['name'], message: '姓名必填' }])
    // 结果按解析时的注册集合计算：卸载后没有可展示字段，因此 valid 为 true（与旧实现一致），
    // 但 Promise 必须结束且不抛错。
    await expect(pending).resolves.toEqual({ valid: true, errors: [] })
  })

  it('不同字段并发：后发起先返回时，两个字段都写入各自的错误', async () => {
    const { schema, calls } = createDeferredSchema()
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" />
          <wd-form-item title="年龄" prop="age" />
        </wd-form>
      `,
      data() {
        return { model: { name: '', age: '' }, schema }
      }
    })
    await flush()
    const first = formVm(wrapper).validate('name')
    const second = formVm(wrapper).validate('age')
    calls[1].resolve([{ path: ['age'], message: '年龄必填' }])
    await second
    await flush()
    expect(errorTexts(wrapper)).toEqual(['', '年龄必填'])
    calls[0].resolve([{ path: ['name'], message: '姓名必填' }])
    await first
    await flush()
    expect(errorTexts(wrapper)).toEqual(['姓名必填', '年龄必填'])
  })

  it('同一字段并发：后发起的先返回后，先发起的迟到结果不覆盖', async () => {
    const { schema, calls } = createDeferredSchema()
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    const older = formVm(wrapper).validate('name')
    const newer = formVm(wrapper).validate('name')
    calls[1].resolve([{ path: ['name'], message: '新消息' }])
    await newer
    await flush()
    expect(errorTexts(wrapper)).toEqual(['新消息'])
    calls[0].resolve([{ path: ['name'], message: '旧消息' }])
    await older
    await flush()
    expect(errorTexts(wrapper)).toEqual(['新消息'])
  })

  it('自动触发的 schema 失败只诊断一次，不产生未处理拒绝，也不写错误提示', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const schema: FormSchema = {
      validate() {
        throw new Error('change 触发失败')
      }
    }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema" validate-trigger="change">
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    ;(wrapper.vm as unknown as { model: { name: string } }).model.name = 'a'
    await flush()
    ;(wrapper.vm as unknown as { model: { name: string } }).model.name = 'b'
    await flush()
    expect(errorSpy).toHaveBeenCalledTimes(1)
    expect(errorTexts(wrapper)).toEqual([''])
    errorSpy.mockRestore()
  })

  it('解析期间卸载的表单项不再写回，其他字段不受影响', async () => {
    const { schema, calls } = createDeferredSchema()
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" />
          <wd-form-item v-if="showExtra" title="备注" prop="extra" />
        </wd-form>
      `,
      data() {
        return { model: { name: '', extra: '' }, schema, showExtra: true }
      }
    })
    await flush()
    const pending = formVm(wrapper).validate()
    ;(wrapper.vm as unknown as { showExtra: boolean }).showExtra = false
    await flush()
    calls[0].resolve([
      { path: ['name'], message: '姓名必填' },
      { path: ['extra'], message: '备注必填' }
    ])
    const result = await pending
    expect(result.valid).toBe(false)
    await flush()
    expect(errorTexts(wrapper)).toEqual(['姓名必填'])
  })
})

describe('zodAdapter', () => {
  it('从 safeParse 归一化 issue，保留数字下标并丢弃空 path/message', () => {
    const schema = zodAdapter({
      safeParse: () => ({
        success: false,
        error: {
          issues: [
            { path: ['phones', 1, 'value'], message: '号码必填' },
            { path: [], message: '空路径丢弃' },
            { path: ['skip'], message: '' }
          ]
        }
      })
    })
    expect(schema.validate({})).toEqual([{ path: ['phones', 1, 'value'], message: '号码必填' }])
  })

  it('success 时返回空数组', () => {
    const schema = zodAdapter({ safeParse: () => ({ success: true }) })
    expect(schema.validate({})).toEqual([])
  })

  // 测试 harness 只对 .vue/.uvue 做条件编译，.ts 适配器按源样执行；
  // 浏览器目标不传 jitless 的分支由 form-platform.test.ts 的源码预处理断言覆盖。
  it.skipIf(platform === 'h5')('非浏览器目标调用 safeParse 时传入 jitless:true', () => {
    const safeParse = vi.fn(() => ({ success: true }))
    const schema = zodAdapter({ safeParse })
    schema.validate({ a: 1 })
    expect(safeParse).toHaveBeenCalledWith({ a: 1 }, { jitless: true })
  })

  it('可选 isRequired 原样透传，未提供时不增设', () => {
    const withOptions = zodAdapter({ safeParse: () => ({ success: true }) }, { isRequired: (path) => path === 'name' })
    expect(withOptions.isRequired?.('name')).toBe(true)
    const withoutOptions = zodAdapter({ safeParse: () => ({ success: true }) })
    expect(withoutOptions.isRequired).toBeUndefined()
  })

  it('可作为 Form schema 驱动完整校验', async () => {
    const schema = zodAdapter(
      {
        safeParse: (model: Record<string, any>) =>
          model.name ? { success: true } : { success: false, error: { issues: [{ path: ['name'], message: '请输入姓名' }] } }
      },
      { isRequired: (path) => path === 'name' }
    )
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    const result = await formVm(wrapper).validate()
    expect(result.errors).toEqual([{ prop: 'name', message: '请输入姓名' }])
    await flush()
    const cell = wrapper.findComponent(WdCell)
    expect(cell.props('required')).toBe(true)
  })
})
