import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  QuestionIndex,
  confidenceFor,
  normalizeText,
  parseQuestionBank,
} from '../lib/matcher.js'

const source = readFileSync(new URL('../data/qbank.txt', import.meta.url), 'utf8')
const parsed = parseQuestionBank(source)
const index = new QuestionIndex(parsed)

test('parses every question-bank line and removes exact duplicate questions', () => {
  assert.equal(parsed.lineCount, 775)
  assert.equal(parsed.rows.length, 775)
  assert.equal(parsed.skipped.length, 0)
  assert.equal(index.uniqueCount, 772)
  assert.equal(index.duplicateCount, 3)
  for (const row of index.rows) {
    assert.ok(row.question.length > 0)
    assert.ok(row.answer.length > 0)
    assert.ok(row.number > 0)
  }
})

test('handles both one-space and wide-gap question/answer separators', () => {
  const singleSpace = index.rows.find(row => row.question === '蚯蚓往上爬雨水乱如麻')
  assert.equal(singleSpace?.answer, '地震')
  const wideGap = index.rows.find(row => row.question === '沉鱼落雁闭月羞花')
  assert.equal(wideGap?.answer, '西施 王昭君 貂蝉 杨玉环')
  const spacedQuestion = index.rows.find(row => row.question === '星垂平野阔 月涌大江流是谁的诗句')
  assert.equal(spacedQuestion?.answer, '杜甫')
})

test('normalization ignores whitespace, punctuation, width, and letter case', () => {
  assert.equal(normalizeText('“强光下，瞳孔会____”'), '强光下瞳孔会')
  assert.equal(normalizeText('ＡＩ的意思'), 'ai的意思')
  assert.equal(normalizeText('  AI 的意思 '), 'ai的意思')
})

test('exact question text matches the right answer', () => {
  const cases = [
    ['牛顿国籍', '英国'],
    ['三清之一', '道德天尊'],
    ['强光下，瞳孔会', '变小'],
    ['小熊猫属于什么科', '浣熊科'],
    ['沉鱼落雁闭月羞花', '西施 王昭君 貂蝉 杨玉环'],
    ['AI的意思', '人工智能'],
  ]
  for (const [question, answer] of cases) {
    const result = index.match(question, { topK: 5 })
    assert.equal(result.candidates[0]?.question, question)
    assert.equal(result.candidates[0]?.answer, answer)
    assert.equal(result.candidates[0]?.confidence, 'high')
    assert.ok(result.candidates[0]?.score >= 0.99)
  }
})

test('extra OCR UI text does not prevent the correct match', () => {
  const result = index.match('智慧答题 第3题 强光下，瞳孔会____ A变大 B变小 请选择正确答案', { topK: 5 })
  assert.equal(result.candidates[0]?.question, '强光下，瞳孔会')
  assert.equal(result.candidates[0]?.answer, '变小')
  assert.ok(result.candidates[0]?.score >= 0.7)
  assert.equal(result.candidates[0]?.confidence, 'high')
})

test('line windows recover a question that Windows OCR wraps across lines', () => {
  const result = index.match('智慧答题 第3题\n强 光 下 ， 瞳 孔 会\nA. 变 大\nB. 变 小', { topK: 5 })
  assert.equal(result.candidates[0]?.answer, '变小')
  assert.ok(result.candidates[0]?.score >= 0.75)
})

test('a small OCR character substitution still ranks the intended entry first', () => {
  const result = index.match('强光下瞳孔会交小', { topK: 5 })
  assert.equal(result.candidates[0]?.question, '强光下，瞳孔会')
  assert.equal(result.candidates[0]?.answer, '变小')
  assert.ok(result.candidates[0]?.score >= 0.8)
})

test('unrelated OCR output ranks with low confidence', () => {
  const result = index.match('完全无关的问题请问今天天气怎么样', { topK: 5 })
  assert.equal(result.candidates[0]?.confidence, 'low')
  assert.ok(result.candidates[0]?.score < 0.44)
})

test('empty text and topK bounds are safe', () => {
  assert.deepEqual(index.match('   ', { topK: 5 }).candidates, [])
  const result = index.match('牛顿国籍', { topK: 2 })
  assert.ok(result.candidates.length <= 2)
  assert.equal(result.candidates[0].answer, '英国')
  assert.equal(confidenceFor(0.62), 'high')
  assert.equal(confidenceFor(0.44), 'medium')
  assert.equal(confidenceFor(0.439), 'low')
})

test('matching is fast enough for interactive use', () => {
  const started = performance.now()
  for (let count = 0; count < 100; count += 1) {
    index.match('第3题 强光下，瞳孔会____', { topK: 5 })
  }
  const averageMs = (performance.now() - started) / 100
  assert.ok(averageMs < 25, `average match took ${averageMs.toFixed(2)} ms`)
})
