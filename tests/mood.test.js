import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DAWN_MS, elapsed, headline, kindOf, moodOf, nameOf, RECENT_MS, sortAgents, splitOld, timeText } from '../panel/mood.js'

const now = 10_000_000
const agent = (state, ago = 0) => ({ state, stateStartedAt: now - ago })

test('no agents is night', () => {
  assert.equal(moodOf([], now), 'night')
  assert.equal(headline([], now), 'All quiet')
})
test('an agent that needs you outranks working and done', () => {
  for (const state of ['waiting', 'blocked']) {
    const agents = [agent('working'), agent(state), agent('done')]
    assert.equal(moodOf(agents, now), 'ember')
    assert.equal(headline(agents, now), '1 agent needs you')
  }
})
test('working outranks done and is counted', () => {
  const agents = [agent('done'), agent('working'), agent('working')]
  assert.equal(moodOf(agents, now), 'tide')
  assert.equal(headline(agents, now), '2 working')
})
test('sunrise ends after a few minutes', () => {
  assert.equal(moodOf([agent('done', DAWN_MS - 1)], now), 'dawn')
  assert.equal(moodOf([agent('done', DAWN_MS)], now), 'night')
  assert.equal(headline([agent('done', DAWN_MS)], now), 'All quiet')
})
test('agents that need you are listed first, without changing the input', () => {
  const agents = [agent('done'), agent('working'), agent('waiting'), agent('blocked')]
  assert.deepEqual(sortAgents(agents).map((a) => a.state), ['blocked', 'waiting', 'working', 'done'])
  assert.equal(agents[0].state, 'done')
})
test('elapsed time reads naturally', () => {
  assert.equal(elapsed(now - 5_000, now), 'now')
  assert.equal(elapsed(now - 4 * 60_000, now), '4m')
  assert.equal(elapsed(0, 125 * 60_000), '2h 5m')
  assert.equal(elapsed(now + 5_000, now), 'now')
  assert.equal(elapsed(undefined, now), '')
})
test('finished agents drop off the list after an hour, working ones never do', () => {
  const { shown, older } = splitOld([agent('done', RECENT_MS), agent('done', RECENT_MS - 1), agent('working', RECENT_MS * 9)], now)
  assert.equal(older, 1)
  assert.deepEqual(shown.map((a) => a.state), ['done', 'working'])
})
test('an agent is named by its task, then titles, then its own name', () => {
  const terminals = [{ id: 't1', title: 'Fix login' }, { id: 't2' }]
  assert.equal(nameOf({ agent: 'claude', terminalId: 't1', title: null, task: { title: 'Ship it' } }, terminals), 'Ship it')
  assert.equal(nameOf({ agent: 'claude', terminalId: 't1', title: null }, terminals), 'Fix login')
  assert.equal(nameOf({ agent: 'claude', terminalId: 't2', title: null }, terminals), 'Claude')
  assert.equal(nameOf({ agent: null, terminalId: null, title: null }, terminals), 'Agent')
})
test('times say how long ago work finished, and how long it has run', () => {
  assert.equal(timeText(agent('done', 4 * 60_000), now), '4m ago')
  assert.equal(timeText(agent('done'), now), 'just now')
  assert.equal(timeText(agent('working', 4 * 60_000), now), '4m')
})
test('both kinds of waiting look like they need you', () => {
  assert.deepEqual(['waiting', 'blocked', 'working', 'done'].map((s) => kindOf(agent(s))), ['need', 'need', 'work', 'done'])
})
