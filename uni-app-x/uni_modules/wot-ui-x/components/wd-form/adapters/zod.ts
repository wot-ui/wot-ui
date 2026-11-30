import type { FormSchema, FormSchemaIssue } from '../types'

/**
 * zod 结构适配器：只依赖 `safeParse` 的形状，不把 zod 变成组件的运行时依赖。
 * 与旧版一致使用 safeParse（不是 safeParseAsync），并保留：
 * - 非浏览器平台传入 `jitless` 选项。旧源码按 H5 宏排除浏览器；uni-app x 没有 H5 宏、
 *   浏览器目标是 WEB，所以下方同时排除 H5 与 WEB 两个宏，保持“浏览器不传 jitless”的旧意图；
 * - path 中数字保留为 number，其余转 string；
 * - 空 path/空 message 的 issue 被丢弃；
 * - 可选透传 isRequired。
 */
type ZodLikeIssue = {
  path?: PropertyKey[]
  message?: string
  code?: string
  received?: string
}

type ZodLikeSafeParseResult = {
  success: boolean
  error?: {
    issues?: ZodLikeIssue[]
  }
}

type ZodLikeParseContext = {
  jitless?: boolean
}

type ZodLikeSchema = {
  safeParse: (model: Record<string, any>, context?: ZodLikeParseContext) => ZodLikeSafeParseResult
}

type ZodAdapterOptions = {
  isRequired?: FormSchema['isRequired']
}

function normalizeIssues(result: ZodLikeSafeParseResult): FormSchemaIssue[] {
  if (result.success || !result.error?.issues) return []
  return result.error.issues
    .filter((issue) => Array.isArray(issue.path) && issue.path.length > 0 && issue.message)
    .map((issue) => ({
      path: (issue.path as PropertyKey[]).map((item) => (typeof item === 'number' ? item : String(item))),
      message: issue.message as string
    }))
}

export function zodAdapter(schema: ZodLikeSchema, options: ZodAdapterOptions = {}): FormSchema {
  const formSchema: FormSchema = {
    validate(model) {
      return normalizeIssues(
        schema.safeParse(
          model,
          // #ifndef H5
          // #ifndef WEB
          { jitless: true }
          // #endif
          // #endif
        )
      )
    }
  }
  if (options.isRequired) {
    formSchema.isRequired = options.isRequired
  }
  return formSchema
}
