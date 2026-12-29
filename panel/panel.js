import { DAWN_MS, headline, kindOf, MOODS, moodOf, nameOf, sortAgents, splitOld, timeText } from './mood.js'
import { outfitFor } from './outfit.js'
import { createScene } from './scene.js'
import { createSway } from './sway.js'

const $ = (id) => document.getElementById(id)
const STATE_WORDS = { working: 'Working', waiting: 'Waiting for you', blocked: 'Needs approval', done: 'Done' }
const ASKS = { waiting: 'Your turn', blocked: 'Approve' }
/** More agents than this and the lanterns shrink. */
const ROOMY = 4
const MARKS = {
  work: '<g clip-path="url(#lantern-body)"><path class="mark flow" d="M-8 24q4-6 8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0M-8 33q4-6 8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0"/></g>',
  need: '<path class="flame" d="M24 14Q33 24 32 32Q31 40 24 40Q17 40 16 32Q16 27 20 23Q20 27 23 27Q26 22 24 14z"/>',
  done: '<path class="mark" d="M16 28.500L22 34.500L33 21"/>'
}
const sway = createSway(window)
const scene = createScene(document, window, { onFrame: sway.step })
const orca = window.orca

let agents = []
let terminals = []
let current = null
let latest = 0
let loaded = false
let note = 'Start an agent here to light a lantern.'

/** Lanterns are kept and updated in place, so each one goes on swinging as its agent changes. */
const rows = new Map()

function createRow() {
  const item = document.createElement('li')
  item.innerHTML = `<i class="lampglow"></i>
    <svg class="lantern" viewBox="0 0 48 64" aria-hidden="true">
      <path class="tassel" d="M24 50V64M20 52V60M28 52V60"/>
      <path class="shell" d="M13 9Q3 16 3 28T13 47H35Q45 40 45 28T35 9z"/>
      <path class="rib" d="M7 16H41M4 22H44M3 28H45M4 34H44M7 40H41"/>
      <g class="sign"></g>
      <path class="cap" d="M12 4H36V10H12zM12 46H36V52H12z"/><path class="trim" d="M12 8.500H36V10H12zM12 46H36V47.500H12z"/>
    </svg>
    <div class="slip"><b></b><small></small><span class="quiet"></span></div>`
  sway.add(item)
  return item
}

function updateRow(item, agent, now) {
  const kind = kindOf(agent)
  if (item.dataset.kind !== kind) {
    item.dataset.kind = kind
    item.querySelector('.sign').innerHTML = MARKS[kind]
    sway.setUrgent(item, kind === 'need')
  }
  item.toggleAttribute('data-low', kind === 'done' && now - agent.stateStartedAt >= DAWN_MS)
  const words = STATE_WORDS[agent.state] ?? agent.state
  const name = nameOf(agent, terminals)
  item.title = `${name}\n${words}, ${timeText(agent, now)}`
  item.querySelector('b').textContent = name
  item.querySelector('small').textContent = ASKS[agent.state] ?? timeText(agent, now)
  item.querySelector('.quiet').textContent = words
}

function renderList(shown, now) {
  const list = $('agents'), seen = new Set()
  list.toggleAttribute('data-crowd', shown.length > ROOMY)
  list.style.setProperty('--count', shown.length)
  sortAgents(shown).forEach((agent, index) => {
    const base = agent.terminalId ?? agent.sessionId ?? agent.agent ?? 'agent'
    let key = base
    for (let copy = 2; seen.has(key); copy++) key = `${base}#${copy}`
    seen.add(key)
    if (!rows.has(key)) rows.set(key, createRow())
    const item = rows.get(key)
    updateRow(item, agent, now)
    item.style.zIndex = shown.length - index
    if (list.children[index] !== item) list.insertBefore(item, list.children[index] ?? null)
  })
  for (const [key, item] of rows) if (!seen.has(key)) { item.remove(); sway.remove(item); rows.delete(key) }
}

let outfit = 'water'
function dress() {
  const next = outfitFor(getComputedStyle(document.documentElement).getPropertyValue('--orca-background'))
  if (next !== outfit) scene.setOutfit(outfit = next)
}

function render() {
  dress()
  const now = Date.now()
  const choice = document.querySelector('input[name=scene]:checked').value
  document.documentElement.dataset.scene = choice
  const mood = MOODS.includes(choice) ? choice : moodOf(agents, now)
  if (mood !== current) {
    // Opening the panel on finished work shows the sunrise; only a change earns the cut.
    const strike = mood === 'dawn' && loaded
    if (strike) sway.gust(-60)
    scene.setMood(mood, { strike, agents: agents.filter((a) => a.state === 'working').length || 1 })
    current = mood
  }
  const words = headline(agents, now)
  if ($('headline').textContent !== words) $('headline').textContent = words
  const { shown, older } = splitOld(agents, now)
  renderList(shown, now)
  $('earlier').textContent = older ? `${older} finished earlier` : ''
  $('note').textContent = note
  $('note').hidden = shown.length > 0
}

/** Fades start once the first real picture has been painted. */
function opened() {
  requestAnimationFrame(() => requestAnimationFrame(() => delete document.documentElement.dataset.opening))
}

async function refresh() {
  const call = ++latest
  try {
    const [result, context] = await Promise.all([
      orca.host.call('agents.list'),
      // Only for terminal titles; the list still works without them.
      orca.host.call('workspace.readContext').catch(() => null)
    ])
    if (call !== latest) return
    agents = result.agents
    terminals = context?.terminals ?? []
    note = 'Start an agent here to light a lantern.'
  } catch {
    if (call !== latest) return
    agents = []
    note = 'Orca did not share the agent list. Reopen this panel to try again.'
  }
  render()
  loaded = true
  opened()
}

function openPicker(open) {
  $('scenes').hidden = !open
  $('pick').setAttribute('aria-expanded', String(open))
}
$('pick').addEventListener('click', () => openPicker($('scenes').hidden))
$('scenes').addEventListener('change', render)
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || $('scenes').hidden) return
  openPicker(false)
  $('pick').focus()
})
render()
orca?.on('theme', dress)
// The full-size tab is an editor, and Orca expects an editor to ask for its file.
void orca?.document?.get?.().catch(() => {})
if (orca?.host.has('agents.list')) {
  orca.on('agent.status.changed', refresh)
  orca.on('workspace.changed', refresh)
  void refresh()
} else {
  note = 'This version of Orca cannot share agent status. You can still pick a scene.'
  render()
  opened()
}
// Moves the elapsed times on and lets the sunrise end.
const clock = window.setInterval(render, 15_000)
window.addEventListener('pagehide', () => { window.clearInterval(clock); scene.dispose(); sway.dispose() })
