import assert from 'node:assert/strict'

type Season = {
  id: string
  events: string[]
  titles?: string[]
  players: { id: string; rating: number; stats: { r: number; rounds: number; acs: number } }[]
}
type Profiles = Record<'players' | 'agents' | 'careerRoles', Record<string, unknown>>

export function validateUpdate(before: Season[], teams: Season[], old: Profiles, next: Profiles) {
  const seasons = new Map(teams.map(t => [t.id, t]))
  const ids = new Set(teams.flatMap(t => t.players.map(p => p.id)))
  assert.equal(seasons.size, teams.length, 'Temporada duplicada')
  for (const prior of before) {
    const team = seasons.get(prior.id)
    assert.ok(team, `Temporada ausente: ${prior.id}`)
    for (const event of prior.events) assert.ok(team.events.includes(event), `Evento ausente: ${event} / ${team.id}`)
    for (const title of prior.titles ?? []) assert.ok(team.titles?.includes(title), `Título ausente: ${title}`)
    for (const p of prior.players) assert.ok(ids.has(p.id), `Jogador ausente: ${p.id}`)
  }
  for (const t of teams) {
    assert.equal(new Set(t.players.map(p => p.id)).size, 5, t.id)
    for (const p of t.players) {
      assert.ok(p.stats.rounds > 0 && p.stats.acs > 0 && p.stats.r > 0 && Number.isFinite(p.rating), t.id)
      assert.ok(Object.hasOwn(next.players, p.id), `Perfil ausente: ${p.id}`)
      for (const field of ['agents', 'careerRoles'] as const) {
        if (old[field][p.id]) assert.ok(next[field][p.id], `${field} ausente: ${p.id}`)
      }
    }
  }
  // Um jogador pode ficar sem time. Uma queda em massa sugere mudança no HTML.
  const active = (data: Profiles) => Object.values(data.players).filter(Boolean).length
  assert.ok(active(next) >= active(old) * 0.8, 'Queda superior a 20% nos perfis com time')
}
