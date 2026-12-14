import { TEAMS } from '../data/teams'
import currentData from '../data/current.json'
import type { CurrentTeam, Player, Region, Role, TeamSeason } from './types'

const CURRENT = currentData as unknown as { updated: string; players: Record<string, CurrentTeam | null>; past: Record<string, string[]>; agents?: Record<string, [string, number][]> }

/** Região mais recente de cada time da base, pra situar os times antigos do perfil */
const TEAM_REGION = new Map(TEAMS.map((t) => [t.team, t.region]))
/** Data em que os perfis (time atual) foram lidos no vlr.gg */
export const CURRENT_UPDATED = CURRENT.updated

/** Um pro-player com todas as temporadas dele na base. */
export interface ProPlayer {
  key: string
  name: string
  photo?: string
  country?: string
  /** da mais antiga pra mais recente */
  seasons: { team: TeamSeason; player: Player }[]
  latest: TeamSeason
  /** time de hoje (null = sem time) */
  current: CurrentTeam | null
  /** região de hoje: a do time atual, se ele está na base; senão a do último evento internacional */
  region: Region
  mainRole: Role
  roles: Set<Role>
  /** todas as regiões e times da carreira: eventos internacionais, time de hoje e times antigos do perfil */
  regions: Set<Region>
  teams: Set<string>
  /** agentes do mais jogado pro menos: da carreira toda no vlr.gg; sem perfil, dos eventos internacionais */
  agents: string[]
  /** % dos mapas de cada agente na carreira (vazio sem perfil) */
  agentUse: [string, number][]
  debut: number
  titles: number
}

function build(): ProPlayer[] {
  const byKey = new Map<string, { team: TeamSeason; player: Player }[]>()
  for (const team of TEAMS) {
    for (const player of team.players) {
      const key = player.id ?? player.name.toLowerCase()
      byKey.set(key, [...(byKey.get(key) ?? []), { team, player }])
    }
  }
  return [...byKey].map(([key, seasons]) => {
    seasons.sort((a, b) => a.team.year - b.team.year)
    const latest = seasons[seasons.length - 1]
    const roleCount = new Map<Role, number>()
    const agentRounds = new Map<string, number>()
    for (const { player } of seasons) {
      roleCount.set(player.role, (roleCount.get(player.role) ?? 0) + 1)
      const rounds = player.stats?.rounds ?? 1
      player.stats?.agents.forEach((a, i) => agentRounds.set(a, (agentRounds.get(a) ?? 0) + rounds / (i + 1)))
    }
    // a função mais repetida; no empate, a mais recente
    const mainRole = [...roleCount].sort((a, b) => b[1] - a[1] || (a[0] === latest.player.role ? -1 : b[0] === latest.player.role ? 1 : 0))[0][0]
    const current = CURRENT.players[key] ?? null
    const region = current?.region ?? latest.team.region
    const past = CURRENT.past[key] ?? []
    const allTeams = [...seasons.map((s) => s.team.team), ...(current ? [current.team] : []), ...past]
    return {
      key,
      name: latest.player.name,
      photo: seasons.map((s) => s.player.photo).filter(Boolean).pop(),
      country: seasons.map((s) => s.player.country).filter(Boolean).pop(),
      seasons,
      latest: latest.team,
      current,
      region,
      mainRole,
      roles: new Set(roleCount.keys()),
      regions: new Set([...seasons.map((s) => s.team.region), region, ...allTeams.flatMap((t) => TEAM_REGION.get(t) ?? [])]),
      teams: new Set(allTeams),
      agents: CURRENT.agents?.[key]?.map(([a]) => a) ?? [...agentRounds].sort((a, b) => b[1] - a[1]).map(([a]) => a),
      agentUse: CURRENT.agents?.[key] ?? [],
      debut: seasons[0].team.year,
      titles: seasons.reduce((n, s) => n + (s.team.titles?.length ?? 0), 0),
    }
  }).sort((a, b) => a.name.localeCompare(b.name))
}

export const PRO_PLAYERS = build()

/** Quem pode ser o jogador do dia: quem tem pelo menos duas temporadas na base. */
export const DAILY_POOL = PRO_PLAYERS.filter((p) => p.seasons.length >= 2)

export type Verdict = 'hit' | 'close' | 'miss'

export interface Clue {
  verdict: Verdict
  /** pra colunas numéricas: a resposta é maior (up) ou menor (down) */
  arrow?: 'up' | 'down'
}

/**
 * Amarelo = o que aparece na célula do palpite fez parte da carreira do jogador secreto
 * (não basta os dois terem algo em comum que não está na tela).
 */
export function compare(guess: ProPlayer, answer: ProPlayer) {
  const set = (hit: boolean, close: boolean): Clue => ({ verdict: hit ? 'hit' : close ? 'close' : 'miss' })
  const num = (g: number, a: number): Clue => (g === a ? { verdict: 'hit' } : { verdict: 'miss', arrow: a > g ? 'up' : 'down' })
  return {
    country: set(!!guess.country && guess.country === answer.country, false),
    region: set(guess.region === answer.region, answer.regions.has(guess.region)),
    role: set(guess.mainRole === answer.mainRole, answer.roles.has(guess.mainRole)),
    team: set(
      (guess.current?.team ?? null) === (answer.current?.team ?? null),
      !!guess.current && answer.teams.has(guess.current.team),
    ),
    agent: set(!!guess.agents[0] && guess.agents[0] === answer.agents[0], answer.agents.slice(0, 3).includes(guess.agents[0])),
    debut: num(guess.debut, answer.debut),
    titles: num(guess.titles, answer.titles),
  }
}

/** Data local no formato AAAA-MM-DD. */
export function today(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** O jogador do dia: o mesmo pra todo mundo na mesma data. */
export function dailyPlayer(date: string): ProPlayer {
  let h = 2166136261
  for (const c of `valodle:${date}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return DAILY_POOL[(h >>> 0) % DAILY_POOL.length]
}

const regionNames = (() => {
  try {
    return new Intl.DisplayNames(['pt-BR'], { type: 'region' })
  } catch {
    return null
  }
})()

export function countryName(code?: string) {
  if (!code) return '?'
  const up = code.toUpperCase()
  try {
    return regionNames?.of(up) ?? up
  } catch {
    return up
  }
}

export const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const AGENT_NAMES: Record<string, string> = { kayo: 'KAY/O' }
export const agentName = (a: string) => AGENT_NAMES[a] ?? a[0].toUpperCase() + a.slice(1)
