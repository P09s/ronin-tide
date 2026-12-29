import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSway } from '../panel/sway.js'

function lantern() {
  const values = {}
  return { values, style: { setProperty: (name, value) => { values[name] = parseFloat(value) } } }
}
const fakeWindow = () => Object.assign(new EventTarget(), { document: new EventTarget() })

test('a hard push stays in bounds and settles back to a gentle sway', () => {
  const sway = createSway(fakeWindow()), node = lantern()
  sway.add(node)
  sway.gust(-500)
  let widest = 0, late = 0
  for (let i = 0; i < 300; i++) {
    sway.step(i / 10, 0.1) // the slowest frame the scene allows
    widest = Math.max(widest, Math.abs(node.values['--swing']))
    if (i > 200) late = Math.max(late, Math.abs(node.values['--swing']))
  }
  assert.ok(widest <= 12, `widest ${widest}`)
  assert.ok(late < 4, `still swinging ${late}`)
})
test('a removed lantern is left alone', () => {
  const sway = createSway(fakeWindow()), node = lantern()
  sway.add(node)
  sway.remove(node)
  sway.step(1, 0.03)
  assert.deepEqual(node.values, {})
})
test('the cursor swings only the lantern it brushes', () => {
  const window = fakeWindow(), sway = createSway(window), touched = lantern(), other = lantern()
  touched.getBoundingClientRect = () => ({ left: 0, right: 60, top: 40, bottom: 160 })
  other.getBoundingClientRect = () => ({ left: 200, right: 260, top: 40, bottom: 160 })
  for (const node of [touched, other]) sway.add(node)
  for (let i = 0; i < 400; i++) sway.step(0, 0.03) // let the first swing die down
  const before = [touched, other].map((node) => node.values['--swing'])
  for (const clientX of [10, 25, 40]) window.dispatchEvent(Object.assign(new Event('pointermove'), { clientX, clientY: 90 }))
  for (let i = 0; i < 5; i++) sway.step(0, 0.03)
  assert.ok(Math.abs(touched.values['--swing'] - before[0]) > 3)
  assert.ok(Math.abs(other.values['--swing'] - before[1]) < 0.5)
})
