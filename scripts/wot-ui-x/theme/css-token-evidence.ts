import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import type { ComponentStyleToken } from './component-css-tokens'

// 冻结的旧试点只有逐节点颜色；新夹具按 surfaceOrder / phases 输出实际取样。
type ProbeColor = string | number[]
function hex(color: ProbeColor | undefined) {
  if (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) return color.toLowerCase()
  const rgb = typeof color === 'string' ? /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(color)?.slice(1).map(Number) : color
  return rgb?.length === 3 ? '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('') : undefined
}

interface ProbePlatform {
  colors?: Record<string, string[]>
  gesture?: { samples: number[][]; released: number[] }
  source?: { moduleDigest: string; fixture: string; stage: string }
  observed?: string[][]
  keys?: Record<
    string,
    {
      result: string
      screenshotSHA256?: Record<string, string>
      defaultDiffs?: Record<string, unknown[]>
      observed?: Record<string, unknown>
      gaps?: string[]
    }
  >
  held?: { before: string; during: string[]; after: string }
  click?: { afterLongPress: number; afterTap: number }
}
interface Evidence {
  surfaceOrder?: string[]
  phases?: string[]
  platforms: Record<string, ProbePlatform>
  productionPlusPortal?: { android: ProbePlatform }
  supportingReports?: Record<string, string[]>
}
const pilot = '2026-11-09-component-css-tokens.md'
const surfaces: Record<string, [string, string, string]> = {
  'card-bg': ['local Card', '#ce5125', '#3d527c'],
  'cell-bg': ['clickable Cell', '#b73973', '#3d527c'],
  'tag-primary-bg': ['primary dark Tag', '#167c64', '#742f61'],
  'tag-primary-light-bg': ['primary light Tag', '#64a732', '#e3c872']
}

export function verifyEvidence(report: string, names: string[], evidence: Evidence) {
  const platforms = ['h5', 'ios', 'android']
  for (const platform of platforms) {
    const probe = evidence.platforms[platform]
    assert.ok(probe, report + ' 缺少 ' + platform)
    for (const name of names) {
      const scope = report + ' / ' + platform + ' / ' + name
      const expectColor = (sample: ProbeColor | undefined, expected: string) => assert.equal(hex(sample), expected, scope + ' 取样不符')
      if (report === pilot) {
        assert.ok(['badge-primary-bg', 'button-primary-bg', 'button-primary-bg-active'].includes(name), scope + ' 不属于试点取样')
        const badge = name === 'badge-primary-bg'
        const pos = badge ? 2 : 1
        expectColor(probe.colors?.local?.[pos], badge ? '#ed8b00' : '#e5484d')
        expectColor(probe.colors?.removed?.[pos], '#9622bd')
        if (name === 'button-primary-bg-active') {
          const pressed = platform === 'h5' ? [probe.colors?.pressed?.[pos]] : probe.gesture?.samples
          assert.ok(
            pressed?.some((c) => hex(c) === '#c9363b'),
            scope + ' 缺少真实按压颜色'
          )
          expectColor(platform === 'h5' ? probe.colors?.release?.[pos] : probe.gesture?.released, '#e5484d')
        }
        continue
      }
      // 各平台必须来自同一份模块和夹具；不把缺失摘要的三份记录当作“相同”。
      for (const field of ['moduleDigest', 'fixture'] as const) {
        const sha = probe.source?.[field]
        assert.ok(sha && /^[0-9a-f]{64}$/.test(sha) && sha === evidence.platforms.h5.source?.[field], scope + ' 来源快照不一致：' + field)
      }
      const key = probe.keys?.['--wot-' + name]
      assert.ok(key && key.result === 'pass', scope + ' 未记录该键通过')
      if (platform === 'android' && evidence.productionPlusPortal) {
        assert.equal(evidence.productionPlusPortal.android.keys?.['--wot-' + name]?.result, 'pass', scope + ' 正式名单组合复验未通过')
      }
      if (/css-rollout-batch\d+(?:-[a-z\d-]+)?\.md$/.test(report)) {
        const hashes = Object.values(key.screenshotSHA256 ?? {})
        assert.ok(hashes.length >= 8 && hashes.every((v) => /^[0-9a-f]{64}$/.test(v)), scope + ' 缺少阶段截图摘要')
        assert.ok(Array.isArray(key.gaps) && key.gaps.length === 0 && Object.keys(key.observed ?? {}).length >= 6, scope + ' 阶段取样不完整')
        for (const phase of ['light', 'dark', 'configured', 'removed']) {
          const pair = key.defaultDiffs?.[phase]
          assert.ok(Array.isArray(pair) && pair.length === 2 && pair.every((v) => v === null), scope + ' 基线画面差异：' + phase)
        }
      }
      // 后续矩阵用其自身夹具的逐键三端实测判定；不套用 Card/Cell/Tag 专用颜色和节点。
      if (report !== '2026-11-09-css-rollout-first.md') continue
      if (name === 'cell-bg-active') {
        expectColor(probe.held?.before, '#b73973')
        assert.ok(
          probe.held?.during.some((v) => hex(v) === '#7d2859'),
          scope + ' 缺少真实按压颜色'
        )
        expectColor(probe.held?.after, '#b73973')
        assert.ok(probe.click && probe.click.afterTap - probe.click.afterLongPress === 1, scope + ' 后续点击未生效')
      } else {
        const mapping = surfaces[name]
        assert.ok(mapping, scope + ' 无对应的验收夹具取样')
        const [surface, local, removed] = mapping
        const index = evidence.surfaceOrder?.indexOf(surface)
        assert.ok(index !== undefined && index >= 0, scope + ' 缺少目标节点')
        const sample = (phase: string) => probe.observed?.[evidence.phases?.indexOf(phase) ?? -1]?.[index]
        for (const phase of ['local', 'themeChanged', 'restoreLocal']) expectColor(sample(phase), local)
        expectColor(sample('explicit'), '#226655')
        expectColor(sample('removed'), removed)
      }
    }
  }
}

export function checkAcceptanceEvidence(dir: string, acceptance: Record<string, string[]>) {
  function load(report: string): Evidence {
    assert.ok(report === path.basename(report) && report.endsWith('.md') && fs.existsSync(path.join(dir, report)), '缺少验收说明：' + report)
    const file = report.replace(/\.md$/, report === pilot ? '-evidence.json' : '.json')
    return JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))
  }
  for (const [report, names] of Object.entries(acceptance)) {
    assert.ok(names.length > 0, '验收名单为空：' + report)
    const data = load(report)
    verifyEvidence(report, names, data)
    for (const name of names) {
      for (const extra of data.supportingReports?.[name] ?? []) {
        assert.notEqual(extra, report, '补充场景不能引用同一份报告')
        verifyEvidence(extra, [name], load(extra))
      }
    }
  }
}

/** 新属性不能借用旧的背景截图：每端每属性独立描述实际节点、基线和兄弟。 */
export function checkStylePropertyEvidence(
  dir: string,
  acceptance: Record<string, string[]>,
  rows: Array<ComponentStyleToken & { evidenceScope?: string }>
) {
  for (const [report, names] of Object.entries(acceptance)) {
    const required = rows.filter((row) => names.includes(row.name) && row.properties?.length)
    if (!required.length) continue
    const filename = report.replace(/\.md$/, report === pilot ? '-evidence.json' : '.json')
    const data = JSON.parse(fs.readFileSync(path.join(dir, filename), 'utf8'))
    for (const row of required)
      for (const platform of ['h5', 'ios', 'android'])
        for (const property of row.properties!) {
          const scope = `${report}/${platform}/${row.name}/${property}`
          const rawCases = data.platforms?.[platform]?.keys?.['--wot-' + row.name]?.propertyEvidence?.[property]
          const cases =
            Array.isArray(rawCases) && row.evidenceScope
              ? rawCases.filter((probe: { consumer?: string }) => probe.consumer === row.evidenceScope)
              : rawCases
          assert.ok(Array.isArray(cases) && cases.length, scope + ' 缺少属性专属证据')
          for (const probe of cases) {
            assert.ok(
              typeof probe.node === 'string' && probe.node.trim() && typeof probe.state === 'string' && probe.state.trim(),
              scope + ' 缺少实际节点与状态'
            )
            for (const phase of ['light', 'dark', 'configured', 'local', 'themeChanged', 'explicit', 'removed']) {
              const sample = probe.phases?.[phase]
              for (const role of ['target', 'sibling']) {
                const measured = sample?.[role]
                assert.ok(
                  measured &&
                    ['number', 'string'].includes(typeof measured.expected) &&
                    measured.expected !== '' &&
                    (typeof measured.expected !== 'number' || Number.isFinite(measured.expected)),
                  scope + '/' + phase + ' 缺少实际取样：' + role
                )
                assert.equal(measured.actual, measured.expected, scope + '/' + phase + '/' + role + ' 属性取样不符')
              }
            }
            for (const phase of ['light', 'dark', 'configured', 'removed']) {
              const diff = probe.baselineDiffs?.[phase]
              assert.ok(
                Array.isArray(diff) && diff.length === 2 && diff.every((value: unknown) => value === null),
                scope + '/' + phase + ' 默认对照不一致'
              )
            }
            const hashes = Object.values(probe.screenshotSHA256 ?? {})
            assert.ok(
              hashes.length >= 8 && hashes.every((value) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)),
              scope + ' 缺少阶段截图摘要'
            )
          }
        }
  }
}
