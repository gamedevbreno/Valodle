import type { TeamSeason } from './types'
import { teamStrength } from './strength'

export const MAP_POOL = [
  'Ascent', 'Bind', 'Haven', 'Split', 'Lotus', 'Sunset', 'Icebox', 'Breeze', 'Pearl', 'Abyss',
]

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function gaussian(): number {
  const u = 1 - Math.random()
  const v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

/** Um dos 16 participantes: um time histórico ou o time montado pelo jogador. */
export interface Entrant {
  id: string
  name: string
  strength: number
  /** ausente no time do jogador */
  team?: TeamSeason
  isUser: boolean
}

export interface MapResult {
  map: string
  a: number
  b: number
}

/**
 * Fases na ordem em que são jogadas (e reveladas na tela):
 * 0 abertura · 1 vencedores/eliminação · 2 decisiva · 3 quartas · 4 semi · 5 final
 */
export const PHASE = { opening: 0, second: 1, decider: 2, quarters: 3, semis: 4, final: 5 } as const

export interface Match {
  id: string
  phase: number
  label: string
  group?: string
  bestOf: number
  a: Entrant
  b: Entrant
  maps: MapResult[]
  scoreA: number
  scoreB: number
  winner: Entrant
  loser: Entrant
}

export interface Group {
  name: string
  teams: Entrant[]
  /** classificados: [1º, 2º] */
  qualified: [Entrant, Entrant]
}

/** Simula um mapa round a round: primeiro a 13, prorrogação com vantagem de 2. */
function playMap(map: string, strengthA: number, strengthB: number): MapResult {
  // "Forma do dia" em cada mapa, pra permitir zebras.
  const a = strengthA + gaussian() * 2.5
  const b = strengthB + gaussian() * 2.5
  const p = 1 / (1 + Math.exp(-(a - b) / 22))
  let x = 0
  let y = 0
  for (;;) {
    if (Math.random() < p) x++
    else y++
    const overtime = x >= 12 && y >= 12
    if (!overtime && (x === 13 || y === 13)) break
    if (overtime && Math.abs(x - y) === 2) break
  }
  return { map, a: x, b: y }
}

function playMatch(
  info: { id: string; phase: number; label: string; group?: string; bestOf: number },
  a: Entrant,
  b: Entrant,
): Match {
  const need = Math.ceil(info.bestOf / 2)
  const maps: MapResult[] = []
  let scoreA = 0
  let scoreB = 0
  for (const name of shuffle(MAP_POOL).slice(0, info.bestOf)) {
    const r = playMap(name, a.strength, b.strength)
    maps.push(r)
    if (r.a > r.b) scoreA++
    else scoreB++
    if (scoreA === need || scoreB === need) break
  }
  const aWon = scoreA > scoreB
  return { ...info, a, b, maps, scoreA, scoreB, winner: aWon ? a : b, loser: aWon ? b : a }
}

export type Placement = 'champion' | 'final' | 'semis' | 'quarters' | 'groups'

export const PLACEMENT_LABEL: Record<Placement, string> = {
  champion: 'CAMPEÃO DO CHAMPIONS',
  final: 'Vice-campeão',
  semis: 'Eliminado na semifinal',
  quarters: 'Eliminado nas quartas',
  groups: 'Eliminado na fase de grupos',
}

export interface TournamentResult {
  groups: Group[]
  /** todas as partidas do campeonato, em ordem de fase */
  matches: Match[]
  userMatches: Match[]
  /** fase em que a campanha do jogador termina */
  userLastPhase: number
  placement: Placement
  champion: Entrant
}

const GROUP_NAMES = ['A', 'B', 'C', 'D']

/** 15 times históricos (um por organização) + o time do jogador. */
function drawEntrants(usStrength: number, pool: TeamSeason[]): Entrant[] {
  const orgs = new Set<string>()
  const entrants: Entrant[] = [{ id: 'user', name: 'Seu time', strength: usStrength, isUser: true }]
  for (const team of shuffle(pool)) {
    if (entrants.length === 16) break
    if (orgs.has(team.team)) continue
    orgs.add(team.team)
    entrants.push({ id: team.id, name: team.team, strength: teamStrength(team), team, isUser: false })
  }
  return entrants
}

/**
 * Simula o Champions inteiro, inclusive as partidas dos outros times:
 * - 4 grupos de 4 (GSL, MD3): 2 vitórias classificam, 2 derrotas eliminam
 * - quartas e semi em MD3, final em MD5
 * Os grupos são sorteados por potes de força, um time de cada pote.
 */
export function runTournament(usStrength: number, pool: TeamSeason[]): TournamentResult {
  const seeded = drawEntrants(usStrength, pool).sort((x, y) => y.strength - x.strength)
  const pots = [0, 1, 2, 3].map((i) => shuffle(seeded.slice(i * 4, i * 4 + 4)))
  const matches: Match[] = []

  const groups = GROUP_NAMES.map((name, i): Group => {
    const teams = pots.map((pot) => pot[i])
    const play = (key: string, phase: number, label: string, a: Entrant, b: Entrant) => {
      const m = playMatch({ id: `${name}-${key}`, phase, label, group: name, bestOf: 3 }, a, b)
      matches.push(m)
      return m
    }
    const o1 = play('o1', PHASE.opening, 'Abertura', teams[0], teams[3])
    const o2 = play('o2', PHASE.opening, 'Abertura', teams[1], teams[2])
    const win = play('w', PHASE.second, 'Vencedores', o1.winner, o2.winner)
    const elim = play('e', PHASE.second, 'Eliminação', o1.loser, o2.loser)
    const dec = play('d', PHASE.decider, 'Decisiva', win.loser, elim.winner)
    return { name, teams, qualified: [win.winner, dec.winner] }
  })

  const [A, B, C, D] = groups.map((g) => g.qualified)
  const knockout = (id: string, phase: number, label: string, bestOf: number, a: Entrant, b: Entrant) => {
    const m = playMatch({ id, phase, label, bestOf }, a, b)
    matches.push(m)
    return m
  }
  // Times do mesmo grupo só podem se reencontrar na final.
  const q = ([[A[0], B[1]], [C[0], D[1]], [B[0], A[1]], [D[0], C[1]]] as const).map(([a, b], i) =>
    knockout(`q${i}`, PHASE.quarters, 'Quartas de final', 3, a, b),
  )
  const s = [0, 1].map((i) =>
    knockout(`s${i}`, PHASE.semis, 'Semifinal', 3, q[i * 2].winner, q[i * 2 + 1].winner),
  )
  const final = knockout('f', PHASE.final, 'Grande Final', 5, s[0].winner, s[1].winner)

  matches.sort((x, y) => x.phase - y.phase)
  const userMatches = matches.filter((m) => m.a.isUser || m.b.isUser)
  const last = userMatches[userMatches.length - 1]
  const placement: Placement = final.winner.isUser
    ? 'champion'
    : last.phase === PHASE.final ? 'final'
    : last.phase === PHASE.semis ? 'semis'
    : last.phase === PHASE.quarters ? 'quarters'
    : 'groups'

  return { groups, matches, userMatches, userLastPhase: last.phase, placement, champion: final.winner }
}
