import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

test('no style uses the class names Orca puts on the page itself', () => {
  const css = readFileSync(new URL('../panel/panel.css', import.meta.url), 'utf8')
  assert.doesNotMatch(css, /\.(light|dark)(?![\w-])/)
})
