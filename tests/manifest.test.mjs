import test from 'node:test'
import assert from 'node:assert/strict'
import { access, readFile, stat } from 'node:fs/promises'
import { constants } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))

test('package manifest declares a self-contained DSH bundle and web client', async () => {
  const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
  assert.equal(pkg.name, '@local/dsh-wisdom-quiz')
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.engines.dsh, '^0.3.0-rc.3')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.equal(pkg.dsh.client.immediately, true)
  assert.deepEqual(pkg.dsh.client.inject, [
    '@deepseek-ai/dsh-client-locale',
    '@deepseek-ai/dsh-client-ui-sidebar',
    '@deepseek-ai/dsh-client-ui-renderer',
  ])
  assert.equal(pkg.exports['.'], './index.js')
  assert.equal(pkg.exports['./client'], './client.js')
  assert.equal(pkg.exports['./locale/*.json'], './locale/*.json')
  assert.equal(pkg.exports['./icon'], './icon.svg')
  assert.equal(pkg.dependencies, undefined)
  for (const relative of ['index.js', 'client.js', 'cordis.patch.yml', 'lib', 'scripts', 'data', 'locale/*.json', 'icon.svg', 'README.md']) {
    assert.ok(pkg.files.includes(relative), `files is missing ${relative}`)
  }
  for (const relative of ['index.js', 'client.js', 'cordis.patch.yml', 'lib/matcher.js', 'scripts/ocr.ps1', 'scripts/capture.ps1', 'data/qbank.txt', 'locale/zh.json', 'locale/en.json', 'icon.svg', 'README.md']) {
    await access(join(root, relative), constants.R_OK)
  }
})

test('bundle patch inserts one uniquely named plugin row', async () => {
  const patch = await readFile(join(root, 'cordis.patch.yml'), 'utf8')
  assert.match(patch, /^- insert:/m)
  assert.match(patch, /id: wisdom-quiz\b/)
  assert.match(patch, /name: '@local\/dsh-wisdom-quiz'/)
})

test('display metadata is localized and describes the shipped capability', async () => {
  for (const locale of ['zh', 'en']) {
    const values = JSON.parse(await readFile(join(root, 'locale', `${locale}.json`), 'utf8'))
    assert.ok(values.meta.title.length > 0)
    assert.ok(values.meta.description.length > 40)
    assert.equal(values.meta.detail, undefined)
    if (locale === 'zh') {
      assert.equal(values.meta.title, '傻瓜大师')
      assert.match(values.meta.description, /截图/)
      assert.match(values.meta.description, /结束/)
      assert.match(values.meta.description, /本机/)
    } else {
      assert.equal(values.meta.title, '傻瓜大师')
      assert.match(values.meta.description, /Screenshot/)
      assert.match(values.meta.description, /End/)
    }
  }
})

test('icon is a small self-contained 36px SVG without scripts or text', async () => {
  const path = join(root, 'icon.svg')
  const icon = await readFile(path, 'utf8')
  const info = await stat(path)
  assert.ok(info.size > 100 && info.size <= 256 * 1024)
  assert.match(icon, /^<svg\b/)
  assert.match(icon, /width="36" height="36" viewBox="0 0 36 36"/)
  assert.doesNotMatch(icon, /<script\b|<style\b|<text\b|<foreignObject\b|\son\w+\s*=|\shref\s*=|url\(/i)
})

test('bundled question bank is byte-identical to the supplied workspace TXT', async () => {
  const bundled = await readFile(join(root, 'data', 'qbank.txt'))
  const supplied = await readFile(join(root, '..', '我的小傻瓜-智慧达人题库.txt'))
  assert.equal(bundled.length, supplied.length)
  assert.equal(bundled.equals(supplied), true)
})
