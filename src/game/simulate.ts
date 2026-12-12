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

export interface MapResult {
  map: string
  us: number
  them: number
}

export interface MatchResult {
  stage: string
  bestOf: number
  opponent: TeamSeason
  maps: MapResult[]
  won: boolean
}

/** Simula um mapa round a round: primeiro a 13, prorrogação com vantagem de 2. */
function playMap(map: string, us: number, them: number): MapResult {
  // "Forma do dia" em cada mapa, pra permitir zebras.
  const a = us + gaussian() * 2.5
  const b = them + gaussian() * 2.5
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
  return { map, us: x, them: y }
}

export function playMatch(
  stage: string,
  bestOf: number,
  usStrength: number,
  opponent: TeamSeason,
): MatchResult {
  const need = Math.ceil(bestOf / 2)
  const maps = shuffle(MAP_POOL).slice(0, bestOf)
  const them = teamStrength(opponent)
  const results: MapResult[] = []
  let w = 0
  let l = 0
  for (const m of maps) {
    const r = playMap(m, usStrength, them)
    results.push(r)
    if (r.us > r.them) w++
    else l++
    if (w === need || l === need) break
  }
  return { stage, bestOf, opponent, maps: results, won: w === need }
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
  matches: MatchResult[]
  placement: Placement
}

/**
 * Formato inspirado no Champions:
 * - Fase de grupos (GSL): avança com 2 vitórias, cai com 2 derrotas (MD3)
 * - Quartas e semi em MD3, final em MD5
 * Os adversários ficam mais fortes a cada fase.
 */
export function runTournament(usStrength: number, pool: TeamSeason[]): TournamentResult {
  const sorted = [...pool].sort((a, b) => teamStrength(b) - teamStrength(a))
  const used = new Set<string>()
  const draw = (topFraction: number) => {
    const n = Math.max(3, Math.ceil(sorted.length * topFraction))
    const options = sorted.slice(0, n).filter((t) => !used.has(t.id))
    const pick = options[Math.floor(Math.random() * options.length)] ?? sorted[0]
    used.add(pick.id)
    return pick
  }

  const matches: MatchResult[] = []

  // Grupos
  let wins = 0
  let losses = 0
  const groupNames = ['Grupos · Abertura', 'Grupos · Rodada 2', 'Grupos · Decisiva']
  let g = 0
  while (wins < 2 && losses < 2) {
    const m = playMatch(groupNames[g++], 3, usStrength, draw(1))
    matches.push(m)
    if (m.won) wins++
    else losses++
  }
  if (losses === 2) return { matches, placement: 'groups' }

  const stages: [string, number, number, Placement][] = [
    ['Quartas de final', 3, 1, 'quarters'],
    ['Semifinal', 3, 0.7, 'semis'],
    ['Grande Final', 5, 0.5, 'final'],
  ]
  for (const [name, bo, top, placeIfLose] of stages) {
    const m = playMatch(name, bo, usStrength, draw(top))
    matches.push(m)
    if (!m.won) return { matches, placement: placeIfLose }
  }
  return { matches, placement: 'champion' }
}
