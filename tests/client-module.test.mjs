import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

test('client module registers localizable launcher and panel slots', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  let loaded
  const previousWindow = globalThis.window
  globalThis.window = { __ModuleLoader__: { load(definition) { loaded = definition } } }
  try {
    await import(`../client.js?test=${Date.now()}`)
  } finally {
    globalThis.window = previousWindow
  }
  assert.equal(loaded?.id, '@local/dsh-wisdom-quiz')

  const React = {
    createElement() { return {} },
    Fragment: Symbol('Fragment'),
    useRef() {},
    useState() {},
    useEffect() {},
    useCallback(callback) { return callback },
    useSyncExternalStore() {},
  }
  let dictionaries
  const slots = []
  const effects = []
  const plugin = loaded.factory((name) => {
    assert.equal(name, 'react')
    return React
  })
  assert.deepEqual(plugin.inject, ['slots', 'locale'])

  const ctx = {
    locale: {
      bind() { return (key) => key },
      register(namespace, values) {
        assert.equal(namespace, 'wisdomQuiz')
        dictionaries = values
        return () => {}
      },
      subscribe() { return () => {} },
      getSnapshot() { return { active: 'zh' } },
    },
    effect(callback) {
      effects.push(callback())
      return () => {}
    },
    slots: {
      inject(owner, callback) {
        slots.push(owner)
        return callback()
      },
      register(options, component) {
        slots.push(`${options.name}:${options.id}:${typeof component}`)
        return () => {}
      },
    },
  }
  plugin.apply(ctx)

  assert.equal(effects.length, 1)
  assert.deepEqual(slots, [
    'sidebar.footer.action',
    'sidebar.footer.action:wisdom-quiz-launcher:function',
    'shell.overlay',
    'shell.overlay:wisdom-quiz-panel:function',
  ])
  const zhKeys = Object.keys(dictionaries.zh).sort()
  const enKeys = Object.keys(dictionaries.en).sort()
  assert.deepEqual(enKeys, zhKeys)
  for (const key of zhKeys) {
    assert.ok(dictionaries.zh[key].length > 0, `empty zh string for ${key}`)
    assert.ok(dictionaries.en[key].length > 0, `empty en string for ${key}`)
    const placeholders = text => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort().join(',')
    assert.equal(placeholders(dictionaries.en[key]), placeholders(dictionaries.zh[key]), `placeholder mismatch for ${key}`)
  }
  for (const key of ['launcher', 'title', 'screenshot', 'end', 'answer', 'ocrTextLabel', 'stale']) {
    assert.ok(Object.hasOwn(dictionaries.zh, key), `missing dictionary key ${key}`)
  }
  assert.equal(dictionaries.zh.launcher, '傻瓜大师')
  assert.equal(dictionaries.zh.title, '傻瓜大师')
  assert.equal(dictionaries.en.launcher, '傻瓜大师')
  assert.equal(dictionaries.en.title, '傻瓜大师')
  assert.equal(Object.hasOwn(dictionaries.zh, 'countdownTitle'), false)
  assert.doesNotMatch(source, /setPhase\(['"]countdown['"]\)/)
  assert.match(source, /requestJson\('screenshot'/)
  assert.doesNotMatch(source, /getDisplayMedia/)
})

test('client bundle requires only the browser-provided React module', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  const requires = [...source.matchAll(/require\(['"]([^'"]+)['"]\)/g)].map(match => match[1])
  assert.deepEqual([...new Set(requires)], ['react'])
  assert.doesNotMatch(source, /@deepseek-ai\/dsh-client-ui-primitives/)
})
