import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ROLE_LABEL } from '../../game/types'
import type { CurrentTeam } from '../../game/types'
import {
  PRO_PLAYERS, DAILY_POOL, CURRENT_UPDATED, agentName, compare, countryName, dailyPlayer, normalize, today,
} from '../../game/players'
import type { Clue, ProPlayer } from '../../game/players'
import RoleIcon from '../../components/RoleIcon'
import { shareText } from '../../game/share'
import { Avatar, TeamBadge, asset } from '../../components/Media'

const SAVE_KEY = 'valodle.classic'
/** Dia 1 do jogador do dia, pra numerar os desafios no compartilhar */
const LAUNCH = new Date(2026, 11, 13)
const dayNumber = (date: string) => {
  const [y, m, d] = date.split('-').map(Number)
  return Math.round((new Date(y, m - 1, d).getTime() - LAUNCH.getTime()) / 86_400_000) + 1
}
const SQUARE = { hit: '🟩', close: '🟨', miss: '🟥' } as const
const BY_KEY = new Map(PRO_PLAYERS.map((p) => [p.key, p]))

interface Save {
  date: string
  guesses: string[]
  wins: number
  streak: number
  best: number
  /** último dia vencido, pra saber se a sequência continua */
  lastWin?: string
}

function load(): Save {
  const empty: Save = { date: today(), guesses: [], wins: 0, streak: 0, best: 0 }
  try {
    const s = { ...empty, ...JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}') } as Save
    return s.date === today() ? s : { ...s, date: today(), guesses: [] }
  } catch {
    return empty
  }
}

const yesterday = () => {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return today(d)
}

const randomPlayer = (not?: ProPlayer) => {
  const pool = DAILY_POOL.filter((p) => p !== not)
  return pool[Math.floor(Math.random() * pool.length)]
}

function useCountdown() {
  const [left, setLeft] = useState('')
  useEffect(() => {
    const tick = () => {
      const now = new Date()
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      const s = Math.max(0, Math.floor((next.getTime() - now.getTime()) / 1000))
      setLeft([s / 3600, (s % 3600) / 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':'))
    }
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [])
  return left
}

export default function Classic() {
  const [save, setSave] = useState<Save>(load)
  const [practice, setPractice] = useState<{ answer: ProPlayer; guesses: string[]; gaveUp?: boolean } | null>(null)
  const countdown = useCountdown()

  useEffect(() => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save))
  }, [save])

  const answer = practice?.answer ?? dailyPlayer(save.date)
  const guesses = (practice?.guesses ?? save.guesses).map((k) => BY_KEY.get(k)).filter((p): p is ProPlayer => !!p)
  const won = guesses.some((g) => g.key === answer.key)

  function guess(p: ProPlayer) {
    if (won || guesses.some((g) => g.key === p.key)) return
    if (practice) {
      setPractice({ ...practice, guesses: [...practice.guesses, p.key] })
      return
    }
    setSave((s) => {
      const next = { ...s, guesses: [...s.guesses, p.key] }
      if (p.key !== answer.key) return next
      const streak = s.lastWin === yesterday() ? s.streak + 1 : 1
      return { ...next, wins: s.wins + 1, streak, best: Math.max(s.best, streak), lastWin: s.date }
    })
  }

  return (
    <div className="classic">
      <div className="mayhem-head">
        <div className="eyebrow">{practice ? 'Modo treino' : 'Jogador do dia'}</div>
        <h1>Adivinhe o <span>Pro</span></h1>
        <p>
          Chute um pro-player do Masters ou do Champions. Cada palpite mostra o que bate com o jogador secreto.
        </p>
        <div className="stats">
          <div><b>{save.wins}</b><span>Acertos</span></div>
          <div><b>{save.streak}</b><span>Sequência</span></div>
          <div><b>{save.best}</b><span>Recorde</span></div>
        </div>
        <div className="tabs classic-tabs">
          <button className={!practice ? 'on' : ''} onClick={() => setPractice(null)}>Do dia</button>
          <button
            className={practice ? 'on' : ''}
            onClick={() => !practice && setPractice({ answer: randomPlayer(), guesses: [] })}
          >
            Treino
          </button>
        </div>
      </div>

      {won ? (
        <Victory
          answer={answer}
          tries={guesses.length}
          guesses={guesses}
          day={practice ? null : dayNumber(save.date)}
          gaveUp={!!practice?.gaveUp}
          practice={!!practice}
          countdown={countdown}
          onNext={() => setPractice({ answer: randomPlayer(answer), guesses: [] })}
        />
      ) : (
        <>
          <Hints key={answer.key} answer={answer} misses={guesses.length} />
          <GuessInput
            exclude={new Set(guesses.map((g) => g.key))}
            onGuess={guess}
            onGiveUp={practice ? () => setPractice({ ...practice, guesses: [...practice.guesses, answer.key], gaveUp: true }) : undefined}
          />
        </>
      )}

      {guesses.length > 0 && <GuessTable guesses={guesses} answer={answer} />}
      {guesses.length === 0 && <Legend />}
    </div>
  )
}

/** Erros necessários pra destravar cada dica */
const HINTS = [
  { at: 5, label: 'Primeiro time' },
  { at: 10, label: 'Nick' },
  { at: 15, label: 'Foto' },
] as const

function Hints({ answer, misses }: { answer: ProPlayer; misses: number }) {
  const [open, setOpen] = useState<number | null>(null)
  const first = answer.seasons[0]
  const hintBody = (i: number) => {
    if (i === 0) {
      return (
        <>
          Estreou num evento internacional pela <TeamBadge team={first.team} small /><b>{first.team.team}</b> em <b>{first.team.year}</b>.
        </>
      )
    }
    if (i === 1) {
      return (
        <>
          O nick tem <b>{answer.name.length}</b> caracteres:{' '}
          <span className="nick-hint">{[...answer.name].map((c, j) => (j === 0 ? c.toUpperCase() : '_')).join(' ')}</span>
        </>
      )
    }
    return answer.photo ? (
      <img className="photo-hint" src={asset(answer.photo)} alt="Foto borrada do jogador" />
    ) : (
      <>Sem foto na base. Último evento internacional: <b>{answer.seasons[answer.seasons.length - 1].team.events?.at(-1)}</b>.</>
    )
  }

  return (
    <div className="hints">
      <div className="hint-buttons">
        {HINTS.map((h, i) => {
          const left = h.at - misses
          return (
            <button
              key={h.label}
              className={`hint-btn ${left <= 0 ? 'ready' : ''} ${open === i ? 'on' : ''}`}
              disabled={left > 0}
              onClick={() => setOpen(open === i ? null : i)}
            >
              <span className="hint-label">{h.label}</span>
              <span className="hint-when">{left > 0 ? `em ${left} ${left === 1 ? 'erro' : 'erros'}` : open === i ? 'Esconder' : 'Ver dica'}</span>
            </button>
          )
        })}
      </div>
      {open !== null && <div className="hint-body">{hintBody(open)}</div>}
    </div>
  )
}

function GuessInput({ exclude, onGuess, onGiveUp }: { exclude: Set<string>; onGuess: (p: ProPlayer) => void; onGiveUp?: () => void }) {
  const [text, setText] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)

  const options = useMemo(() => {
    const q = normalize(text.trim())
    if (!q) return []
    const starts: ProPlayer[] = []
    const has: ProPlayer[] = []
    for (const p of PRO_PLAYERS) {
      if (exclude.has(p.key)) continue
      const n = normalize(p.name)
      if (n.startsWith(q)) starts.push(p)
      else if (n.includes(q)) has.push(p)
    }
    return [...starts, ...has].slice(0, 8)
  }, [text, exclude])

  function pick(p: ProPlayer) {
    onGuess(p)
    setText('')
    setActive(0)
    input.current?.focus()
  }

  return (
    <div className="guess-box">
      <div className="guess-field">
        <input
          ref={input}
          autoFocus
          value={text}
          placeholder="Digite o nome de um pro-player…"
          aria-label="Nome do jogador"
          onChange={(e) => { setText(e.target.value); setActive(0) }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, options.length - 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)) }
            if (e.key === 'Enter' && options[active]) pick(options[active])
            if (e.key === 'Escape') setText('')
          }}
        />
        <button className="btn primary" disabled={!options.length} onClick={() => options[active] && pick(options[active])}>
          Chutar
        </button>
      </div>
      {options.length > 0 && (
        <ul className="suggestions" role="listbox">
          {options.map((p, i) => (
            <li key={p.key}>
              <button
                className={i === active ? 'active' : ''}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(p)}
              >
                <Avatar player={{ ...p.seasons[p.seasons.length - 1].player, photo: p.photo }} color={p.latest.color} size="sm" />
                <span className="sugg-name">{p.name}</span>
                <span className="sugg-team">{p.current?.team ?? 'Sem time'}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {text.trim() && !options.length && <p className="hint center">Nenhum jogador com esse nome (ou você já chutou).</p>}
      {onGiveUp && <button className="give-up" onClick={onGiveUp}>Desistir e ver a resposta</button>}
    </div>
  )
}

const COLUMNS = ['Jogador', 'País', 'Região', 'Função', 'Time', 'Agente', 'Estreia', 'Títulos'] as const

function Cell({ clue, children, delay }: { clue: Clue; children: ReactNode; delay: number }) {
  return (
    <div className={`cell ${clue.verdict}`} style={{ animationDelay: `${delay * 0.18}s` }}>
      <span className="cell-in">{children}</span>
      {clue.arrow && <span className={`arrow ${clue.arrow}`} aria-label={clue.arrow === 'up' ? 'maior' : 'menor'}>{clue.arrow === 'up' ? '▲' : '▼'}</span>}
    </div>
  )
}

function GuessTable({ guesses, answer }: { guesses: ProPlayer[]; answer: ProPlayer }) {
  return (
    <div className="guess-scroll">
      <div className="guess-table">
        <div className="guess-row head">{COLUMNS.map((c) => <div key={c}>{c}</div>)}</div>
        {[...guesses].reverse().map((g) => {
          const c = compare(g, answer)
          return (
            <div className="guess-row" key={g.key}>
              <div className={`cell who ${g.key === answer.key ? 'hit' : ''}`}>
                <Avatar player={{ ...g.seasons[g.seasons.length - 1].player, photo: g.photo }} color={g.latest.color} />
                <span className="who-name">{g.name}</span>
              </div>
              <Cell clue={c.country} delay={1}>{countryName(g.country)}</Cell>
              <Cell clue={c.region} delay={2}>{g.region}</Cell>
              <Cell clue={c.role} delay={3}><RoleIcon role={g.mainRole} size={20} />{ROLE_LABEL[g.mainRole]}</Cell>
              <Cell clue={c.team} delay={4}><CurrentTeamLabel current={g.current} /></Cell>
              <Cell clue={c.agent} delay={5}>
                {g.agents[0] ? agentName(g.agents[0]) : '?'}
                {g.agentUse[0] && <small className="team-status">{g.agentUse[0][1]}% dos mapas</small>}
              </Cell>
              <Cell clue={c.debut} delay={6}>{g.debut}</Cell>
              <Cell clue={c.titles} delay={7}>{g.titles}</Cell>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Legend() {
  return (
    <div className="panel legend">
      <div className="legend-items">
        <span><i className="sw hit" /> Igual</span>
        <span><i className="sw close" /> Parcial</span>
        <span><i className="sw miss" /> Diferente</span>
        <span>▲▼ O certo é maior / menor</span>
      </div>
      <ul className="hint">
        <li><b>Time</b>: o time de hoje (ou “Sem time”). Parcial = o jogador secreto já passou por esse time (vale qualquer time do perfil dele no vlr.gg). <b>Região</b>: a do time de hoje. Parcial = ele já jogou nessa região.</li>
        <li><b>Função</b>: a que ele mais jogou em Masters e Champions. Parcial = o jogador secreto também já jogou nessa função.</li>
        <li><b>Agente</b>: o mais jogado na carreira toda (todos os jogos no vlr.gg). Parcial = está entre os 3 mais jogados da carreira do jogador secreto.</li>
        <li><b>Estreia</b>: primeiro ano dele num Masters ou Champions. <b>Títulos</b>: Masters e Champions que ganhou.</li>
      </ul>
      <p className="hint center">Times atuais lidos do vlr.gg em {new Date(CURRENT_UPDATED + 'T12:00').toLocaleDateString('pt-BR')}.</p>
    </div>
  )
}

/** Time de hoje: logo, nome e se ele está inativo ou é técnico. */
function CurrentTeamLabel({ current, inline }: { current: CurrentTeam | null; inline?: boolean }) {
  if (!current) return <span className="no-team">Sem time</span>
  return (
    <span className={`current-team ${inline ? 'inline' : ''}`}>
      {current.logo && <img src={asset(current.logo)} alt="" loading="lazy" />}
      <span>{current.team}</span>
      {current.status && <small className="team-status">{current.status}</small>}
    </span>
  )
}

function Victory({ answer, tries, guesses, day, gaveUp, practice, countdown, onNext }: {
  answer: ProPlayer; tries: number; guesses: ProPlayer[]; day: number | null; gaveUp: boolean; practice: boolean; countdown: string; onNext: () => void
}) {
  return (
    <div className="panel victory">
      <div className="eyebrow">{gaveUp ? 'Era ele' : tries === 1 ? 'De primeira!' : `Acertou em ${tries} tentativas`}</div>
      <div className="victory-player">
        <Avatar player={{ ...answer.seasons[answer.seasons.length - 1].player, photo: answer.photo }} color={answer.latest.color} />
        <div>
          <div className="victory-name">{answer.name}</div>
          <div className="team-meta">{countryName(answer.country)} · {ROLE_LABEL[answer.mainRole]}</div>
          <div className="victory-now">Hoje: <CurrentTeamLabel current={answer.current} inline /></div>
          {answer.agentUse.length > 0 && (
            <div className="victory-now">Na carreira: {answer.agentUse.slice(0, 3).map(([ag, pct]) => `${agentName(ag)} ${pct}%`).join(' · ')}</div>
          )}
        </div>
      </div>
      <div className="career">
        {answer.seasons.map(({ team, player }) => (
          <div className="career-row" key={team.id}>
            <span className="year">{team.year}</span>
            <TeamBadge team={team} small />
            <span>{team.team}</span>
            <span className="career-agents">{player.stats?.agents.map(agentName).join(' · ')}</span>
            {team.titles?.map((t) => <span key={t} className="title-badge">🏆 {t}</span>)}
          </div>
        ))}
      </div>
      <div className="tournament-actions">
        {!gaveUp && <ShareResult guesses={guesses} answer={answer} day={day} />}
        {practice ? (
          <button className="btn primary" onClick={onNext}>Outro jogador</button>
        ) : (
          <p className="next-in">Próximo jogador em <b>{countdown}</b></p>
        )}
      </div>
    </div>
  )
}

/** Texto estilo Wordle: um quadrado por coluna de cada palpite, sem revelar o jogador. */
function ShareResult({ guesses, answer, day }: { guesses: ProPlayer[]; answer: ProPlayer; day: number | null }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  async function share() {
    const MAX_ROWS = 8
    const rows = guesses.map((g) => {
      const c = compare(g, answer)
      return [c.country, c.region, c.role, c.team, c.agent, c.debut, c.titles].map((x) => SQUARE[x.verdict]).join('')
    })
    const shown = rows.length > MAX_ROWS ? [...rows.slice(0, MAX_ROWS - 1), `… +${rows.length - MAX_ROWS} …`, rows[rows.length - 1]] : rows
    const n = guesses.length
    const text = [
      `Valodle ${day ? `#${day} ` : ''}· Adivinhe o Pro${day ? '' : ' (treino)'}`,
      n === 1 ? 'Acertei de primeira! 🎯' : `Acertei em ${n} tentativas 🎯`,
      ...shown,
    ].join('\n')
    const r = await shareText(text)
    if (r === 'shared') return
    setState(r)
    setTimeout(() => setState('idle'), 1800)
  }
  return (
    <button className="btn primary" onClick={share}>
      {state === 'copied' ? 'Copiado!' : state === 'failed' ? 'Não deu pra copiar' : 'Compartilhar'}
    </button>
  )
}
