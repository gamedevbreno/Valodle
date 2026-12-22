import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { TEAMS } from '../../data/teams'
import { ROLES, ROLE_LABEL } from '../../game/types'
import type { Pick, Player, Role, TeamSeason } from '../../game/types'
import { lineupStrength } from '../../game/strength'
import { runTournament, shuffle } from '../../game/simulate'
import type { Placement, TournamentResult } from '../../game/simulate'
import RoleIcon from '../../components/RoleIcon'
import { Avatar, TeamBadge } from '../../components/Media'
import Tournament from './Tournament'
import { agentName } from '../../game/labels'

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

const teamVar = (color: string) => ({ ['--team' as string]: color }) as CSSProperties

export default function Mayhem() {
  const [picks, setPicks] = useState<Pick[]>([])
  const [offer, setOffer] = useState<TeamSeason[] | null>(null)
  const [rolling, setRolling] = useState<TeamSeason[] | null>(null)
  const [pendingTeam, setPendingTeam] = useState<TeamSeason | null>(null)
  const [chosen, setChosen] = useState<TeamSeason | null>(null)
  const [rerolls, setRerolls] = useState(MAX_REROLLS)
  const [result, setResult] = useState<TournamentResult | null>(null)
  const [stats, setStats] = useState<Stats>(loadStats)
  const [lastSlot, setLastSlot] = useState<Role | null>(null)
  const playerHeading = useRef<HTMLHeadingElement>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearInterval(timer.current), [])

  useEffect(() => {
    if (chosen) playerHeading.current?.focus()
  }, [chosen])

  const round = Math.min(picks.length + 1, 5)
  const done = picks.length === 5
  const strength = useMemo(() => (done ? lineupStrength(picks) : null), [done, picks])

  /** Sorteio com efeito de "roleta" antes de revelar os 3 times. */
  function spin() {
    const final = drawTeams(picks)
    setPendingTeam(null)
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
    if (rerolls === 0 || rolling || chosen) return
    setRerolls(rerolls - 1)
    spin()
  }

  function confirmTeam() {
    if (!pendingTeam || rolling || chosen) return
    setChosen(pendingTeam)
    setPendingTeam(null)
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
    if (strength) setResult(runTournament(strength.total, TEAMS))
  }

  /** Só conta quando a campanha termina na tela, pra não entregar o resultado antes. */
  function recordResult(placement: Placement) {
    const next: Stats = {
      played: stats.played + 1,
      titles: stats.titles + (placement === 'champion' ? 1 : 0),
      finals: stats.finals + (placement === 'champion' || placement === 'final' ? 1 : 0),
    }
    setStats(next)
    localStorage.setItem(STATS_KEY, JSON.stringify(next))
  }

  function reset() {
    setPicks([])
    setPendingTeam(null)
    setOffer(null)
    setChosen(null)
    setRerolls(MAX_REROLLS)
    setResult(null)
    setLastSlot(null)
  }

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

      <div className={`mayhem-body ${result ? 'in-tournament' : ''}`}>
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
                <h2 ref={playerHeading} tabIndex={-1}>{chosen ? 'Escolha seu jogador' : 'Escolha um time'}</h2>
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
                        aria-pressed={pendingTeam?.id === t.id}
                        onClick={() => setPendingTeam(t)}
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
                  {pendingTeam && (
                    <div className="team-confirm">
                      <p>
                        Confirmar <strong>{pendingTeam.team} {pendingTeam.year}</strong>?
                        Os ratings serão revelados e o time ficará travado nesta rodada.
                      </p>
                      <div className="team-confirm-actions">
                        <button className="btn ghost" onClick={() => setPendingTeam(null)}>Cancelar</button>
                        <button className="btn primary" autoFocus onClick={confirmTeam}>Escolher este time</button>
                      </div>
                    </div>
                  )}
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
                    <TeamBadge team={chosen} />
                    <div>
                      <div className="team-name">{chosen.team}</div>
                      <div className="team-meta"><span className="year">{chosen.year}</span> · {chosen.region}{chosen.iglUnknown && ' · IGL desconhecido'}</div>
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
                          <span className="player-details">
                            <span className="player-role"><RoleIcon role={p.role} size={16} /> {ROLE_LABEL[p.role]}</span>
                            <span className="player-rating">Rating <b>{p.rating}</b></span>
                            <span className="player-slot">
                              {slot ? (slot === p.role ? 'Escalar' : 'Escalar no Flex') : already ? 'Já escalado' : 'Sem vaga'}
                            </span>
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
                <Row label={strength.iglUnknown ? 'IGL desconhecido' : 'IGL'} value={strength.igl} />
                <Row label="Entrosamento" value={strength.chemistry} />
              </ul>
              <button className="btn primary big" onClick={startTournament}><span>Jogar o Champions</span></button>
            </div>
          )}

          {result && (
            <Tournament result={result} picks={picks} onUserDone={recordResult} onReset={reset} />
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
