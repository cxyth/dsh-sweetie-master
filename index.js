/**
 * Host half of the Wisdom Quiz plugin.
 *
 * It owns a small local question-bank vector index, two owner-only HTTP routes
 * on the DSH Web server, and a Windows.Media.Ocr bridge. Screenshots and OCR
 * text never leave the machine; no model or third-party service is called.
 */

import { execFile } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildIndex } from './lib/matcher.js'

export const name = 'wisdom-quiz'
export const inject = ['webServer']

const HERE = dirname(fileURLToPath(import.meta.url))
const BASE = '/wisdom-quiz'
const STATUS_PATH = `${BASE}/status`
const OCR_PATH = `${BASE}/ocr`
const MATCH_PATH = `${BASE}/match`
const SCREENSHOT_PATH = `${BASE}/screenshot`
const OCR_LANGUAGE = 'zh-Hans-CN'
const OCR_TIMEOUT_MS = 25_000
const CAPTURE_TIMEOUT_MS = 120_000
const MAX_BODY_BYTES = 20 * 1024 * 1024
const MAX_IMAGE_BYTES = 15 * 1024 * 1024
const MAX_OCR_TEXT_BYTES = 64 * 1024
const TOP_K = 5
const OCR_MARKER = '__QUIZ_OCR__'
const CAPTURE_MARKER = '__QUIZ_CAPTURE__'

const sourcePath = join(HERE, 'data', 'qbank.txt')
const bank = buildIndex(readFileSync(sourcePath, 'utf8'))
const bankStatus = {
  totalLines: bank.totalLines,
  uniqueQuestions: bank.uniqueCount,
  duplicateQuestions: bank.duplicateCount,
  skippedLines: bank.skipped.length,
  source: '我的小傻瓜-智慧达人题库.txt',
}

class OcrError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'OcrError'
    this.code = code
  }
}

class SelectionError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'SelectionError'
    this.code = code
  }
}

function sendJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(payload))
}

function sendError(res, status, code, message) {
  sendJson(res, status, { ok: false, code, message })
}

function sendMethodNotAllowed(res, allow) {
  res.statusCode = 405
  res.setHeader('allow', allow)
  res.setHeader('cache-control', 'no-store')
  res.end()
}

function isJsonRequest(req) {
  return String(req.headers['content-type']).split(';', 1)[0]?.trim().toLowerCase() === 'application/json'
}

/**
 * Collect a JSON object body under a byte ceiling.
 * @returns {Promise<{ value?: Record<string, unknown>, tooLarge?: boolean, invalid?: boolean }>}
 */
async function readJsonBody(req, maxBytes) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.byteLength
    if (size > maxBytes) {
      req.resume()
      return { tooLarge: true }
    }
    chunks.push(chunk)
  }
  let value
  try {
    value = JSON.parse(Buffer.concat(chunks, size).toString('utf8'))
  } catch {
    return { invalid: true }
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return { invalid: true }
  return { value }
}

function parseOcrMarker(text) {
  return parseMarker(text, OCR_MARKER)
}

function parseMarker(text, marker) {
  const index = String(text).lastIndexOf(marker)
  if (index < 0) return null
  try {
    const value = JSON.parse(String(text).slice(index + marker.length).trim())
    return value !== null && typeof value === 'object' ? value : null
  } catch {
    return null
  }
}

function powershellPath() {
  const systemRoot = process.env.SystemRoot ?? process.env.windir ?? 'C:\\Windows'
  return join(systemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
}

function runPowerShell(args, timeoutMs = OCR_TIMEOUT_MS) {
  return new Promise((resolve) => {
    execFile(
      powershellPath(),
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', ...args],
      {
        encoding: 'utf8',
        timeout: timeoutMs,
        windowsHide: true,
        maxBuffer: 4 * 1024 * 1024,
      },
      (error, stdout, stderr) => {
        resolve({ error, stdout: String(stdout ?? ''), stderr: String(stderr ?? '') })
      },
    )
  })
}

async function runCapture(hint) {
  const directory = await mkdtemp(join(tmpdir(), 'dsh-wisdom-quiz-shot-'))
  const outputPath = join(directory, 'selection.png')
  try {
    const scriptPath = join(HERE, 'scripts', 'capture.ps1')
    const { error, stdout, stderr } = await runPowerShell([
      '-STA',
      '-File', scriptPath,
      '-OutputPath', outputPath,
      '-Hint', hint,
    ], CAPTURE_TIMEOUT_MS)
    const payload = parseMarker(stdout, CAPTURE_MARKER)
    if (payload === null) {
      const detail = String(stderr).trim().split(/\r?\n/).filter(Boolean).slice(-1)[0] ?? ''
      if (error?.killed) throw new SelectionError('screenshot-timeout', '等待框选超时，截图已取消。')
      throw new SelectionError('screenshot-failed', detail === '' ? '无法启动截图框选窗口。' : `无法启动截图框选窗口：${detail}`)
    }
    if (payload.ok !== true) {
      const code = typeof payload.code === 'string' ? payload.code : 'screenshot-failed'
      const message = typeof payload.message === 'string' ? payload.message : '截图没有完成。'
      throw new SelectionError(code, message)
    }
    if (error !== null) throw new SelectionError('screenshot-failed', '截图进程异常退出。')
    const bytes = await readFile(outputPath)
    if (bytes.length === 0) throw new SelectionError('screenshot-failed', '截图为空，请重新框选。')
    if (bytes.length > MAX_IMAGE_BYTES) {
      throw new SelectionError('screenshot-too-large', '框选区域过大，请只框选题目文字后重试。')
    }
    return {
      width: Number(payload.width) || 0,
      height: Number(payload.height) || 0,
      bytes,
    }
  } finally {
    await rm(directory, { recursive: true, force: true }).catch(() => {})
  }
}

async function runOcr(imagePath) {
  const scriptPath = join(HERE, 'scripts', 'ocr.ps1')
  const { error, stdout, stderr } = await runPowerShell([
    '-File', scriptPath,
    '-ImagePath', imagePath,
    '-Language', OCR_LANGUAGE,
  ])
  const payload = parseOcrMarker(stdout)
  if (payload === null) {
    const detail = String(stderr).trim().split(/\r?\n/).filter(Boolean).slice(-1)[0] ?? ''
    if (error?.killed) throw new OcrError('ocr-timeout', '文字识别超时，请缩小框选范围后重试。')
    throw new OcrError('ocr-failed', detail === '' ? 'Windows OCR 没有返回可读取的结果。' : `Windows OCR 启动失败：${detail}`)
  }
  if (payload.ok !== true) {
    const code = typeof payload.code === 'string' ? payload.code : 'ocr-failed'
    const message = typeof payload.message === 'string' ? payload.message : 'Windows OCR 识别失败。'
    throw new OcrError(code, message)
  }
  if (error !== null) {
    throw new OcrError('ocr-failed', 'Windows OCR 进程异常退出。')
  }
  return payload
}

function decodeImageDataUrl(value) {
  if (typeof value !== 'string') return null
  const match = /^data:image\/(png|jpe?g);base64,([A-Za-z0-9+/=\r\n]+)$/.exec(value)
  if (match === null) return null
  let bytes
  try {
    bytes = Buffer.from(match[2], 'base64')
  } catch {
    return null
  }
  if (bytes.length === 0 || bytes.length > MAX_IMAGE_BYTES) return null
  const isJpeg = match[1] !== 'png'
  const magicOk = isJpeg
    ? bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    : bytes.length >= 8
      && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
      && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  if (!magicOk) return null
  return { bytes, extension: isJpeg ? '.jpg' : '.png' }
}

function logFailure(error) {
  console.error('[wisdom-quiz]', error instanceof Error ? error.stack ?? error.message : String(error))
}

/**
 * Register the three owner-only routes. Each route checks the owner peer so a
 * paired non-owner browser cannot run OCR or read matching results.
 */
export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    auth: 'required',
    path: STATUS_PATH,
    handler: async (req, res, peer) => {
      if (peer?.principal.kind !== 'owner') {
        sendError(res, 403, 'forbidden', '需要本机所有者的访问权限。')
        return
      }
      if (req.method !== 'GET') {
        sendMethodNotAllowed(res, 'GET')
        return
      }
      sendJson(res, 200, {
        ok: true,
        bank: bankStatus,
        ocr: {
          engine: 'Windows.Media.Ocr',
          language: OCR_LANGUAGE,
          supported: process.platform === 'win32',
        },
        topK: TOP_K,
      })
    },
  }), `wisdom-quiz: GET ${STATUS_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    auth: 'required',
    path: SCREENSHOT_PATH,
    handler: async (req, res, peer) => {
      try {
        if (peer?.principal.kind !== 'owner') {
          sendError(res, 403, 'forbidden', '需要本机所有者的访问权限。')
          return
        }
        if (req.method !== 'POST') {
          sendMethodNotAllowed(res, 'POST')
          return
        }
        if (process.platform !== 'win32') {
          sendError(res, 501, 'unsupported-platform', '截图框选目前仅支持 Windows 10/11。')
          return
        }
        if (!isJsonRequest(req)) {
          sendError(res, 415, 'unsupported-media-type', '请求必须使用 application/json。')
          return
        }
        const body = await readJsonBody(req, 8 * 1024)
        if (body.tooLarge === true) {
          sendError(res, 413, 'payload-too-large', '请求体过大。')
          return
        }
        if (body.invalid === true) {
          sendError(res, 400, 'bad-request', '请求不是合法的 JSON 对象。')
          return
        }
        const rawHint = body.value.hint
        if (rawHint !== undefined && typeof rawHint !== 'string') {
          sendError(res, 400, 'bad-request', 'hint 必须是字符串。')
          return
        }
        const hint = String(rawHint ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 160)
        const started = performance.now()
        const capture = await runCapture(hint)
        sendJson(res, 200, {
          ok: true,
          width: capture.width,
          height: capture.height,
          durationMs: Math.round(performance.now() - started),
          imageDataUrl: `data:image/png;base64,${capture.bytes.toString('base64')}`,
        })
      } catch (error) {
        if (error instanceof SelectionError) {
          const status = error.code === 'screenshot-cancelled' ? 409 : error.code === 'screenshot-timeout' ? 504 : 422
          sendJson(res, status, { ok: false, code: error.code, message: error.message })
        } else {
          logFailure(error)
          sendError(res, 500, 'internal-error', '截图时发生内部错误。')
        }
      }
    },
  }), `wisdom-quiz: POST ${SCREENSHOT_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    auth: 'required',
    path: OCR_PATH,
    handler: async (req, res, peer) => {
      try {
        if (peer?.principal.kind !== 'owner') {
          sendError(res, 403, 'forbidden', '需要本机所有者的访问权限。')
          return
        }
        if (req.method !== 'POST') {
          sendMethodNotAllowed(res, 'POST')
          return
        }
        if (process.platform !== 'win32') {
          sendError(res, 501, 'unsupported-platform', '本地文字识别目前仅支持 Windows 10/11 的 Windows.Media.Ocr。')
          return
        }
        if (!isJsonRequest(req)) {
          sendError(res, 415, 'unsupported-media-type', '请求必须使用 application/json。')
          return
        }
        const body = await readJsonBody(req, MAX_BODY_BYTES)
        if (body.tooLarge === true) {
          sendError(res, 413, 'payload-too-large', '图片过大，请缩小框选范围后重试。')
          return
        }
        if (body.invalid === true) {
          sendError(res, 400, 'bad-request', '请求不是合法的 JSON 对象。')
          return
        }
        const decoded = decodeImageDataUrl(body.value.imageDataUrl)
        if (decoded === null) {
          sendError(res, 400, 'bad-image', '请提供 PNG 或 JPEG 数据 URL（最大 15 MiB）。')
          return
        }

        const started = performance.now()
        const directory = await mkdtemp(join(tmpdir(), 'dsh-wisdom-quiz-'))
        const imagePath = join(directory, `question${decoded.extension}`)
        try {
          await writeFile(imagePath, decoded.bytes)
          const recognized = await runOcr(imagePath)
          const durationMs = Math.round(performance.now() - started)
          sendJson(res, 200, {
            ok: true,
            engine: recognized.engine,
            language: recognized.language,
            width: recognized.width,
            height: recognized.height,
            text: recognized.text,
            lines: Array.isArray(recognized.lines)
              ? recognized.lines.map(line => (typeof line?.text === 'string' ? line.text : '')).filter(Boolean)
              : [],
            durationMs,
          })
        } finally {
          await rm(directory, { recursive: true, force: true }).catch(() => {})
        }
      } catch (error) {
        if (error instanceof OcrError) {
          sendError(res, 422, error.code, error.message)
        } else {
          logFailure(error)
          sendError(res, 500, 'internal-error', '识别题目时发生内部错误。')
        }
      }
    },
  }), `wisdom-quiz: POST ${OCR_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    auth: 'required',
    path: MATCH_PATH,
    handler: async (req, res, peer) => {
      try {
        if (peer?.principal.kind !== 'owner') {
          sendError(res, 403, 'forbidden', '需要本机所有者的访问权限。')
          return
        }
        if (req.method !== 'POST') {
          sendMethodNotAllowed(res, 'POST')
          return
        }
        if (!isJsonRequest(req)) {
          sendError(res, 415, 'unsupported-media-type', '请求必须使用 application/json。')
          return
        }
        const body = await readJsonBody(req, MAX_OCR_TEXT_BYTES + 1024)
        if (body.tooLarge === true) {
          sendError(res, 413, 'payload-too-large', '识别文字过长。')
          return
        }
        if (body.invalid === true) {
          sendError(res, 400, 'bad-request', '请求不是合法的 JSON 对象。')
          return
        }
        const text = body.value.ocrText
        if (typeof text !== 'string' || text.trim() === '') {
          sendError(res, 400, 'bad-request', '缺少待匹配的 ocrText。')
          return
        }
        if (Buffer.byteLength(text, 'utf8') > MAX_OCR_TEXT_BYTES) {
          sendError(res, 413, 'payload-too-large', '识别文字过长。')
          return
        }
        const started = performance.now()
        const result = bank.match(text, { topK: TOP_K })
        const durationMs = Math.round((performance.now() - started) * 100) / 100
        sendJson(res, 200, {
          ok: true,
          durationMs,
          windows: result.windows,
          candidates: result.candidates,
          bank: { uniqueQuestions: bank.uniqueCount },
        })
      } catch (error) {
        logFailure(error)
        sendError(res, 500, 'internal-error', '匹配题库时发生内部错误。')
      }
    },
  }), `wisdom-quiz: POST ${MATCH_PATH}`)
}
