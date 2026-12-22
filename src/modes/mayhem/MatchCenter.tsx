import { useEffect, useState } from 'react'
import { Avatar, TeamBadge } from '../../components/Media'
import type { Entrant, Match, Round, Side } from '../../game/simulate'
import { matchView, playerScores } from '../../game/matchView'
import './match.css'

function Team({ team }: { team: Entrant }) {
  return (
    <div className="series-team">
      {team.team ? <TeamBadge team={team.team} /> : <span className="draft-star">★</span>}
      <strong>{team.name}</strong>
      <small>{team.team && `${team.team.year} · `}Força {Math.round(team.strength)}</small>
    </div>
  )
}

function stage(m: Match) {
  return `${m.group ? 'Grupo ' + m.group + ' · ' : ''}${m.label} · MD${m.bestOf}`
}

export function MatchPreview({ match }: { match: Match }) {
  return (
    <section className="series" aria-label="Próxima partida">
      <div className="series-head"><span>{stage(match)}</span><b>Próxima partida</b></div>
      <div className="series-board">
        <Team team={match.a.isUser ? match.a : match.b} />
        <div className="series-vs">VS</div>
        <Team team={match.a.isUser ? match.b : match.a} />
      </div>
    </section>
  )
}

function Timeline({ rounds, left, match }: { rounds: Round[]; left: Side; match: Match }) {
  const latest = rounds.at(-1)
  const overtime = rounds.length > 24
  const groups = [rounds.slice(0, 12), rounds.slice(12, 24)]
  if (rounds.length > 24) groups.push(rounds.slice(24))
  return (
    <>
      <div className="round-strip">
        {groups.map((group, i) => (
          <div className="round-half" key={i}>
            {Array.from({ length: i === 2 ? group.length : 12 }, (_, j) => {
              const r = group[j]
              const label = r && `Round ${i * 12 + j + 1} · ${match[r.winner].name} · ${r.reason}`
              return <span key={j} className={r ? (r.winner === left ? 'home-round' : 'away-round') : ''} title={label} aria-label={label} />
            })}
          </div>
        ))}
      </div>
      <div className="round-event">
        {latest ? (
          <>
            <span>{overtime ? 'Prorrogação' : latest.attack === left ? 'Ataque' : 'Defesa'} · R{rounds.length}</span>
            <strong className={latest.winner === left ? 'home-color' : 'away-color'}>
              {match[latest.winner].team?.tag ?? 'Seu time'} · {latest.reason}
            </strong>
          </>
        ) : 'Preparando o mapa…'}
      </div>
    </>
  )
}

/** O último multikill fica em destaque até outro jogador conseguir três ou mais. */
function Highlight({ rounds, match, left }: { rounds: Round[]; match: Match; left: Side }) {
  for (let i = rounds.length - 1; i >= 0; i--) {
    const { kills, winner } = rounds[i]
    for (const side of [winner, winner === 'a' ? 'b' : 'a'] as const) {
      if (kills[side].length < 3) continue
      const tally = new Map<number, number>()
      for (const id of kills[side]) tally.set(id, (tally.get(id) ?? 0) + 1)
      for (const [id, n] of tally) {
        if (n < 3) continue
        const player = match[side].players[id]
        return (
          <div className="round-highlight">
            <Avatar player={player} color={match[side].team?.color ?? '#ba9344'} size="sm" />
            <span className="mvp-name">
              <small>Destaque · R{i + 1}</small>
              <b className={side === left ? 'home-color' : 'away-color'}>{player.name}</b>
            </span>
            <strong>{n === 5 ? 'ACE' : `${n} abates`}</strong>
          </div>
        )
      }
    }
  }
  return <div className="round-highlight"><small>Aguardando o primeiro destaque do mapa</small></div>
}

function Scoreboard({ match, left, right, map }: { match: Match; left: Side; right: Side; map: number }) {
  const [scope, setScope] = useState<'series' | 'map'>('series')
  const rounds = scope === 'series' ? match.maps.flatMap(m => m.rounds) : match.maps[map].rounds
  const home = playerScores(match, rounds, left)
  const away = playerScores(match, rounds, right)
  const mvp = [...home, ...away].reduce((best, row) =>
    row.kills > best.kills || (row.kills === best.kills && row.deaths < best.deaths) ? row : best)
  return (
    <details className="series-stats">
      <summary>
        <Avatar player={mvp.player} color={match[mvp.side].team?.color ?? '#ba9344'} size="sm" />
        <span className="mvp-name"><small>MVP · {scope === 'series' ? 'Série' : match.maps[map].map}</small><b>{mvp.player.name}</b></span>
        <strong>{mvp.kills} / {mvp.deaths} <small>K/D</small></strong>
        <span className="stats-label">Estatísticas</span>
      </summary>
      <div className="tabs">
        <button className={scope === 'series' ? 'on' : ''} aria-pressed={scope === 'series'} onClick={() => setScope('series')}>Série</button>
        <button className={scope === 'map' ? 'on' : ''} aria-pressed={scope === 'map'} onClick={() => setScope('map')}>{match.maps[map].map}</button>
      </div>
      <div className="score-tables">
        {[home, away].map(rows => {
          const team = match[rows[0].side]
          return (
            <table key={team.id}>
              <thead><tr><th>{team.name}</th><th>Abates</th><th>Mortes</th><th>Saldo</th></tr></thead>
              <tbody>
                {rows.map(row => {
                  const diff = row.kills - row.deaths
                  return (
                    <tr key={row.player.name}>
                      <th scope="row">
                        <span>
                          <Avatar player={row.player} color={team.team?.color ?? '#ba9344'} size="sm" />
                          <b title={row.player.name}>{row.player.name}</b>{mvp === row && <i>★</i>}
                        </span>
                      </th>
                      <td>{row.kills}</td><td>{row.deaths}</td>
                      <td className={diff > 0 ? 'pos' : diff < 0 ? 'neg' : ''}>{diff > 0 && '+'}{diff}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )
        })}
      </div>
      <p className="hint center">Dados simulados. O MVP tem mais abates, com menos mortes em caso de empate.</p>
    </details>
  )
}

type Playback = {
  speed: number
  onSpeed: (speed: number) => void
  onFinish: () => void
}

export default function MatchCenter({ match, playback, onReplay }: {
  match: Match
  playback?: Playback
  onReplay?: () => void
}) {
  const [index, setIndex] = useState(playback ? 0 : match.maps.length - 1)
  const [count, setCount] = useState(0)
  const [paused, setPaused] = useState(false)
  const current = match.maps[index]
  const view = matchView(match, index, playback ? count : current.rounds.length, !playback)
  const { left, right, rounds, complete, score, rivalScore, wins, losses } = view

  useEffect(() => {
    if (!playback || paused) return
    const timer = window.setTimeout(() => {
      if (!complete) setCount(count + 1)
      else if (index < match.maps.length - 1) {
        setIndex(index + 1)
        setCount(0)
      } else playback.onFinish()
    }, (complete ? 1400 : count === 12 ? 850 : 360) / playback.speed)
    return () => window.clearTimeout(timer)
  }, [playback, paused, count, complete, index, match])

  const status = playback ? (paused ? 'Pausada' : 'Em jogo')
    : match[left].isUser ? (score > rivalScore ? 'Vitória' : 'Derrota') : 'Encerrada'
  const point = Math.max(wins, losses) >= 12 && wins !== losses && !complete
  const seriesPoint = (wins > losses ? score : rivalScore) === Math.floor(match.bestOf / 2)
  const message = complete ? 'Mapa encerrado' : point ? (seriesPoint ? 'Match point' : 'Map point')
    : count === 12 ? 'Troca de lados' : count >= 24 ? 'Prorrogação' : `Mapa ${index + 1}`
  return (
    <section className="series" aria-label="Placar da série">
      <div className="series-head">
        <span>{stage(match)}</span>
        <b className={!playback && match[left].isUser ? (score > rivalScore ? 'pos' : 'neg') : ''}>{status}</b>
      </div>
      <div className="series-board">
        <Team team={match[left]} />
        <div className="series-score">
          <small>Mapas</small>
          <strong>{score}<i>:</i>{rivalScore}</strong>
        </div>
        <Team team={match[right]} />
      </div>
      <div className="map-picks">
        {match.maps.slice(0, playback ? index + 1 : match.maps.length).map((m, i) => {
          const done = i < view.maps.length
          return (
            <button key={m.map} disabled={!!playback} aria-pressed={index === i} onClick={() => setIndex(i)}>
              {m.map}
              {done && <b>{m[left]}–{m[right]}</b>}
            </button>
          )
        })}
      </div>
      <div className="round-board">
        <b className="home-color">{wins}</b>
        <span><strong>{current.map}</strong><small>{message}</small></span>
        <b className="away-color">{losses}</b>
      </div>
      <Timeline match={match} rounds={rounds} left={left} />
      {playback && <Highlight rounds={rounds} match={match} left={left} />}
      {playback ? (
        <div className="playback">
          <button onClick={() => setPaused(!paused)}>{paused ? 'Continuar' : 'Pausar'}</button>
          <button onClick={() => playback.onSpeed(playback.speed === 1 ? 2 : playback.speed === 2 ? 4 : 1)}
            aria-label={`Velocidade ${playback.speed}×. Alterar velocidade`}>{playback.speed}×</button>
          <button onClick={playback.onFinish}>Pular partida</button>
        </div>
      ) : (
        <>
          <Scoreboard match={match} left={left} right={right} map={index} />
          <button className="replay" onClick={onReplay}>↻ Rever partida</button>
        </>
      )}
    </section>
  )
}
