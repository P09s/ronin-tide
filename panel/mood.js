// Pure rules: which scene the agents call for, and the words that describe it.

/** How long a finished agent keeps the sunrise up before the night returns. */
export const DAWN_MS = 3 * 60_000
export const MOODS = ['night', 'tide', 'ember', 'dawn']

const ORDER = { blocked: 0, waiting: 1, working: 2, done: 3 }
const needsYou = (agent) => agent.state === 'waiting' || agent.state === 'blocked'

/** The three ways a row can look: it needs you, it is working, or it is done. */
export const kindOf = (agent) => (needsYou(agent) ? 'need' : agent.state === 'done' ? 'done' : 'work')

/** Running time while an agent works or waits; how long ago once it is done. */
export function timeText(agent, now) {
  const text = elapsed(agent.stateStartedAt, now)
  if (agent.state !== 'done' || !text) return text
  return text === 'now' ? 'just now' : `${text} ago`
}

export function sortAgents(agents) {
  return [...agents].sort(
    (a, b) => (ORDER[a.state] ?? 9) - (ORDER[b.state] ?? 9) || b.stateStartedAt - a.stateStartedAt
  )
}

/** Finished agents stay listed for an hour; older ones are only counted. */
export const RECENT_MS = 60 * 60_000
export function splitOld(agents, now) {
  const isOld = (agent) => agent.state === 'done' && now - agent.stateStartedAt >= RECENT_MS
  return { shown: agents.filter((agent) => !isOld(agent)), older: agents.filter(isOld).length }
}

const sentenceCase = (text) => text.charAt(0).toUpperCase() + text.slice(1)

/** The task, else the agent's or its terminal's title, else the agent's own name. */
export function nameOf(agent, terminals) {
  const terminal = agent.terminalId && terminals.find((item) => item.id === agent.terminalId)
  return agent.task?.title || agent.title || (terminal && terminal.title) || sentenceCase(agent.agent || 'agent')
}

export function moodOf(agents, now) {
  if (agents.some(needsYou)) return 'ember'
  if (agents.some((agent) => agent.state === 'working')) return 'tide'
  if (agents.some((agent) => agent.state === 'done' && now - agent.stateStartedAt < DAWN_MS)) return 'dawn'
  return 'night'
}

export function headline(agents, now) {
  const waiting = agents.filter(needsYou).length
  if (waiting) return waiting === 1 ? '1 agent needs you' : `${waiting} agents need you`
  const working = agents.filter((agent) => agent.state === 'working').length
  if (working) return `${working} working`
  return moodOf(agents, now) === 'dawn' ? 'Work finished' : 'All quiet'
}

export function elapsed(since, now) {
  const minutes = Math.floor(Math.max(0, now - since) / 60_000)
  if (!Number.isFinite(minutes)) return ''
  if (minutes < 1) return 'now'
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  return hours < 24 ? `${hours}h ${minutes % 60}m` : `${Math.floor(hours / 24)}d`
}
