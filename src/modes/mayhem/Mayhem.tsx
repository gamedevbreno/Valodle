import { useMemo, useState } from 'react'
import { TEAMS } from '../../data/teams'
import { ROLES, ROLE_ICON, ROLE_LABEL } from '../../game/types'
import type { Pick, Player, Role, TeamSeason } from '../../game/types'
import { lineupStrength } from '../../game/strength'
import { PLACEMENT_LABEL, runTournament, shuffle } from '../../game/simulate'
import type { TournamentResult } from '../../game/simulate'

const MAX_REROLLS = 3
const STATS_KEY = 'valodle.mayhem.stats'

interface Stats {
  played: number
  titles: number
  finals: number
}

function loadStats(): Stats {
  try {
    return { played: 0, titles: 0, finals: 0, ...JSON.parse(localStorage.getItem(STATS_KEY) ?? '{}') }
  } catch {
    return { played: 0, titles: 0, finals: 0 }
  }
}

/** Em qual vaga o jogador entraria agora (função dele primeiro, depois Flex). */
function slotFor(player: Player, picks: Pick[]): Role | null {
  if (picks.some((p) => p.player.name === player.name)) return null
  const taken = new Set(picks.map((p) => p.slot))
  if (!taken.has(player.role)) return player.role
  if (!taken.has('flex')) return 'flex'
  return null
}

function drawTeams(picks: Pick[]): TeamSeason[] {
  const usable = TEAMS.filter((t) => t.players.some((p) => slotFor(p, picks)))
  return shuffle(usable).slice(0, 3)
}

export default function Mayhem() {
  const [picks, setPicks] = useState<Pick[]>([])
  const [offer, setOffer] = useState<TeamSeason[] | null>(null)
  const [chosen, setChosen] = useState<TeamSeason | null>(null)
  const [rerolls, setRerolls] = useState(MAX_REROLLS)
  const [result, setResult] = useState<TournamentResult | null>(null)
  const [revealed, setRevealed] = useState(0)
  const [stats, setStats] = useState<Stats>(loadStats)

  const round = Math.min(picks.length + 1, 5)
  const done = picks.length === 5
  const strength = useMemo(() => (done ? lineupStrength(picks) : null), [done, picks])

  function spin() {
    setOffer(drawTeams(picks))
    setChosen(null)
  }

  function reroll() {
    if (rerolls === 0) return
    setRerolls(rerolls - 1)
    spin()
  }

  function pickPlayer(player: Player) {
    if (!chosen) return
    const slot = slotFor(player, picks)
    if (!slot) return
    setPicks([...picks, { player, team: chosen, slot }])
    setOffer(null)
    setChosen(null)
  }

  function startTournament() {
    if (!strength) return
    const r = runTournament(strength.total, TEAMS)
    setResult(r)
    setRevealed(1)
    const next: Stats = {
      played: stats.played + 1,
      titles: stats.titles + (r.placement === 'champion' ? 1 : 0),
      finals: stats.finals + (r.placement === 'champion' || r.placement === 'final' ? 1 : 0),
    }
    setStats(next)
    localStorage.setItem(STATS_KEY, JSON.stringify(next))
  }

  function reset() {
    setPicks([])
    setOffer(null)
    setChosen(null)
    setRerolls(MAX_REROLLS)
    setResult(null)
    setRevealed(0)
  }

  const finished = result !== null && revealed >= result.matches.length

  return (
    <div className="mayhem">
      <div className="mayhem-head">
        <h1>Champions Mayhem</h1>
        <p>Monte o time dos sonhos com pro-players de todas as eras e tente ganhar o Champions.</p>
        <div className="stats">
          <span>Jogos <b>{stats.played}</b></span>
          <span>Finais <b>{stats.finals}</b></span>
          <span>Títulos <b>{stats.titles}</b></span>
        </div>
      </div>

      <div className="mayhem-body">
        <section className="panel">
          {!done && (
            <>
              <div className="panel-title">
                <small>RODADA {round} / 5</small>
                <h2>{chosen ? 'Escolha seu jogador' : 'Escolha um time'}</h2>
              </div>

              {!offer && (
                <div className="spin-wrap">
                  <button className="btn big" onClick={spin}>SORTEAR</button>
                </div>
              )}

              {offer && !chosen && (
                <>
                  <div className="team-list">
                    {offer.map((t) => (
                      <button key={t.id} className="team-card" style={{ ['--team' as string]: t.color }} onClick={() => setChosen(t)}>
                        <div className="team-card-head">
                          <span className="tag">{t.tag}</span>
                          <div>
                            <div className="team-name">{t.team}</div>
                            <div className="team-meta">
                              {t.year} · {t.region}
                              {t.titles?.map((ti) => <span key={ti} className="title-badge">🏆 {ti}</span>)}
                            </div>
                          </div>
                        </div>
                        <div className="team-players">
                          {t.players.map((p) => (
                            <span key={p.name} className={slotFor(p, picks) ? '' : 'dim'}>
                              <i title={ROLE_LABEL[p.role]}>{ROLE_ICON[p.role]}</i> {p.name}
                            </span>
                          ))}
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="reroll">
                    <button className="btn" disabled={rerolls === 0} onClick={reroll}>↻ NOVO SORTEIO</button>
                    <span>{rerolls} restante{rerolls === 1 ? '' : 's'}</span>
                  </div>
                </>
              )}

              {chosen && (
                <>
                  <div className="chosen-head" style={{ ['--team' as string]: chosen.color }}>
                    <span className="tag">{chosen.tag}</span>
                    <div>
                      <div className="team-name">{chosen.team}</div>
                      <div className="team-meta">{chosen.year} · {chosen.region}</div>
                    </div>
                  </div>
                  <div className="player-list">
                    {chosen.players.map((p) => {
                      const slot = slotFor(p, picks)
                      return (
                        <button key={p.name} className="player-row" disabled={!slot} onClick={() => pickPlayer(p)}>
                          <span className="avatar" style={{ background: chosen.color }}>{p.name[0].toUpperCase()}</span>
                          <span className="player-name">
                            {p.name} {p.igl && <em className="igl">IGL</em>}
                          </span>
                          <span className="player-role">{ROLE_ICON[p.role]} {ROLE_LABEL[p.role]}</span>
                          <span className="player-slot">
                            {slot ? (slot === p.role ? '' : '→ Flex') : picks.some((x) => x.player.name === p.name) ? 'já escalado' : 'sem vaga'}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </>
              )}
            </>
          )}

          {done && !result && strength && (
            <div className="ready">
              <div className="panel-title">
                <small>ELENCO FECHADO</small>
                <h2>Força do time: {strength.total.toFixed(1)}</h2>
              </div>
              <ul className="breakdown">
                <li><span>Média dos jogadores</span><b>{strength.base.toFixed(1)}</b></li>
                <li><span>Estrela do time</span><b className={strength.star > 0 ? 'pos' : ''}>+{strength.star.toFixed(1)}</b></li>
                <li><span>Elo mais fraco</span><b className={strength.weakLink < 0 ? 'neg' : ''}>{strength.weakLink.toFixed(1)}</b></li>
                <li><span>IGL</span><b className={strength.igl >= 0 ? 'pos' : 'neg'}>{strength.igl >= 0 ? '+' : ''}{strength.igl.toFixed(1)}</b></li>
                <li><span>Entrosamento</span><b className={strength.chemistry > 0 ? 'pos' : ''}>+{strength.chemistry.toFixed(1)}</b></li>
              </ul>
              <button className="btn big" onClick={startTournament}>JOGAR O CHAMPIONS</button>
            </div>
          )}

          {result && (
            <div className="tournament">
              <div className="panel-title">
                <small>CHAMPIONS</small>
                <h2>Campanha</h2>
              </div>
              {result.matches.slice(0, revealed).map((m, i) => (
                <div key={i} className={`match ${m.won ? 'win' : 'loss'}`}>
                  <div className="match-head">
                    <span className="stage">{m.stage} · MD{m.bestOf}</span>
                    <span className="score">
                      {m.maps.filter((x) => x.us > x.them).length} – {m.maps.filter((x) => x.us < x.them).length}
                    </span>
                  </div>
                  <div className="match-opp">
                    vs <span className="tag small" style={{ background: m.opponent.color }}>{m.opponent.tag}</span>
                    {m.opponent.team} {m.opponent.year}
                  </div>
                  <div className="maps">
                    {m.maps.map((x) => (
                      <span key={x.map} className={x.us > x.them ? 'mw' : 'ml'}>
                        {x.map} <b>{x.us}-{x.them}</b>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
              {!finished && (
                <div className="tournament-actions">
                  <button className="btn big" onClick={() => setRevealed(revealed + 1)}>PRÓXIMA PARTIDA</button>
                  <button className="btn" onClick={() => setRevealed(result.matches.length)}>Ver tudo</button>
                </div>
              )}
              {finished && (
                <div className={`placement ${result.placement}`}>
                  <div>{result.placement === 'champion' ? '🏆 ' : ''}{PLACEMENT_LABEL[result.placement]}</div>
                  <div className="tournament-actions">
                    <button className="btn big" onClick={reset}>JOGAR DE NOVO</button>
                    <ShareButton picks={picks} result={result} />
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="panel lineup">
          <div className="panel-title">
            <small>SEU TIME</small>
            <h2>Escalação</h2>
          </div>
          {ROLES.map((role) => {
            const p = picks.find((x) => x.slot === role)
            return (
              <div key={role} className={`slot ${p ? 'filled' : ''}`}>
                <span className="slot-role">{ROLE_ICON[role]} {ROLE_LABEL[role]}</span>
                {p ? (
                  <span className="slot-player">
                    <span className="avatar" style={{ background: p.team.color }}>{p.player.name[0].toUpperCase()}</span>
                    <span>
                      <b>{p.player.name}</b> {p.player.igl && <em className="igl">IGL</em>}
                      <small>{p.team.tag} {p.team.year}</small>
                    </span>
                    {done && <span className="rating">{p.player.rating}</span>}
                  </span>
                ) : (
                  <span className="slot-empty">vazio</span>
                )}
              </div>
            )
          })}
          <p className="hint">
            Cada jogador entra na vaga da função dele; se ela já estiver ocupada, vai pro Flex.
            Os ratings só aparecem quando o elenco fecha.
          </p>
        </section>
      </div>
    </div>
  )
}

function ShareButton({ picks, result }: { picks: Pick[]; result: TournamentResult }) {
  const [copied, setCopied] = useState(false)
  function share() {
    const lines = [
      `Valodle · Champions Mayhem`,
      `${result.placement === 'champion' ? '🏆' : '❌'} ${PLACEMENT_LABEL[result.placement]}`,
      result.matches.map((m) => (m.won ? '🟩' : '🟥')).join(''),
      ...ROLES.map((r) => {
        const p = picks.find((x) => x.slot === r)!
        return `${ROLE_ICON[r]} ${p.player.name} (${p.team.tag} ${p.team.year})`
      }),
    ]
    navigator.clipboard.writeText(lines.join('\n')).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }
  return <button className="btn" onClick={share}>{copied ? 'Copiado!' : 'Compartilhar'}</button>
}
