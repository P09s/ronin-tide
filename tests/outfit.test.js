import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { BACKGROUNDS, outfitFor } from '../panel/outfit.js'

test('each theme file is recognised as its own outfit', () => {
  for (const name of Object.keys(BACKGROUNDS)) {
    const theme = JSON.parse(readFileSync(new URL(`../themes/${name}.json`, import.meta.url), 'utf8'))
    assert.equal(outfitFor(theme.tokens['--background']), name)
  }
})
test('rgb notation works, and other themes fall back to water', () => {
  assert.equal(outfitFor(' rgb(33, 26, 25)'), 'flame')
  assert.equal(outfitFor('rgb(245 241 250 / 1)'), 'wisteria')
  for (const other of ['#ffffff', '#1e1e1e', '', undefined, 'oklch(0.2 0 0)']) assert.equal(outfitFor(other), 'water')
})
