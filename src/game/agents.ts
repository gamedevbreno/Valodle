import data from '../data/agents.json'
import profiles from '../data/current.json'
import { countryName } from './players'
import type { Clue } from './players'
import { dayNumber } from './daily'
import type { Role } from './types'

export interface Agent {
  /** mesmo id usado nas estatísticas do vlr.gg (ex.: kayo) */
  key: string
  name: string
  role: Role
  gender: 'F' | 'M' | 'NB'
  /** null = a Riot não diz */
  country: string | null
  /** AAAA-MM-DD */
  release: string
  kit: string[]
  icon: string
  skill: { name: string; icon: string }
  ult: string
  /** quantos pros da base têm este agente entre os 3 mais jogados da carreira */
  pros: number
}

const pros = new Map<string, number>()
for (const use of Object.values(profiles.agents) as unknown as [string, number][][]) {
  for (const [a] of use.slice(0, 3)) pros.set(a, (pros.get(a) ?? 0) + 1)
}

export const AGENTS: Agent[] = data.map(({ id, role, gender, ...a }) => ({
  ...a,
  key: id,
  role: role as Role,
  gender: gender as Agent['gender'],
  pros: pros.get(id) ?? 0,
}))

export const GENDER_LABEL = { F: 'Feminino', M: 'Masculino', NB: 'Não-binário' } as const

export const KIT_LABEL: Record<string, string> = {
  cega: 'Cega',
  fumaca: 'Fumaça',
  revela: 'Revela',
  cura: 'Cura',
  mobilidade: 'Mobilidade',
  concussao: 'Concussão',
  dano: 'Dano em área',
}

/** Turquia e Rússia ficam em dois continentes. */
const CONTINENTS: Record<string, string[]> = {
  us: ['América'], mx: ['América'], br: ['América'], co: ['América'],
  gb: ['Europa'], 'gb-sct': ['Europa'], fr: ['Europa'], se: ['Europa'], de: ['Europa'], no: ['Europa'], hr: ['Europa'],
  tr: ['Europa', 'Ásia'], ru: ['Europa', 'Ásia'],
  cn: ['Ásia'], kr: ['Ásia'], jp: ['Ásia'], in: ['Ásia'], ph: ['Ásia'], th: ['Ásia'],
  ma: ['África'], gh: ['África'], sn: ['África'],
  au: ['Oceania'],
}

export const agentCountry = (c: string | null) =>
  c === null ? 'Desconhecido' : c === 'gb-sct' ? 'Escócia' : countryName(c)

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export const releaseLabel = (d: string) => `${MONTHS[Number(d.slice(5, 7)) - 1]}/${d.slice(0, 4)}`

export function compareAgents(guess: Agent, answer: Agent) {
  const set = (hit: boolean, close = false): Clue => ({ verdict: hit ? 'hit' : close ? 'close' : 'miss' })
  const continents = (a: Agent) => (a.country ? CONTINENTS[a.country] ?? [] : [])
  const shared = guess.kit.filter((k) => answer.kit.includes(k)).length
  const [gm, am] = [guess.release.slice(0, 7), answer.release.slice(0, 7)]
  const release: Clue = gm === am
    ? { verdict: 'hit' }
    : { verdict: gm.slice(0, 4) === am.slice(0, 4) ? 'close' : 'miss', arrow: am > gm ? 'up' : 'down' }
  const prosClue: Clue = guess.pros === answer.pros
    ? { verdict: 'hit' }
    : { verdict: 'miss', arrow: answer.pros > guess.pros ? 'up' : 'down' }
  return {
    role: set(guess.role === answer.role),
    gender: set(guess.gender === answer.gender),
    country: set(guess.country === answer.country, continents(guess).some((c) => continents(answer).includes(c))),
    kit: set(shared === guess.kit.length && shared === answer.kit.length, shared > 0),
    release,
    pros: prosClue,
  }
}

/** Dia 1 do agente do dia */
export const AGENT_LAUNCH = '2026-12-15'

/** Ordem sorteada dos agentes em cada volta: ninguém repete até todos terem saído. */
function cycleOrder(cycle: number): Agent[] {
  let seed = 2166136261
  for (const c of `valodle:agente:${cycle}`) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619)
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const order = [...AGENTS]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const tmp = order[i]
    order[i] = order[j]
    order[j] = tmp
  }
  return order
}

export function dailyAgent(date: string): Agent {
  const day = dayNumber(date, AGENT_LAUNCH) - 1
  const n = AGENTS.length
  return cycleOrder(Math.floor(day / n))[((day % n) + n) % n]
}

export function randomAgent(not?: Agent): Agent {
  const pool = AGENTS.filter((a) => a !== not)
  return pool[Math.floor(Math.random() * pool.length)]
}
