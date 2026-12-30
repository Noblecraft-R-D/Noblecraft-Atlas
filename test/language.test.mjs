import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import cfg from '../atlas/config.js'
import { localeFor, msg } from '../atlas/js/i18n.js'
import { html, set } from '../atlas/js/ui.js'

const atlas = new URL('../atlas/', import.meta.url)
const en = localeFor('en')
const zh = localeFor('zh-CN')

test('English is the default, including for old or unrecognized configurations', () => {
  assert.equal(cfg.language, 'en')
  assert.equal(msg.lang, 'en')
  assert.equal(cfg.flights.title, '')
  for (const code of [undefined, null, '', 'en', 'unknown']) assert.equal(localeFor(code).lang, 'en')
  for (const code of ['zh-CN', 'zh', 'zh-Hans', 'zh_cn']) assert.equal(localeFor(code).lang, 'zh-CN')
})

test('dynamic text follows the interface language without rewriting user content', () => {
  assert.equal(en.blocks(1.2), '1 block')
  assert.equal(en.blocks(0), '0 blocks')
  assert.equal(en.relative('白石堡', 'S', 195), '195 blocks S of 白石堡')
  assert.equal(zh.relative('Highkeep', '南', 195), 'Highkeep 南侧 195 格')
  assert.equal(zh.blocks(11053), '11,053 格')
  assert.equal(en.destinationCount(1), '1 destination')
  assert.equal(en.destinationCount(4), '4 destinations')
  assert.equal(zh.destinationCount(4), '4 个目的地')
  assert.equal(en.cooldown(1), 'Try again in 1 second.')
  assert.equal(zh.cooldown(3), '再等 3 秒才能发言')
  assert.equal(en.lineName('Blue Line'), 'Blue Line')
  assert.equal(zh.lineName('东'), '东线')
  assert.equal(en.weather('17:00', en.rain), 'In-game time 17:00, Rain')
  assert.equal(zh.weather('17:00', zh.rain), '游戏内时间 17:00，雨')
  for (const lang of [en, zh]) {
    const el = {}
    set(el, html`<p>${lang.noResults('<img src=test>')}</p>`)
    assert.doesNotMatch(el.innerHTML, /<img/)
    assert.match(el.innerHTML, /&#60;img src=test&#62;/)
  }
})

test('all JavaScript and static HTML message keys resolve in both languages', async () => {
  const page = await readFile(new URL('index.html', atlas), 'utf8')
  const keys = new Set([...page.matchAll(/data-i18n(?:-label)?="(\w+)"/g)].map(m => m[1]))
  assert.ok(keys.has('search'))
  const files = await readdir(new URL('js/', atlas))
  for (const file of files.filter(name => name.endsWith('.js'))) {
    const source = await readFile(new URL('js/' + file, atlas), 'utf8')
    for (const [, key] of source.matchAll(/\bmsg\.(\w+)/g)) keys.add(key)
  }
  for (const key of keys) {
    assert.ok(Object.hasOwn(en, key) && en[key], key)
    assert.ok(Object.hasOwn(zh, key) && zh[key], key)
    if (typeof en[key] === 'string') assert.doesNotMatch(en[key], /\p{Script=Han}/u)
  }
  assert.doesNotMatch(page, /\p{Script=Han}/u)
})
