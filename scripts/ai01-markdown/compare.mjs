import { createRequire } from 'node:module'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'

const tools = resolve('.cache/ai01')
const load = createRequire(resolve(tools, 'compare.cjs'))
const { buildSync, version } = load('esbuild')
const markdownIt = load('markdown-it')({ html: false })
const { marked } = load('marked')
const snarkdown = load('snarkdown')
const streaming = await import(pathToFileURL(resolve(tools, 'node_modules/streaming-markdown/smd.js')))

function size(contents, resolveDir = tools) {
  const result = buildSync({
    stdin: { contents, resolveDir },
    tsconfigRaw: {},
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    target: 'es2020',
    minify: true,
    metafile: true
  })
  const bytes = result.outputFiles[0].contents
  const modules = Object.values(result.metafile.outputs)[0].inputs
  return { modules: Object.keys(modules).filter((key) => key !== '<stdin>').length, min: bytes.length, gzip: gzipSync(bytes).length }
}

function time(run) {
  for (let warmup = 0; warmup < 8; warmup++) run()
  const samples = []
  for (let sample = 0; sample < 40; sample++) {
    const start = performance.now()
    run()
    samples.push(performance.now() - start)
  }
  samples.sort((left, right) => left - right)
  return { medianMs: +((samples[19] + samples[20]) / 2).toFixed(3), p95Ms: +samples[37].toFixed(3) }
}

const help = 'https://example.com/help'
const photo = 'https://example.com/photo.png'
const raw = '<b>text</b>'
const partial = `[go](${help}`
const late = `[go][doc]\n\n[doc]: ${help}`
const heading = 'Heading\n====='
const table = '| A | B |\n| --- | --- |\n| x | y |'
const sample = `# 标题\n\n> 早上好 🌅\n\n- **重点**\n- [go](${help})\n\n${table}\n\n\`\`\`ts\nconst value = 1\n\`\`\`\n\n`.repeat(32)

function events(chunks, finish = true) {
  const tags = []
  const urls = []
  const links = []
  const stack = []
  let text = ''
  const parser = streaming.parser({
    data: null,
    add_token: (_, token) => {
      tags.push(token)
      stack.push({ token, start: text.length })
    },
    end_token: () => stack.pop(),
    add_text: (_, value) => (text += value),
    set_attr: (_, type, value) => {
      if (type === streaming.HREF || type === streaming.SRC) urls.push(value)
      const active = stack.at(-1)
      if (type === streaming.HREF && active?.token === streaming.LINK) links.push([text.slice(active.start), value])
    }
  })
  for (const chunk of chunks) streaming.parser_write(parser, chunk)
  if (finish) streaming.parser_end(parser)
  return { tags, urls, links, text }
}

const candidates = [
  ['snarkdown', 'default', snarkdown],
  ['marked', 'marked', (source) => marked.parse(source)],
  ['markdown-it', 'default', (source) => markdownIt.render(source)],
  ['streaming-markdown', 'parser, parser_write, parser_end', (source) => events([source])]
]

if (!process.argv.includes('--baseline')) {
  const { parseMarkdown, MarkdownStream } = createRequire(import.meta.url)('./markdown.ts')
  candidates.push(['ai01', 'parseMarkdown, MarkdownStream, compileSnapshot', (source) => parseMarkdown(source).content])
  const spaces = '# a' + ' '.repeat(8100) + 'n'
  const headingTime = time(() => parseMarkdown(spaces))
  console.log('heading', spaces.length, headingTime)
  for (const [label, input, step] of [
    ['typical', sample, 64],
    ['tail', '文'.repeat(64000), 1]
  ]) {
    function replay() {
      const stream = new MarkdownStream()
      const token = stream.start()
      for (let offset = 0; offset < input.length; offset += step) {
        stream.append(token, input.slice(offset, offset + step))
        stream.preview(token)
      }
      return stream.finish(token)
    }
    assert.deepEqual(replay(), parseMarkdown(input), `Replay mismatch: ${label}`)
    console.log('replay', label, input.length, step, time(replay))
  }
}

console.log(process.version, process.platform, process.arch, 'esbuild', version, 'UTF-16', sample.length)
for (const [name, imports, parse] of candidates) {
  const local = name === 'ai01'
  const esm = local ? './markdown.ts' : name
  const bundle = size(`export { ${imports} } from '${esm}'`, local ? resolve('scripts/ai01-markdown') : tools)
  function probe(source, tag, expected, token) {
    const output = parse(source)
    if (typeof output === 'string') {
      if (tag === 'a') return output.includes(`<a href="${expected}">go</a>`)
      if (tag === 'href') return output.includes(`href="${expected}"`)
      if (tag === 'img') return output.includes(`src="${expected}"`)
      return output.includes(expected || `<${tag}`)
    }
    if (tag === 'a') return output.links.some(([label, target]) => label === 'go' && target === expected)
    if (token) return output.tags.includes(token)
    return tag === 'text' ? output.text === raw : output.urls.includes(expected)
  }
  const partialActive = name === 'streaming-markdown' ? events([partial], false).urls.length > 0 : parse(partial).includes('href=')
  const checks = {
    direct: probe(`${partial})`, 'a', help),
    partialInert: !partialActive,
    late: probe(late, 'a', help),
    setext: probe(heading, 'h1', '', streaming.HEADING_1),
    table: probe(table, 'table', '', streaming.TABLE),
    literal: probe(raw, 'text', '&lt;b&gt;text&lt;/b&gt;'),
    image: probe(`![pic](${photo})`, 'img', photo),
    schemeFiltered: !probe('[x](javascript:test)', 'href', 'javascript:test')
  }
  const failed = Object.keys(checks).filter((key) => !checks[key])
  console.log(name, JSON.stringify({ ...bundle, ...time(() => parse(sample)), failed }))
  if (local) assert.deepEqual(failed, [])
}
for (const input of [late, heading, table, partial + ')']) {
  const full = events([input])
  assert.deepEqual(events(input.split('')), full)
}
console.log('streaming-markdown: four single-unit event replays matched their own full parse')
