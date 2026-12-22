import { useEffect, useMemo, useRef, useState } from 'react'
import MatchCenter, { MatchPreview } from './MatchCenter'
import { TeamBadge } from '../../components/Media'
import { PHASE, PLACEMENT_LABEL } from '../../game/simulate'
import { shareText } from '../../game/share'
import type { Entrant, Group, Match, Placement, TournamentResult } from '../../game/simulate'
import { ROLES, ROLE_LABEL } from '../../game/types'
import type { Pick } from '../../game/types'

type Tab = 'groups' | 'bracket'

const paths = [
  { key: 'upper', title: 'Chave superior', rounds: ['Quartas', 'Semifinais', 'Final'] },
  { key: 'lower', title: 'Chave inferior', rounds: ['1ª rodada', '2ª rodada', 'Semifinal', 'Final'] },
  { key: 'final', title: 'Grande final', rounds: ['Decisão'] },
] as const

const isUserMatch = (m: Match) => m.a.isUser || m.b.isUser

/**
 * O campeonato já chega todo simulado; `step` é a última fase revelada
 * (-1 = só o sorteio dos grupos).
 */
export default function Tournament({ result, picks, onUserDone, onReset }: {
  result: TournamentResult
  picks: Pick[]
  /** chamado uma vez, quando a última partida do jogador é revelada */
  onUserDone: (placement: Placement) => void
  onReset: () => void
}) {
  const [step, setStep] = useState(-1)
  const [tab, setTab] = useState<Tab>('groups')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const [playing, setPlaying] = useState<Match | null>(null)
  const [speed, setSpeed] = useState(1)
  const center = useRef<HTMLDivElement>(null)
  const upcoming = result.userMatches.find(m => m.phase > step)
  const userDone = step >= result.userLastPhase
  const allDone = step >= PHASE.final
  // O detalhe só aparece na aba a que a partida pertence.
  const selected = result.matches.find(
    (m) => m.id === selectedId && m.phase <= step && (m.group ? 'groups' : 'bracket') === tab,
  )

  function revealUpTo(next: number) {
    setStep(next)
    setTab(next >= PHASE.quarters ? 'bracket' : 'groups')
    const shown = result.userMatches.filter((m) => m.phase <= next)
    setSelectedId(next === PHASE.final && (userDone || result.userLastPhase < PHASE.quarters)
      ? 'f' : shown.at(-1)?.id ?? null)
    if (!userDone && next >= result.userLastPhase) onUserDone(result.placement)
  }

  function finishMatch() {
    if (!playing) return
    setPlaying(null)
    // Reprises não mexem no andamento nem no histórico de campanhas.
    if (playing.phase <= step) return
    // Resolve as partidas intermediárias que definem o próximo adversário.
    const next = result.userMatches.find(m => m.phase > playing.phase)
    revealUpTo(next ? next.phase - 1 : playing.phase)
  }

  useEffect(() => {
    center.current?.scrollIntoView({ block: 'start' })
  }, [playing, selectedId])


  return (
    <div className="tournament" ref={center}>
      {userDone && !playing && <Finale placement={result.placement} />}

      {playing ? (
        <MatchCenter key={`live-${playing.id}`} match={playing}
          playback={{ speed, onSpeed: setSpeed, onFinish: finishMatch }} />
      ) : selected ? (
        <MatchCenter key={selected.id} match={selected} onReplay={() => setPlaying(selected)} />
      ) : upcoming && <MatchPreview match={upcoming} />}

      {!playing && upcoming?.bracket && (
        <p className="hint center">{upcoming.bracket === 'lower' ? 'Chave inferior · Uma derrota encerra sua campanha.'
          : upcoming.bracket === 'upper' ? 'Chave superior · Se perder, você segue pela chave inferior.'
          : 'Grande final · Quem vencer três mapas leva a taça.'}</p>
      )}
      {!playing && (
        <div className="tournament-actions">
          {upcoming && (
            <button className="btn primary big" onClick={() => setPlaying(upcoming)}>
              Jogar · {upcoming.label} · {upcoming.a.isUser ? upcoming.b.team?.tag : upcoming.a.team?.tag}
            </button>
          )}
          {userDone && (
            <>
              <button className="btn primary big" onClick={onReset}>Jogar de novo</button>
              <ShareButton picks={picks} result={result} />
            </>
          )}
          {!allDone && (
            <button className="btn ghost" onClick={() => revealUpTo(PHASE.final)}>
              {userDone ? 'Ver quem foi campeão' : 'Ver tudo'}
            </button>
          )}
        </div>
      )}

      <div className="tabs">
        <button className={tab === 'groups' ? 'on' : ''} aria-pressed={tab === 'groups'} onClick={() => setTab('groups')}>Grupos</button>
        <button className={tab === 'bracket' ? 'on' : ''} aria-pressed={tab === 'bracket'} onClick={() => setTab('bracket')}>Chaveamento</button>
      </div>

      {tab === 'groups' ? (
        <div className="groups">
          {result.groups.map((g) => (
            <GroupCard
              key={g.name}
              group={g}
              matches={result.matches.filter((m) => m.group === g.name && m.phase <= step)}
              selectedId={selectedId}
              onSelect={setSelectedId}
              disabled={!!playing}
            />
          ))}
        </div>
      ) : (
        <div className="playoffs">
          {paths.map(path => {
            const games = result.matches.filter(m => m.bracket === path.key)
            const phases = [...new Set(games.map(m => m.phase))]
            return (
              <section key={path.key}>
                <h3>{path.title}</h3>
                <div className="playoff-grid">
                  {phases.map((phase, i) => {
                    const matches = games.filter(m => m.phase === phase)
                    return (
                      <div key={phase} className="bracket-col">
                        <div className="bracket-title">{path.rounds[i]} · MD{matches[0].bestOf}</div>
                        {matches.map(m => (
                          <BracketMatch key={m.id} match={m} step={step}
                            played={step >= phase} disabled={!!playing}
                            selected={selectedId === m.id} onSelect={() => setSelectedId(m.id)} />
                        ))}
                      </div>
                    )
                  })}
                  {path.key === 'final' && (
                    <div className={`champion-box ${allDone ? 'on' : ''}`}>
                      <span className="cup">🏆</span>
                      {allDone ? <EntrantName entrant={result.champion} /> : <span className="tbd">A definir</span>}
                    </div>
                  )}
                </div>
              </section>
            )
          })}
        </div>
      )}
      {step >= 0 && !playing && <p className="hint center">Selecione uma partida para rever os rounds e as estatísticas.</p>}
    </div>
  )
}

function EntrantName({ entrant }: { entrant: Entrant }) {
  return (
    <span className={`entrant ${entrant.isUser ? 'user' : ''}`} title={entrant.team ? `${entrant.name} ${entrant.team.year}` : entrant.name}>
      {entrant.team ? <TeamBadge team={entrant.team} small /> : <span className="user-badge">★</span>}
      <span className="entrant-name">{entrant.name}</span>
      {entrant.team && <span className="year">{entrant.team.year}</span>}
    </span>
  )
}

function BracketMatch({ match: m, step, played, selected, disabled, onSelect }: {
  match: Match; step: number; played: boolean; selected: boolean; disabled: boolean; onSelect: () => void
}) {
  // O vencedor e o perdedor da final superior aguardam a definição da chave inferior.
  const known = (e: Entrant) => step >= (e === m.a && m.phase >= PHASE.lowerFinal ? PHASE.upperFinal : m.phase - 1)
  const side = (e: Entrant, score: number) => (
    <span className={`bm-side ${played ? (m.winner === e ? 'won' : 'lost') : ''}`}>
      {known(e) ? <EntrantName entrant={e} /> : <span className="tbd">A definir</span>}
      <b>{played ? score : ''}</b>
    </span>
  )
  return (
    <button
      className={`bm ${(known(m.a) && m.a.isUser) || (known(m.b) && m.b.isUser) ? 'mine' : ''} ${selected && played ? 'selected' : ''}`}
      disabled={!played || disabled}
      onClick={onSelect}
    >
      {side(m.a, m.scoreA)}
      {side(m.b, m.scoreB)}
    </button>
  )
}

function GroupCard({ group, matches, selectedId, disabled, onSelect }: {
  group: Group; matches: Match[]; selectedId: string | null; disabled: boolean; onSelect: (id: string) => void
}) {
  const rows = group.teams
    .map((t) => ({
      team: t,
      w: matches.filter((m) => m.winner === t).length,
      l: matches.filter((m) => m.loser === t).length,
    }))
    .sort((x, y) => {
      const rank = (r: typeof x) => (r.w === 2 ? group.qualified.indexOf(r.team) : 2)
      return rank(x) - rank(y) || y.w - x.w || x.l - y.l
    })
  return (
    <div className={`group ${group.teams.some((t) => t.isUser) ? 'mine' : ''}`}>
      <h3>Grupo {group.name}</h3>
      <div className="standings">
        {rows.map(({ team, w, l }) => (
          <div key={team.id} className={`standing ${w === 2 ? 'in' : l === 2 ? 'out' : ''}`}>
            <EntrantName entrant={team} />
            <b>{w}–{l}</b>
          </div>
        ))}
      </div>
      {matches.length > 0 && (
        <div className="group-matches">
          {matches.map((m) => (
            <button
              key={m.id}
              className={`gm ${selectedId === m.id ? 'selected' : ''} ${isUserMatch(m) ? 'mine' : ''}`}
              title={`${m.label}: ${m.a.name} ${m.scoreA} a ${m.scoreB} ${m.b.name}`}
              disabled={disabled}
              onClick={() => onSelect(m.id)}
            >
              <small>{m.label}</small>
              <span className={m.winner === m.a ? 'won' : ''}>{m.a.team?.tag ?? 'Você'}</span>
              <b>{m.scoreA}–{m.scoreB}</b>
              <span className={m.winner === m.b ? 'won' : ''}>{m.b.team?.tag ?? 'Você'}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Finale({ placement }: { placement: Placement }) {
  const champion = placement === 'champion'
  const confetti = useMemo(
    () => Array.from({ length: champion ? 60 : 0 }, () => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.8,
      dur: 1.8 + Math.random() * 1.4,
      color: ['#ff4655', '#f5c542', '#ece8e1', '#3ddc97'][Math.floor(Math.random() * 4)],
    })),
    [champion],
  )
  return (
    <div className={`placement ${placement}`}>
      {champion && (
        <div className="confetti" aria-hidden>
          {confetti.map((c, i) => (
            <i key={i} style={{ left: `${c.left}%`, background: c.color, animationDelay: `${c.delay}s`, animationDuration: `${c.dur}s` }} />
          ))}
        </div>
      )}
      {champion && <div className="trophy">🏆</div>}
      <div className="placement-label">{PLACEMENT_LABEL[placement]}</div>
    </div>
  )
}

function ShareButton({ picks, result }: { picks: Pick[]; result: TournamentResult }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  async function share() {
    const text = [
      `Valodle · Champions Draft`,
      `${result.placement === 'champion' ? '🏆' : '❌'} ${PLACEMENT_LABEL[result.placement]}`,
      result.userMatches.map((m) => (m.winner.isUser ? '🟩' : '🟥')).join(''),
      ...ROLES.map((r) => {
        const p = picks.find((x) => x.slot === r)!
        return `${ROLE_LABEL[r]}: ${p.player.name} (${p.team.tag} ${p.team.year})`
      }),
    ].join('\n')
    const r = await shareText(text)
    if (r === 'shared') return
    setState(r)
    setTimeout(() => setState('idle'), 1800)
  }
  return (
    <button className="btn ghost" onClick={share}>
      {state === 'copied' ? 'Copiado!' : state === 'failed' ? 'Não deu pra copiar' : 'Compartilhar'}
    </button>
  )
}
