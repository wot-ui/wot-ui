const fs = require('node:fs')
const path = require('node:path')
const http = require('node:http')
const crypto = require('node:crypto')

const output = process.argv[2]
if (!output || !path.isAbsolute(output)) throw new Error('Expected absolute evidence directory')
fs.mkdirSync(output, { recursive: true })
const sample = fs.readFileSync(path.resolve(__dirname, '../../../pages/qr-code/black-mao-square.png'))
const receipts = []
const held = []
let failedOnce = false
const save = () => fs.writeFileSync(path.join(output, 'receipts.json'), JSON.stringify(receipts, null, 2))
const server = http.createServer(async (request, response) => {
  response.setHeader('Access-Control-Allow-Origin', '*')
  response.setHeader('Access-Control-Allow-Headers', 'content-type')
  response.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
  const reply = (status, value) => {
    response.writeHead(status, { 'Content-Type': 'application/json' })
    response.end(JSON.stringify(value))
  }
  if (request.method === 'OPTIONS') return reply(204, null)
  if (request.method === 'GET' && request.url === '/sample.png') {
    response.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': sample.length })
    return response.end(sample)
  }
  if (request.method === 'GET' && request.url === '/receipts') return reply(200, receipts)
  if (request.method === 'POST' && request.url === '/release') {
    for (const entry of held.splice(0)) {
      entry.receipt.released = true
      entry.receipt.responseClosed = entry.response.destroyed
      if (!entry.response.destroyed) {
        entry.response.writeHead(200, { 'Content-Type': 'application/json' })
        entry.response.end(JSON.stringify(entry.receipt))
      }
    }
    save()
    return reply(200, { released: true })
  }
  if (request.method !== 'POST' || !['/upload', '/fail-once', '/hold'].includes(request.url)) return reply(404, { error: 'unknown-route' })
  try {
    const chunks = []
    let length = 0
    for await (const chunk of request) {
      length += chunk.length
      if (length > 5 * 1024 * 1024) throw new Error('Test body exceeds 5 MiB')
      chunks.push(chunk)
    }
    const form = await new Request('http://127.0.0.1:18763/upload', {
      method: 'POST',
      headers: { 'content-type': request.headers['content-type'] || '' },
      body: Buffer.concat(chunks)
    }).formData()
    const file = form.get('file')
    if (!file || typeof file === 'string' || form.get('acceptance') !== 'wot-ui-upload-ui') throw new Error('Missing real upload form data')
    const bytes = Buffer.from(await file.arrayBuffer())
    const fail = request.url === '/fail-once' && !failedOnce
    if (fail) failedOnce = true
    const receipt = {
      sequence: receipts.length + 1,
      route: request.url,
      status: fail ? 500 : 200,
      receivedAt: new Date().toISOString(),
      name: file.name,
      size: bytes.length,
      sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
      caseId: form.get('caseId'),
      held: request.url === '/hold',
      released: false,
      responseClosed: false
    }
    fs.writeFileSync(path.join(output, `upload-${receipt.sequence}.bin`), bytes)
    receipts.push(receipt)
    save()
    if (receipt.held) {
      held.push({ response, receipt })
      response.on('close', () => {
        receipt.responseClosed = true
        save()
      })
      return
    }
    reply(receipt.status, receipt)
  } catch (error) {
    reply(400, { error: String(error) })
  }
})
server.listen(18763, '127.0.0.1', () => console.log(JSON.stringify({ ready: true, port: 18763, pid: process.pid })))
process.on('SIGTERM', () => {
  server.closeAllConnections()
  server.close(() => process.exit(0))
})
