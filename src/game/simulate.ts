import type { Player, TeamSeason } from './types'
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
  players: Player[]
  /** ausente no time do jogador */
  team?: TeamSeason
  isUser: boolean
}

export type Side = 'a' | 'b'

export interface Round {
  winner: Side
  attack: Side
  reason: 'Eliminação' | 'Spike detonada' | 'Spike desarmada' | 'Tempo esgotado'
  // Índices no elenco de cada lado. Cada abate tem uma morte correspondente.
  kills: Record<Side, number[]>
  deaths: Record<Side, number[]>
}

export interface MapResult {
  rounds: Round[]
  map: string
  a: number
  b: number
}

// Fases simultâneas em chaves distintas compartilham o passo de revelação.
export const PHASE = {
  opening: 0, second: 1, decider: 2, quarters: 3, semis: 4, upperFinal: 5,
  lowerSemi: 6, lowerFinal: 7, final: 8,
} as const

export interface Match {
  id: string
  phase: number
  bracket?: 'upper' | 'lower' | 'final'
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

/** Cada metade tem seu pistol. No overtime a troca de lado é a cada round. */
function attackingSide(first: Side, round: number): Side {
  const same = round < 12 || (round >= 24 && round % 2 === 0)
  return same ? first : first === 'a' ? 'b' : 'a'
}

/** Distribui os abates simulados pelo elenco com peso maior para os ratings altos. */
function shooter(players: Player[]): number {
  const weights = players.map(p => Math.exp((p.rating - 85) / 24))
  let draw = Math.random() * weights.reduce((sum, weight) => sum + weight, 0)
  for (let i = 0; i < weights.length; i++) {
    draw -= weights[i]
    if (draw <= 0) return i
  }
  return weights.length - 1
}

function playRound(a: Entrant, b: Entrant, attack: Side, winner: Side): Round {
  const byObjective = Math.random() < 0.27
  const reason = !byObjective ? 'Eliminação' : winner === attack ? 'Spike detonada'
    : Math.random() < 0.8 ? 'Spike desarmada' : 'Tempo esgotado'
  const kills: Round['kills'] = { a: [], b: [] }
  const deaths: Round['deaths'] = { a: [], b: [] }
  const alive = { a: [0, 1, 2, 3, 4], b: [0, 1, 2, 3, 4] }
  const teams = { a, b }
  const loser = winner === 'a' ? 'b' : 'a'
  const losingKills = alive[loser].slice(1).filter(() => Math.random() < 0.65).length
  const winningKills = byObjective ? 2 + Math.floor(Math.random() * 3) : 5
  // A última eliminação encerra o round. Nos demais, a ordem das trocas varia.
  const trades = shuffle<Side>([
    ...Array<Side>(losingKills).fill(loser),
    ...Array<Side>(winningKills - 1).fill(winner),
  ])
  for (const side of [...trades, winner]) {
    const target = side === 'a' ? 'b' : 'a'
    const index = shooter(alive[side].map(i => teams[side].players[i]))
    kills[side].push(alive[side][index])
    const [victim] = alive[target].splice(Math.floor(Math.random() * alive[target].length), 1)
    deaths[target].push(victim)
  }
  return { winner, attack, reason, kills, deaths }
}

/** A vantagem econômica é maior após o pistol e zera na troca de lados e no OT. */
function playMap(map: string, a: Entrant, b: Entrant): MapResult {
  const form = a.strength - b.strength + (gaussian() - gaussian()) * 2.5
  const first = Math.random() < 0.5 ? 'a' : 'b'
  const rounds: Round[] = []
  let x = 0
  let y = 0
  while (Math.max(x, y) < 13 || Math.abs(x - y) < 2) {
    const n = rounds.length
    const attack = attackingSide(first, n)
    const halfRound = n % 12
    const economy = n >= 24 || !halfRound ? 0 : halfRound === 1 ? 22 : 3
    const edge = rounds[n - 1]?.winner === 'a' ? economy : -economy
    const p = 1 / (1 + Math.exp(-(form + edge) / 22))
    const winner = Math.random() < p ? 'a' : 'b'
    rounds.push(playRound(a, b, attack, winner))
    if (winner === 'a') x++
    else y++
  }
  return { map, a: x, b: y, rounds }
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
    const r = playMap(name, a, b)
    maps.push(r)
    if (r.a > r.b) scoreA++
    else scoreB++
    if (scoreA === need || scoreB === need) break
  }
  const aWon = scoreA > scoreB
  return { ...info, a, b, maps, scoreA, scoreB, winner: aWon ? a : b, loser: aWon ? b : a }
}

export type Placement = 'champion' | 'final' | 'third' | 'fourth' | 'fifth' | 'seventh' | 'groups'

export const PLACEMENT_LABEL: Record<Placement, string> = {
  champion: 'CAMPEÃO DO CHAMPIONS',
  final: 'Vice-campeão',
  third: '3º lugar',
  fourth: '4º lugar',
  fifth: '5º–6º lugar',
  seventh: '7º–8º lugar',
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
function drawEntrants(usStrength: number, pool: TeamSeason[], players: Player[]): Entrant[] {
  const orgs = new Set<string>()
  const entrants: Entrant[] = [{ id: 'user', name: 'Seu time', strength: usStrength, players, isUser: true }]
  for (const team of shuffle(pool)) {
    if (entrants.length === 16) break
    if (orgs.has(team.team)) continue
    orgs.add(team.team)
    entrants.push({ id: team.id, name: team.team, strength: teamStrength(team), players: team.players, team, isUser: false })
  }
  return entrants
}

/**
 * Simula o Champions inteiro, inclusive as partidas dos outros times:
 * - 4 grupos de 4 (GSL, MD3): 2 vitórias classificam, 2 derrotas eliminam
 * - dupla eliminação, final inferior e grande final em MD5
 * Os grupos são sorteados por potes de força, um time de cada pote.
 */
export function runTournament(usStrength: number, pool: TeamSeason[], players: Player[]): TournamentResult {
  const seeded = drawEntrants(usStrength, pool, players).sort((x, y) => y.strength - x.strength)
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

  const [A, B, C, D] = shuffle(groups).map((g) => g.qualified)
  const playoff = (id: string, phase: number, bracket: NonNullable<Match['bracket']>, label: string, a: Entrant, b: Entrant) => {
    const bestOf = phase >= PHASE.lowerFinal ? 5 : 3
    const match = { ...playMatch({ id, phase, label, bestOf }, a, b), bracket }
    matches.push(match)
    return match
  }
  // Primeiro contra segundo de outro grupo, com companheiros de grupo em metades opostas.
  const q = [[A[0], B[1]], [C[0], D[1]], [B[0], A[1]], [D[0], C[1]]].map(([a, b], i) =>
    playoff(`q${i}`, PHASE.quarters, 'upper', 'Quartas superiores', a, b))
  const semi = [0, 1].map(i =>
    playoff(`s${i}`, PHASE.semis, 'upper', 'Semifinal superior', q[i * 2].winner, q[i * 2 + 1].winner))
  const lower = [0, 1].map(i =>
    playoff(`l${i}`, PHASE.semis, 'lower', 'Inferior · 1ª rodada', q[i * 2].loser, q[i * 2 + 1].loser))
  // Cruzamento para evitar revanche imediata.
  const second = lower.map((m, i) =>
    playoff(`r${i}`, PHASE.upperFinal, 'lower', 'Inferior · 2ª rodada', m.winner, semi[1 - i].loser))
  const upper = playoff('uf', PHASE.upperFinal, 'upper', 'Final superior', semi[0].winner, semi[1].winner)
  const lowerSemi = playoff('ls', PHASE.lowerSemi, 'lower', 'Semifinal inferior', second[0].winner, second[1].winner)
  const lowerFinal = playoff('lf', PHASE.lowerFinal, 'lower', 'Final inferior', upper.loser, lowerSemi.winner)
  const final = playoff('f', PHASE.final, 'final', 'Grande final', upper.winner, lowerFinal.winner)

  matches.sort((x, y) => x.phase - y.phase)
  const userMatches = matches.filter((m) => m.a.isUser || m.b.isUser)
  const last = userMatches[userMatches.length - 1]
  const placement: Placement = final.winner.isUser
    ? 'champion'
    : last.phase === PHASE.final ? 'final'
    : last.phase === PHASE.lowerFinal ? 'third'
    : last.phase === PHASE.lowerSemi ? 'fourth'
    : last.phase === PHASE.upperFinal ? 'fifth'
    : last.phase === PHASE.semis ? 'seventh'
    : 'groups'

  return { groups, matches, userMatches, userLastPhase: last.phase, placement, champion: final.winner }
}
