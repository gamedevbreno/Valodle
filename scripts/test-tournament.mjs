import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const server = await createServer({
  cacheDir: 'scripts/.cache/test-tournament',
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, watch: null, ws: false },
})
after(() => server.close())

const { TEAMS } = await server.ssrLoadModule('/src/data/teams.ts')
const { runTournament } = await server.ssrLoadModule('/src/game/simulate.ts')
const { matchView, playerScores } = await server.ssrLoadModule('/src/game/matchView.ts')
const { default: MatchCenter } = await server.ssrLoadModule('/src/modes/mayhem/MatchCenter.tsx')
const tournament = runTournament(88, TEAMS, TEAMS[0].players)

test('os 34 confrontos respeitam os formatos da série, a troca de lado e o overtime', () => {
  assert.equal(tournament.matches.length, 34)
  for (const match of tournament.matches) {
    const need = ['lf', 'f'].includes(match.id) ? 3 : 2
    assert.equal(Math.max(match.scoreA, match.scoreB), need)
    assert.equal(new Set(match.maps.map(m => m.map)).size, match.scoreA + match.scoreB)
    assert.equal(match.scoreA, match.maps.filter(m => m.a > m.b).length)
    assert.equal(match.scoreB, match.maps.filter(m => m.b > m.a).length)
    for (const { rounds, a, b } of match.maps) {
      assert.equal(rounds.length, a + b)
      assert.equal(rounds.filter(r => r.winner === 'a').length, a)
      assert.ok(Math.max(a, b) >= 13 && Math.abs(a - b) >= 2)
      if (Math.max(a, b) > 13) assert.equal(Math.abs(a - b), 2)
      let diff = 0
      rounds.forEach((round, i) => {
        assert.equal(round.attack === rounds[0].attack, i < 12 || (i >= 24 && i % 2 === 0))
        if (i >= 24) assert.ok(Math.abs(diff) < 2)
        diff += round.winner === 'a' ? 1 : -1
      })
    }
  }
})

test('abates, mortes e objetivos correspondem aos rounds e aos dois elencos', () => {
  for (const match of tournament.matches) {
    const rounds = match.maps.flatMap(m => m.rounds)
    for (const side of ['a', 'b']) {
      const rival = side === 'a' ? 'b' : 'a'
      const rows = playerScores(match, rounds, side)
      assert.equal(rows.length, 5)
      assert.equal(rows.reduce((n, r) => n + r.kills, 0), rounds.flatMap(r => r.deaths[rival]).length)
      for (const r of rounds) {
        assert.equal(new Set(r.deaths[side]).size, r.deaths[side].length)
        assert.equal(r.deaths[side].length, r.kills[rival].length)
        if (side !== r.winner) continue
        assert.ok(r.deaths[side].length < 5)
        if (r.reason === 'Eliminação') assert.equal(r.deaths[rival].length, 5)
        else assert.equal(r.reason === 'Spike detonada', r.attack === side)
      }
    }
  }
})

test('a reprise mantém o time do jogador à esquerda sem antecipar rounds, mapas ou MVP', () => {
  const game = tournament.userMatches[0]
  const match = { ...game, a: { ...game.a, isUser: false }, b: { ...game.b, isUser: true } }
  const first = match.maps[0]
  const partial = matchView(match, 0, first.rounds.length - 1)
  assert.equal(partial.left, 'b')
  assert.equal(partial.maps.length, 0)
  assert.equal(partial.score + partial.rivalScore, 0)
  assert.equal(partial.wins + partial.losses, first.rounds.length - 1)
  const next = matchView(match, 1, 0)
  assert.equal(next.score, Number(first.b > first.a))
  assert.equal(next.maps.length, 1)
  assert.equal(next.rounds.length, 0)
  const end = matchView(match, 0, first.rounds.length, true)
  assert.equal(end.score, match.scoreB)
  assert.equal(end.rivalScore, match.scoreA)
  const live = renderToStaticMarkup(createElement(MatchCenter, { match, playback: { speed: 1 } }))
  assert.ok(!live.includes(match.maps[1].map))
  assert.ok(!live.includes('MVP'))
  assert.ok(live.includes('Pular partida'))
  const recap = renderToStaticMarkup(createElement(MatchCenter, { match }))
  assert.ok(recap.includes('MVP'))
  assert.ok(recap.includes(match.maps[1].map))
})

test('a chave inferior recebe quem perde na superior', () => {
  const playoffs = tournament.matches.filter(m => m.bracket)
  assert.equal(playoffs.length, 14)
  for (const team of tournament.groups.flatMap(g => g.qualified)) {
    const path = playoffs.filter(m => m.a === team || m.b === team)
    assert.equal(new Set(path.map(m => m.phase)).size, path.length)
    let lost = false
    for (const m of path) {
      if (m.bracket !== 'final') assert.equal(m.bracket, lost ? 'lower' : 'upper')
      if (m.loser === team) lost = true
    }
    if (team !== tournament.champion) {
      assert.equal(path.at(-1).loser, team)
      if (path.at(-1).bracket !== 'final') assert.equal(path.filter(m => m.loser === team).length, 2)
    }
  }
})
