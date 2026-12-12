import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { TEAMS } from '../../data/teams'
import { ROLES, ROLE_LABEL } from '../../game/types'
import type { Pick, Player, Role, TeamSeason } from '../../game/types'
import { lineupStrength } from '../../game/strength'
import { PLACEMENT_LABEL, runTournament, shuffle } from '../../game/simulate'
import type { Placement, TournamentResult } from '../../game/simulate'
import RoleIcon from '../../components/RoleIcon'
import { Avatar, TeamBadge } from '../../components/Media'

const MAX_REROLLS = 3
const ROLL_MS = 650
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

const AGENT_NAMES: Record<string, string> = { kayo: 'KAY/O' }
const agentName = (a: string) => AGENT_NAMES[a] ?? a[0].toUpperCase() + a.slice(1)

const teamVar = (color: string) => ({ ['--team' as string]: color }) as CSSProperties

const STAGES: { key: string; label: string }[] = [
  { key: 'groups', label: 'Grupos' },
  { key: 'quarters', label: 'Quartas' },
  { key: 'semis', label: 'Semi' },
  { key: 'final', label: 'Final' },
]

function stageIndex(stage: string): number {
  if (stage.startsWith('Grupos')) return 0
  if (stage.startsWith('Quartas')) return 1
  if (stage.startsWith('Semi')) return 2
  return 3
}

export default function Mayhem() {
  const [picks, setPicks] = useState<Pick[]>([])
  const [offer, setOffer] = useState<TeamSeason[] | null>(null)
  const [rolling, setRolling] = useState<TeamSeason[] | null>(null)
  const [chosen, setChosen] = useState<TeamSeason | null>(null)
  const [rerolls, setRerolls] = useState(MAX_REROLLS)
  const [result, setResult] = useState<TournamentResult | null>(null)
  const [revealed, setRevealed] = useState(0)
  const [stats, setStats] = useState<Stats>(loadStats)
  const [lastSlot, setLastSlot] = useState<Role | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearInterval(timer.current), [])

  const round = Math.min(picks.length + 1, 5)
  const done = picks.length === 5
  const strength = useMemo(() => (done ? lineupStrength(picks) : null), [done, picks])

  /** Sorteio com efeito de "roleta" antes de revelar os 3 times. */
  function spin() {
    const final = drawTeams(picks)
    setChosen(null)
    setOffer(null)
    const started = Date.now()
    setRolling(shuffle(TEAMS).slice(0, 3))
    window.clearInterval(timer.current)
    timer.current = window.setInterval(() => {
      if (Date.now() - started >= ROLL_MS) {
        window.clearInterval(timer.current)
        setRolling(null)
        setOffer(final)
      } else {
        setRolling(shuffle(TEAMS).slice(0, 3))
      }
    }, 70)
  }

  function reroll() {
    if (rerolls === 0 || rolling) return
    setRerolls(rerolls - 1)
    spin()
  }

  function pickPlayer(player: Player) {
    if (!chosen) return
    const slot = slotFor(player, picks)
    if (!slot) return
    setPicks([...picks, { player, team: chosen, slot }])
    setLastSlot(slot)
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
    setLastSlot(null)
  }

  const finished = result !== null && revealed >= result.matches.length
  const currentStage = result ? stageIndex(result.matches[Math.max(0, revealed - 1)].stage) : -1

  return (
    <div className="mayhem">
      <div className="mayhem-head">
        <div className="eyebrow">Modo de draft</div>
        <h1>Champions <span>Mayhem</span></h1>
        <p>Monte o time dos sonhos com pro-players de todas as eras e tente ganhar o Champions.</p>
        <div className="stats">
          <div><b>{stats.played}</b><span>Jogos</span></div>
          <div><b>{stats.finals}</b><span>Finais</span></div>
          <div><b>{stats.titles}</b><span>Títulos</span></div>
        </div>
      </div>

      <div className="mayhem-body">
        <section className="panel main-panel">
          {!done && (
            <>
              <div className="rounds">
                {[1, 2, 3, 4, 5].map((n) => (
                  <span key={n} className={n < round ? 'done' : n === round ? 'current' : ''} />
                ))}
              </div>
              <div className="panel-title">
                <small>Rodada {round} / 5</small>
                <h2>{chosen ? 'Escolha seu jogador' : 'Escolha um time'}</h2>
              </div>

              {!offer && !rolling && (
                <div className="spin-wrap">
                  <button className="btn primary big" onClick={spin}>
                    <span>Sortear times</span>
                  </button>
                  <p>3 times históricos de 2021 a 2026 vão aparecer. Escolha um e pegue um jogador dele.</p>
                </div>
              )}

              {(rolling || (offer && !chosen)) && (
                <>
                  <div className={`team-list ${rolling ? 'is-rolling' : ''}`}>
                    {(rolling ?? offer!).map((t, i) => (
                      <button
                        key={rolling ? `r${i}` : t.id}
                        className="team-card"
                        style={{ ...teamVar(t.color), animationDelay: rolling ? '0s' : `${i * 70}ms` }}
                        onClick={() => !rolling && setChosen(t)}
                        disabled={!!rolling}
                      >
                        <div className="team-card-head">
                          <TeamBadge team={t} />
                          <div className="team-id">
                            <div className="team-name">{t.team}</div>
                            <div className="team-meta">
                              <span className="year">{t.year}</span> · {t.region}
                            </div>
                          </div>
                          {t.titles?.map((ti) => <span key={ti} className="title-badge">🏆 {ti}</span>)}
                        </div>
                        <div className="team-players">
                          {t.players.map((p) => (
                            <span key={p.name} className={slotFor(p, picks) ? '' : 'dim'}>
                              <RoleIcon role={p.role} size={14} /> {p.name}
                            </span>
                          ))}
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="reroll">
                    <button className="btn ghost" disabled={rerolls === 0 || !!rolling} onClick={reroll}>
                      ↻ Novo sorteio
                    </button>
                    <span className="pips">
                      {Array.from({ length: MAX_REROLLS }, (_, i) => <i key={i} className={i < rerolls ? 'on' : ''} />)}
                    </span>
                  </div>
                </>
              )}

              {chosen && (
                <>
                  <div className="chosen-head" style={teamVar(chosen.color)}>
                    <button className="back" onClick={() => setChosen(null)} title="Voltar aos times">←</button>
                    <TeamBadge team={chosen} />
                    <div>
                      <div className="team-name">{chosen.team}</div>
                      <div className="team-meta"><span className="year">{chosen.year}</span> · {chosen.region}</div>
                    </div>
                  </div>
                  <div className="player-list">
                    {chosen.players.map((p, i) => {
                      const slot = slotFor(p, picks)
                      const already = picks.some((x) => x.player.name === p.name)
                      return (
                        <button
                          key={p.name}
                          className="player-row"
                          style={{ ...teamVar(chosen.color), animationDelay: `${i * 50}ms` }}
                          disabled={!slot}
                          onClick={() => pickPlayer(p)}
                        >
                          <Avatar player={p} color={chosen.color} />
                          <span className="player-name">
                            {p.name} {p.igl && <em className="igl">IGL</em>}
                            {p.stats && <small className="agents">{p.stats.agents.map(agentName).join(' · ')}</small>}
                          </span>
                          <span className="player-role"><RoleIcon role={p.role} size={16} /> {ROLE_LABEL[p.role]}</span>
                          <span className="player-slot">
                            {slot ? (slot === p.role ? 'Escalar' : 'Escalar no Flex') : already ? 'Já escalado' : 'Sem vaga'}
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
                <small>Elenco fechado</small>
                <h2>Força do time</h2>
              </div>
              <Gauge value={strength.total} />
              <ul className="breakdown">
                <Row label="Média dos jogadores" value={strength.base} plain />
                <Row label="Estrela do time" value={strength.star} />
                <Row label="Elo mais fraco" value={strength.weakLink} />
                <Row label="IGL" value={strength.igl} />
                <Row label="Entrosamento" value={strength.chemistry} />
              </ul>
              <button className="btn primary big" onClick={startTournament}><span>Jogar o Champions</span></button>
            </div>
          )}

          {result && (
            <div className="tournament">
              <div className="panel-title">
                <small>Champions</small>
                <h2>Campanha</h2>
              </div>
              <div className="path">
                {STAGES.map((s, i) => {
                  const reached = i <= currentStage
                  const lostHere = finished && result.placement !== 'champion' && i === currentStage
                  const won = finished && (result.placement === 'champion' || i < currentStage)
                  return (
                    <div key={s.key} className={`path-step ${reached ? 'reached' : ''} ${lostHere ? 'lost' : ''} ${won && reached ? 'won' : ''}`}>
                      <span className="dot" />
                      <span>{s.label}</span>
                    </div>
                  )
                })}
              </div>
              <div className="matches">
                {result.matches.slice(0, revealed).map((m, i) => {
                  const w = m.maps.filter((x) => x.us > x.them).length
                  const l = m.maps.length - w
                  const latest = i === revealed - 1
                  return (
                    <div key={i} className={`match ${m.won ? 'win' : 'loss'} ${latest ? 'latest' : ''}`} style={teamVar(m.opponent.color)}>
                      <div className="match-head">
                        <span className="stage">{m.stage} · MD{m.bestOf}</span>
                        <span className={`result-tag ${m.won ? 'win' : 'loss'}`}>{m.won ? 'Vitória' : 'Derrota'}</span>
                      </div>
                      <div className="match-line">
                        <span className="side us">Seu time</span>
                        <span className="score">{w}<i>:</i>{l}</span>
                        <span className="side them">
                          <TeamBadge team={m.opponent} small />
                          {m.opponent.team} <span className="year">{m.opponent.year}</span>
                        </span>
                      </div>
                      <div className="maps">
                        {m.maps.map((x, k) => (
                          <span key={x.map} className={x.us > x.them ? 'mw' : 'ml'} style={{ animationDelay: latest ? `${200 + k * 250}ms` : '0ms' }}>
                            <small>{x.map}</small>
                            <b>{x.us}–{x.them}</b>
                          </span>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
              {!finished && (
                <div className="tournament-actions">
                  <button className="btn primary big" onClick={() => setRevealed(revealed + 1)}><span>Próxima partida</span></button>
                  <button className="btn ghost" onClick={() => setRevealed(result.matches.length)}>Ver tudo</button>
                </div>
              )}
              {finished && <Finale placement={result.placement} picks={picks} result={result} onReset={reset} />}
            </div>
          )}
        </section>

        <section className="panel lineup">
          <div className="panel-title">
            <small>Seu time</small>
            <h2>Escalação</h2>
          </div>
          <div className="slots">
            {ROLES.map((role) => {
              const p = picks.find((x) => x.slot === role)
              return (
                <div
                  key={role}
                  className={`slot ${p ? 'filled' : ''} ${p && role === lastSlot ? 'just-filled' : ''}`}
                  style={p ? teamVar(p.team.color) : undefined}
                >
                  {p ? <Avatar player={p.player} color={p.team.color} size="sm" /> : <span className="slot-icon"><RoleIcon role={role} size={20} /></span>}
                  {p ? (
                    <span className="slot-player">
                      <span className="slot-name">
                        {p.player.name} {p.player.igl && <em className="igl">IGL</em>}
                      </span>
                      <small>
                        {ROLE_LABEL[role]} · {p.team.tag} {p.team.year}
                        {done && p.player.stats && <> · R {p.player.stats.r.toFixed(2)} · ACS {p.player.stats.acs}</>}
                      </small>
                    </span>
                  ) : (
                    <span className="slot-player empty">
                      <span className="slot-name">{ROLE_LABEL[role]}</span>
                      <small>vaga aberta</small>
                    </span>
                  )}
                  {p && done && <span className="rating">{p.player.rating}</span>}
                </div>
              )
            })}
          </div>
          <p className="hint">
            Cada jogador entra na vaga da função dele; se ela já estiver ocupada, vai pro Flex.
            Os ratings só aparecem quando o elenco fecha.
          </p>
        </section>
      </div>
    </div>
  )
}

function Row({ label, value, plain }: { label: string; value: number; plain?: boolean }) {
  const cls = plain ? '' : value > 0 ? 'pos' : value < 0 ? 'neg' : 'zero'
  const txt = plain ? value.toFixed(1) : `${value > 0 ? '+' : ''}${value.toFixed(1)}`
  return <li><span>{label}</span><b className={cls}>{txt}</b></li>
}

/** Medidor da força do time, animado de 0 até o valor. */
function Gauge({ value }: { value: number }) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 900)
      setShown(value * (1 - Math.pow(1 - t, 3)))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  // escala 75–95 ocupa a barra inteira
  const pct = Math.max(0, Math.min(1, (shown - 75) / 20)) * 100
  const tier = value >= 90 ? 'Favorito ao título' : value >= 87 ? 'Candidato' : value >= 84 ? 'Azarão' : 'Precisa de milagre'
  return (
    <div className="gauge">
      <div className="gauge-value">{shown.toFixed(1)}</div>
      <div className="gauge-bar"><span style={{ width: `${pct}%` }} /></div>
      <div className="gauge-tier">{tier}</div>
    </div>
  )
}

function Finale({ placement, picks, result, onReset }: {
  placement: Placement; picks: Pick[]; result: TournamentResult; onReset: () => void
}) {
  const champion = placement === 'champion'
  const confetti = useMemo(
    () => Array.from({ length: champion ? 60 : 0 }, () => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.8,
      dur: 1.8 + Math.random() * 1.4,
      color: ['#ff4655', '#f5c542', '#ece8e1', '#3ddc97'][Math.floor(Math.random() * 4)],
      rot: Math.random() * 360,
    })),
    [champion],
  )
  return (
    <div className={`placement ${placement}`}>
      {champion && (
        <div className="confetti" aria-hidden>
          {confetti.map((c, i) => (
            <i key={i} style={{ left: `${c.left}%`, background: c.color, animationDelay: `${c.delay}s`, animationDuration: `${c.dur}s`, transform: `rotate(${c.rot}deg)` }} />
          ))}
        </div>
      )}
      {champion && <div className="trophy">🏆</div>}
      <div className="placement-label">{PLACEMENT_LABEL[placement]}</div>
      <div className="tournament-actions">
        <button className="btn primary big" onClick={onReset}><span>Jogar de novo</span></button>
        <ShareButton picks={picks} result={result} />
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
        return `${ROLE_LABEL[r]}: ${p.player.name} (${p.team.tag} ${p.team.year})`
      }),
    ]
    navigator.clipboard.writeText(lines.join('\n')).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }
  return <button className="btn ghost" onClick={share}>{copied ? 'Copiado!' : 'Compartilhar'}</button>
}
