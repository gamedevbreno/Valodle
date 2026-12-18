import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { normalize } from '../game/players'
import type { Clue } from '../game/players'
import { shareText } from '../game/share'

/* Peças comuns dos modos de adivinhar. */

/** Título, placar e abas Do dia / Treino. */
export function GuessHead({ eyebrow, title, desc, save, practice, onDaily, onPractice }: {
  eyebrow: string; title: ReactNode; desc: string
  save: { wins: number; streak: number; best: number }
  practice: boolean; onDaily: () => void; onPractice: () => void
}) {
  return (
    <div className="mayhem-head">
      <div className="eyebrow">{practice ? 'Modo treino' : eyebrow}</div>
      <h1>{title}</h1>
      <p>{desc}</p>
      <div className="stats">
        <div><b>{save.wins}</b><span>Acertos</span></div>
        <div><b>{save.streak}</b><span>Sequência</span></div>
        <div><b>{save.best}</b><span>Recorde</span></div>
      </div>
      <div className="tabs classic-tabs">
        <button className={!practice ? 'on' : ''} onClick={onDaily}>Do dia</button>
        <button className={practice ? 'on' : ''} onClick={onPractice}>Treino</button>
      </div>
    </div>
  )
}

/** Dicas que destravam depois de `at` erros. */
export function Hints({ hints, misses }: { hints: { at: number; label: string; body: ReactNode }[]; misses: number }) {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <div className="hints">
      <div className="hint-buttons">
        {hints.map((h, i) => {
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
      {open !== null && <div className="hint-body">{hints[open].body}</div>}
    </div>
  )
}

/** Campo de busca com sugestões. */
export function GuessInput<T extends { key: string; name: string }>({ items, exclude, noun, renderIcon, renderNote, onGuess, onGiveUp }: {
  items: T[]
  exclude: Set<string>
  /** "pro-player", "agente"… */
  noun: string
  renderIcon: (x: T) => ReactNode
  renderNote: (x: T) => ReactNode
  onGuess: (x: T) => void
  onGiveUp?: () => void
}) {
  const [text, setText] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)

  const options = useMemo(() => {
    const q = normalize(text.trim())
    if (!q) return []
    const starts: T[] = []
    const has: T[] = []
    for (const x of items) {
      if (exclude.has(x.key)) continue
      const n = normalize(x.name)
      // sem pontuação, pra "kayo" também achar KAY/O
      if (n.startsWith(q) || n.replace(/[^a-z0-9]/g, '').startsWith(q)) starts.push(x)
      else if (n.includes(q)) has.push(x)
    }
    return [...starts, ...has].slice(0, 8)
  }, [text, exclude, items])

  function pick(x: T) {
    onGuess(x)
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
          placeholder={`Digite o nome de um ${noun}…`}
          aria-label={`Nome do ${noun}`}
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
          {options.map((x, i) => (
            <li key={x.key}>
              <button
                className={i === active ? 'active' : ''}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(x)}
              >
                {renderIcon(x)}
                <span className="sugg-name">{x.name}</span>
                <span className="sugg-team">{renderNote(x)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {text.trim() && !options.length && <p className="hint center">Nenhum {noun} com esse nome (ou você já chutou).</p>}
      {onGiveUp && <button className="give-up" onClick={onGiveUp}>Desistir e ver a resposta</button>}
    </div>
  )
}

export function Cell({ clue, children, delay }: { clue: Clue; children: ReactNode; delay: number }) {
  return (
    <div className={`cell ${clue.verdict}`} style={{ animationDelay: `${delay * 0.18}s` }}>
      <span className="cell-in">{children}</span>
      {clue.arrow && <span className={`arrow ${clue.arrow}`} aria-label={clue.arrow === 'up' ? 'maior' : 'menor'}>{clue.arrow === 'up' ? '▲' : '▼'}</span>}
    </div>
  )
}

export function LegendColors() {
  return (
    <div className="legend-items">
      <span><i className="sw hit" /> Igual</span>
      <span><i className="sw close" /> Parcial</span>
      <span><i className="sw miss" /> Diferente</span>
      <span>▲▼ O certo é maior / menor</span>
    </div>
  )
}

/** Compartilhar e, no treino, jogar outro; no diário, o tempo que falta. */
export function ResultActions({ mode, day, rows, practice, gaveUp, noun, onNext }: {
  mode: string
  day: number
  /** pistas de cada palpite, na ordem das colunas */
  rows: Clue[][]
  practice: boolean; gaveUp: boolean; noun: string; onNext: () => void
}) {
  return (
    <div className="tournament-actions">
      {!gaveUp && <ShareResult title={practice ? `Valodle · ${mode} (treino)` : `Valodle #${day} · ${mode}`} rows={rows} />}
      {practice ? (
        <button className="btn primary" onClick={onNext}>Outro {noun}</button>
      ) : (
        <p className="next-in">Próximo {noun} em <Countdown /></p>
      )}
    </div>
  )
}

const SQUARE = { hit: '🟩', close: '🟨', miss: '🟥' } as const

/** Texto estilo Wordle, sem revelar a resposta: um quadrado por coluna de cada palpite, ou tudo numa linha só se o modo tem uma pista. */
function ShareResult({ title, rows }: { title: string; rows: Clue[][] }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  async function share() {
    const MAX_ROWS = 8
    const squares = rows.map((r) => r.map((x) => SQUARE[x.verdict]).join(''))
    const lines = rows.every((r) => r.length === 1) ? [squares.join('')] : squares
    const shown = lines.length > MAX_ROWS
      ? [...lines.slice(0, MAX_ROWS - 1), `… +${lines.length - MAX_ROWS} …`, lines[lines.length - 1]]
      : lines
    const text = [title, rows.length === 1 ? 'Acertei de primeira! 🎯' : `Acertei em ${rows.length} tentativas 🎯`, ...shown].join('\n')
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

/** Tempo até a meia-noite. */
function Countdown() {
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
  return <b>{left}</b>
}
