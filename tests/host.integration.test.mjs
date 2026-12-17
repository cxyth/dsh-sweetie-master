import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import * as host from '../index.js'

const routes = new Map()
const disposers = []
const ctx = {
  effect(callback) {
    const dispose = callback()
    if (typeof dispose === 'function') disposers.push(dispose)
    return dispose
  },
  webServer: {
    register(route) {
      routes.set(route.path, route)
      return () => routes.delete(route.path)
    },
  },
}
host.apply(ctx)

const server = http.createServer(async (req, res) => {
  const pathname = new URL(String(req.url), 'http://127.0.0.1').pathname
  const route = routes.get(pathname)
  if (route === undefined) {
    res.statusCode = 404
    res.end('not found')
    return
  }
  try {
    await route.handler(req, res, { principal: { kind: 'owner' } })
  } catch (error) {
    res.statusCode = 500
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify({ ok: false, code: 'test-server-error', message: String(error) }))
  }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const origin = `http://127.0.0.1:${server.address().port}`
const post = (path, body) => fetch(`${origin}${path}`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

after(async () => {
  for (const dispose of disposers) dispose()
  await new Promise((resolve) => server.close(resolve))
})

test('registers exactly the expected owner-only routes', () => {
  assert.deepEqual([...routes.keys()].sort(), [
    '/wisdom-quiz/match',
    '/wisdom-quiz/ocr',
    '/wisdom-quiz/screenshot',
    '/wisdom-quiz/status',
  ])
  for (const route of routes.values()) {
    assert.equal(route.kind, 'exact')
    assert.equal(route.auth, 'required')
  }
})

test('status reports the bundled question-bank and OCR facts', async () => {
  const response = await fetch(`${origin}/wisdom-quiz/status`)
  assert.equal(response.status, 200)
  const payload = await response.json()
  assert.equal(payload.ok, true)
  assert.equal(payload.bank.totalLines, 775)
  assert.equal(payload.bank.uniqueQuestions, 772)
  assert.equal(payload.bank.skippedLines, 0)
  assert.equal(payload.ocr.language, 'zh-Hans-CN')
})

test('match route returns a ranked answer and rejects malformed requests', async () => {
  const response = await post('/wisdom-quiz/match', { ocrText: '智慧答题 牛顿国籍' })
  assert.equal(response.status, 200)
  const payload = await response.json()
  assert.equal(payload.ok, true)
  assert.equal(payload.candidates[0].question, '牛顿国籍')
  assert.equal(payload.candidates[0].answer, '英国')
  assert.equal(payload.candidates[0].confidence, 'high')
  assert.ok(payload.durationMs < 100)

  const empty = await post('/wisdom-quiz/match', { ocrText: '   ' })
  assert.equal(empty.status, 400)
  assert.equal((await empty.json()).code, 'bad-request')
})

test('OCR route runs Windows OCR on the PNG fixture and feeds the match route', async () => {
  if (process.platform !== 'win32') return
  const fixture = await readFile(new URL('./fixtures/sample-question.png', import.meta.url))
  const response = await post('/wisdom-quiz/ocr', {
    imageDataUrl: `data:image/png;base64,${fixture.toString('base64')}`,
  })
  assert.equal(response.status, 200, await response.clone().text())
  const ocr = await response.json()
  assert.equal(ocr.ok, true)
  assert.equal(ocr.engine, 'Windows.Media.Ocr')
  assert.equal(ocr.language, 'zh-Hans-CN')
  assert.match(ocr.text.replace(/\s+/g, ''), /强光下.*瞳孔会/)
  assert.ok(ocr.durationMs > 0)

  const matchResponse = await post('/wisdom-quiz/match', { ocrText: ocr.text })
  const match = await matchResponse.json()
  assert.equal(match.candidates[0].question, '强光下，瞳孔会')
  assert.equal(match.candidates[0].answer, '变小')
  assert.equal(match.candidates[0].confidence, 'high')
})

test('OCR route validates image payloads', async () => {
  const bad = await post('/wisdom-quiz/ocr', { imageDataUrl: 'data:image/png;base64,bm90LWEtcG5n' })
  assert.equal(bad.status, 400)
  const payload = await bad.json()
  assert.equal(payload.ok, false)
  assert.equal(payload.code, 'bad-image')
})
