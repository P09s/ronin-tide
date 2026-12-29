import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { test } from 'node:test'

const file = (path) => new URL(`../${path}`, import.meta.url)

test('each background is within Orca\'s size limits and dim enough to read over', () => {
  for (const name of ['water', 'flame', 'wisteria']) {
    const { background } = JSON.parse(readFileSync(file(`themes/${name}.json`), 'utf8'))
    assert.ok(statSync(file(background.path)).size <= 2 * 1024 ** 2)
    assert.ok(statSync(file(background.videoPath)).size <= 8 * 1024 ** 2)
    // The build tones Water and Flame down itself. Wisteria is not toned: above 0.6, green text
    // over its darkest hills falls under 4.5 to 1.
    if (name === 'wisteria') assert.ok(background.opacity <= 0.6)
  }
})
