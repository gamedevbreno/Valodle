import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import pools from '../src/data/daily-pools.json' with { type: 'json' }

const server = await createServer({
  cacheDir: 'scripts/.cache/test-vite',
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, watch: null },
})
after(() => server.close())

const { dailyPick, dayNumber, recordDailyGuess, rollDailySave } = await server.ssrLoadModule('/src/game/daily.ts')
const { today, nextMidnight } = await server.ssrLoadModule('/src/game/date.ts')
const { AGENTS, AGENT_LAUNCH, dailyAgent } = await server.ssrLoadModule('/src/game/agents.ts')
const { dailyCatalog } = await server.ssrLoadModule('/src/game/dailyCatalog.ts')
const { dailyPlayer } = await server.ssrLoadModule('/src/game/players.ts')

test('as respostas anteriores sobrevivem a inclusoes e mudancas na ordem do catalogo', () => {
  const expanded = dailyCatalog('agente', [{ key: 'new' }, ...[...AGENTS].reverse()], (a) => a.key)
  for (let offset = 0; offset < 8; offset++) {
    const date = today(new Date(2026, 11, 15 + offset))
    const day = dayNumber(date, AGENT_LAUNCH)
    const previous = dailyPick(pools.agente[0].ids, 'agente', day)
    assert.equal(dailyAgent(date).key, previous)
    assert.equal(dailyPick(expanded(date), 'agente', day).key, previous)
  }
})

test('a ordem inicial dos pros preserva o sorteio antigo', () => {
  for (let offset = 0; offset < 10; offset++) {
    const date = today(new Date(2026, 11, 13 + offset))
    let hash = 2166136261
    for (const c of `valodle:${date}`) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619)
    const ids = pools.pro[0].ids
    assert.equal(dailyPlayer(date).key, ids[(hash >>> 0) % ids.length])
  }
})

test('a meia-noite local limpa palpites e conserva o historico', () => {
  const before = new Date(2026, 11, 31, 23, 59, 59, 999)
  const next = nextMidnight(before)
  assert.equal(next.getTime() - before.getTime(), 1)
  const save = { date: today(before), guesses: ['a'], wins: 3, best: 3, streak: 3, lastWin: today(before) }
  const rolled = rollDailySave(save, today(next))
  assert.deepEqual(rolled, { ...save, date: '2027-01-01', guesses: [] })
  assert.equal(rollDailySave(rolled, rolled.date), rolled)
  assert.equal(rollDailySave(save, '2027-01-02').streak, 0)
  assert.equal(recordDailyGuess(rolled, save.date, 'a', 'a'), rolled)
  const win = recordDailyGuess(rolled, rolled.date, 'b', 'b')
  assert.deepEqual(win, { date: rolled.date, guesses: ['b'], wins: 4, best: 4, streak: 4, lastWin: rolled.date })
  assert.equal(recordDailyGuess(win, win.date, 'b', 'b'), win)
})

test('os seis modos carregam e renderizam o estado inicial', async () => {
  const modes = [
    ['mayhem/Mayhem', 'Mayhem'],
    ['classic/Classic', 'Adivinhe o'],
    ['agent/AgentGuess', 'Adivinhe o'],
    ['puzzle/AbilityGuess', 'Habilidade do dia'],
    ['puzzle/QuoteGuess', 'Fala do dia'],
    ['puzzle/EmojiGuess', 'Emojis do dia'],
  ]
  for (const [file, title] of modes) {
    const { default: Mode } = await server.ssrLoadModule(`/src/modes/${file}.tsx`)
    assert.ok(renderToStaticMarkup(createElement(Mode)).includes(title), file)
  }
})
