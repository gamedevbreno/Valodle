import type { Match, Round, Side } from './simulate'

/** Recorta a série até o round exibido. O placar de mapas só muda no fechamento. */
export function matchView(match: Match, mapIndex: number, count: number, recap = false) {
  const left = match.b.isUser ? 'b' : 'a'
  const right = left === 'a' ? 'b' : 'a'
  const current = match.maps[mapIndex]
  const rounds = current.rounds.slice(0, count)
  const complete = rounds.length === current.rounds.length
  const maps = match.maps.slice(0, recap ? match.maps.length : mapIndex + Number(complete))
  const score = maps.filter(m => m[left] > m[right]).length
  const wins = rounds.filter(r => r.winner === left).length
  return {
    left, right, rounds, complete, maps,
    score, rivalScore: maps.length - score,
    wins, losses: rounds.length - wins,
  } as const
}

export function playerScores(match: Match, rounds: Round[], side: Side) {
  const rows = match[side].players.map(player => ({ player, kills: 0, deaths: 0, side }))
  for (const round of rounds) {
    for (const id of round.kills[side]) rows[id].kills++
    for (const id of round.deaths[side]) rows[id].deaths++
  }
  return rows.sort((a, b) => b.kills - a.kills || a.deaths - b.deaths)
}
