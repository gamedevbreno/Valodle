import type { Pick, TeamSeason } from './types'

export interface StrengthBreakdown {
  total: number
  base: number
  star: number
  weakLink: number
  igl: number
  /** nenhum IGL marcado, mas alguém veio de um time cujo IGL não conhecemos */
  iglUnknown: boolean
  chemistry: number
}

interface Member {
  rating: number
  igl?: boolean
  iglUnknown?: boolean
  fromTeam: string
}

/**
 * realTeam: elencos reais sempre tinham alguém chamando as jogadas, mesmo
 * quando a base não sabe quem era — então ganham o bônus de IGL.
 */
function evaluate(members: Member[], realTeam = false): StrengthBreakdown {
  const ratings = members.map((m) => m.rating)
  const base = ratings.reduce((a, b) => a + b, 0) / ratings.length
  const max = Math.max(...ratings)
  const min = Math.min(...ratings)

  // Uma estrela carrega o time…
  const star = max > 88 ? (max - 88) * 0.6 : 0
  // …mas o elo mais fraco cobra o preço.
  const weakLink = min < 80 ? (min - 80) * 0.5 : 0

  // Sem IGL o time se perde; IGL demais vira bagunça.
  const igls = members.filter((m) => m.igl).length
  // Só cobra a falta de IGL quando temos certeza de que ninguém ali era um.
  const iglUnknown = !realTeam && igls === 0 && members.some((m) => m.iglUnknown)
  const igl = realTeam || igls === 1 ? 1 : iglUnknown ? 0 : igls === 0 ? -1.5 : 1 - (igls - 1) * 1.5

  // Entrosamento: jogadores do mesmo time no mesmo ano.
  const counts = new Map<string, number>()
  for (const m of members) counts.set(m.fromTeam, (counts.get(m.fromTeam) ?? 0) + 1)
  const biggest = Math.max(...counts.values())
  const chemistry = (biggest - 1) * 0.3

  const total = base + star + weakLink + igl + chemistry
  return { total, base, star, weakLink, igl, iglUnknown, chemistry }
}

export function lineupStrength(picks: Pick[]): StrengthBreakdown {
  return evaluate(
    picks.map((p) => ({ rating: p.player.rating, igl: p.player.igl, iglUnknown: p.team.iglUnknown, fromTeam: p.team.id })),
  )
}

const cache = new Map<string, number>()
export function teamStrength(team: TeamSeason): number {
  let s = cache.get(team.id)
  if (s === undefined) {
    s = evaluate(team.players.map((p) => ({ rating: p.rating, igl: p.igl, fromTeam: team.id })), true).total
    cache.set(team.id, s)
  }
  return s
}
