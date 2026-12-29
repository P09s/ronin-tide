import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const load = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'))
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
const readable = (label, text, surface) =>
  assert.ok(contrast(text, surface) >= 4.5, `${label}: ${contrast(text, surface).toFixed(2)}`)

for (const theme of ['water', 'flame', 'wisteria']) test(`${theme} app text is readable on its surfaces`, () => {
  const { tokens, tokenColors } = load(`themes/${theme}.json`)
  for (const [name, text] of Object.entries(tokens)) {
    const surface = tokens[name.replace(/-foreground$/, '')]
    if (name.endsWith('-foreground') && surface && name !== '--foreground') readable(name, text, surface)
  }
  for (const surface of ['--background', '--card', '--popover', '--sidebar', '--editor-surface']) {
    readable(`text on ${surface}`, tokens['--foreground'], tokens[surface])
    readable(`muted on ${surface}`, tokens['--muted-foreground'], tokens[surface])
  }
  readable('link', tokens['--text-link'], tokens['--background'])
  for (const name of ['added', 'modified', 'deleted', 'renamed', 'untracked']) readable(`git ${name}`, tokens[`--git-decoration-${name}`], tokens['--sidebar'])
  for (const rule of tokenColors) readable(String(rule.scope), rule.settings.foreground, tokens['--editor-surface'])
})
for (const theme of ['water', 'flame', 'wisteria']) test(`every ${theme} terminal colour is readable`, () => {
  const { terminal } = load(`terminal/${theme}.json`)
  for (const [name, colour] of Object.entries(terminal))
    if (!['background', 'cursorAccent', 'selectionBackground', 'selectionForeground'].includes(name)) readable(name, colour, terminal.background)
  readable('selection', terminal.selectionForeground, terminal.selectionBackground)
})
test('beam and name slip text is readable in every scene', () => {
  const css = readFileSync(new URL('../panel/panel.css', import.meta.url), 'utf8')
  const value = (name, from = css) => from.match(new RegExp(`--${name}: (#[0-9a-f]{6})`))?.[1]
  const beams = [...css.matchAll(/--panel: (#[0-9a-f]{6})/g)].map((match) => match[1])
  assert.equal(beams.length, 6)
  for (const [i, beam] of beams.slice(0, 4).entries()) for (const name of ['text', 'soft']) readable(`${name} on beam ${i}`, value(name), beam)
  for (const outfit of ['flame', 'wisteria']) {
    const rule = css.match(new RegExp(`\\[data-outfit='${outfit}'\\] \\{ (--panel[^}]+)`))[1]
    for (const name of ['text', 'soft']) readable(`${name} on ${outfit} beam`, value(name, rule) ?? value(name), value('panel', rule))
  }
  for (const name of ['inkText', 'inkSoft', 'inkNeed']) readable(`${name} on a slip`, value(name), value('paper'))
})

test('icons show up on every sidebar, and every mapped icon exists', () => {
  const sidebars = ['water', 'flame', 'wisteria'].map((theme) => load(`themes/${theme}.json`).tokens['--sidebar'])
  for (const name of readdirSync(new URL('../icons/', import.meta.url)).filter((file) => file.endsWith('.svg'))) {
    const fill = readFileSync(new URL(`../icons/${name}`, import.meta.url), 'utf8').match(/fill="(#[0-9a-f]{6})"/)[1]
    for (const sidebar of sidebars) assert.ok(contrast(fill, sidebar) >= 2.8, `${name} on ${sidebar}: ${contrast(fill, sidebar).toFixed(2)}`)
  }
  const { icons, fileNames, fileExtensions, folderNames, folderNamesExpanded } = load('icons/theme.json')
  for (const map of [icons, fileNames, fileExtensions, folderNames, folderNamesExpanded])
    for (const path of Object.values(map)) assert.ok(existsSync(new URL(`../${path}`, import.meta.url)), path)
})
