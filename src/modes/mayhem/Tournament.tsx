import { useMemo, useState } from 'react'
import { TeamBadge } from '../../components/Media'
import { PHASE, PLACEMENT_LABEL } from '../../game/simulate'
import { shareText } from '../../game/share'
import type { Entrant, Group, Match, Placement, TournamentResult } from '../../game/simulate'
import { ROLES, ROLE_LABEL } from '../../game/types'
import type { Pick } from '../../game/types'

type Tab = 'groups' | 'bracket'

const PLAY_LABEL = [
  'Jogar abertura',
  'Jogar 2ª rodada',
  'Jogar decisiva',
  'Jogar quartas',
  'Jogar semifinal',
  'Jogar a final',
]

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
    setSelectedId(next >= PHASE.final && userDone ? 'f' : shown[shown.length - 1]?.id ?? null)
    if (!userDone && next >= result.userLastPhase) onUserDone(result.placement)
  }

  function advance() {
    let next = step + 1
    // Quem classificou (ou caiu) sem decisiva não precisa de um clique só pra ela.
    if (next === PHASE.second && !result.userMatches.some((m) => m.phase === PHASE.decider)) next = PHASE.decider
    revealUpTo(next)
  }

  const groupsOver = step === PHASE.decider && !userDone
  const phaseMatches = (phase: number) => result.matches.filter((m) => m.phase === phase)

  return (
    <div className="tournament">
      <div className="panel-title">
        <small>Champions</small>
        <h2>{tab === 'groups' ? 'Fase de grupos' : 'Chaveamento'}</h2>
      </div>

      <div className="tabs">
        <button className={tab === 'groups' ? 'on' : ''} aria-pressed={tab === 'groups'} onClick={() => setTab('groups')}>Grupos</button>
        <button className={tab === 'bracket' ? 'on' : ''} aria-pressed={tab === 'bracket'} onClick={() => setTab('bracket')}>Chaveamento</button>
      </div>

      {userDone && <Finale placement={result.placement} />}

      <div className="tournament-actions">
        {!userDone && (groupsOver && tab === 'groups' ? (
          <button className="btn primary big" onClick={() => setTab('bracket')}><span>Ver chaveamento</span></button>
        ) : (
          <button className="btn primary big" onClick={advance}><span>{PLAY_LABEL[step + 1]}</span></button>
        ))}
        {userDone && (
          <>
            <button className="btn primary big" onClick={onReset}><span>Jogar de novo</span></button>
            <ShareButton picks={picks} result={result} />
          </>
        )}
        {!allDone && (
          <button className="btn ghost" onClick={() => revealUpTo(PHASE.final)}>
            {userDone ? 'Ver quem foi campeão' : 'Ver tudo'}
          </button>
        )}
      </div>

      {selected && <MatchDetail key={selected.id} match={selected} />}

      {tab === 'groups' ? (
        <div className="groups">
          {result.groups.map((g) => (
            <GroupCard
              key={g.name}
              group={g}
              matches={result.matches.filter((m) => m.group === g.name && m.phase <= step)}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          ))}
        </div>
      ) : (
        <div className="bracket-scroll">
          <div className="bracket">
            {[
              { title: 'Quartas · MD3', phase: PHASE.quarters },
              { title: 'Semifinal · MD3', phase: PHASE.semis },
              { title: 'Final · MD5', phase: PHASE.final },
            ].map(({ title, phase }) => (
              <div key={phase} className="bracket-col">
                <div className="bracket-title">{title}</div>
                <div className="bracket-body">
                  {phaseMatches(phase).map((m) => (
                    <div key={m.id} className="bracket-slot">
                      <BracketMatch
                        match={m}
                        known={step >= phase - 1}
                        played={step >= phase}
                        selected={selectedId === m.id}
                        onSelect={() => setSelectedId(m.id)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <div className="bracket-col">
              <div className="bracket-title">Campeão</div>
              <div className="bracket-body">
                <div className="bracket-slot">
                  <div className={`champion-box ${allDone ? 'on' : ''}`}>
                    <span className="cup">🏆</span>
                    {allDone ? <EntrantName entrant={result.champion} /> : <span className="tbd">A definir</span>}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <p className="hint center">Clique em qualquer partida já jogada pra ver os mapas.</p>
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

function BracketMatch({ match: m, known, played, selected, onSelect }: {
  match: Match; known: boolean; played: boolean; selected: boolean; onSelect: () => void
}) {
  const side = (e: Entrant, score: number) => (
    <span className={`bm-side ${played ? (m.winner === e ? 'won' : 'lost') : ''}`}>
      {known ? <EntrantName entrant={e} /> : <span className="tbd">A definir</span>}
      <b>{played ? score : ''}</b>
    </span>
  )
  return (
    <button
      className={`bm ${known && isUserMatch(m) ? 'mine' : ''} ${selected && played ? 'selected' : ''}`}
      disabled={!played}
      onClick={onSelect}
    >
      {side(m.a, m.scoreA)}
      {side(m.b, m.scoreB)}
    </button>
  )
}

function GroupCard({ group, matches, selectedId, onSelect }: {
  group: Group; matches: Match[]; selectedId: string | null; onSelect: (id: string) => void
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

/** Placar e mapas da partida selecionada; o time do jogador fica sempre à esquerda. */
function MatchDetail({ match: m }: { match: Match }) {
  const flip = m.b.isUser
  const [left, right] = flip ? [m.b, m.a] : [m.a, m.b]
  const [sl, sr] = flip ? [m.scoreB, m.scoreA] : [m.scoreA, m.scoreB]
  const mine = isUserMatch(m)
  const tone = mine ? (m.winner.isUser ? 'win' : 'loss') : 'neutral'
  return (
    <div className={`match ${tone}`}>
      <div className="match-head">
        <span className="stage">{m.group ? `Grupo ${m.group} · ` : ''}{m.label} · MD{m.bestOf}</span>
        {mine && <span className={`result-tag ${tone}`}>{m.winner.isUser ? 'Vitória' : 'Derrota'}</span>}
      </div>
      <div className="match-line">
        <span className="side left"><EntrantName entrant={left} /></span>
        <span className="score">{sl}<i>:</i>{sr}</span>
        <span className="side"><EntrantName entrant={right} /></span>
      </div>
      <div className="maps">
        {m.maps.map((x, k) => {
          const [l, r] = flip ? [x.b, x.a] : [x.a, x.b]
          return (
            <span key={x.map} className={mine ? (l > r ? 'mw' : 'ml') : ''} style={{ animationDelay: `${100 + k * 180}ms` }}>
              <small>{x.map}</small>
              <b>{l}–{r}</b>
            </span>
          )
        })}
      </div>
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
      `Valodle · Champions Mayhem`,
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
