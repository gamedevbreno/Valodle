import { lazy, Suspense, useState } from 'react'
import RoleIcon from './components/RoleIcon'
import type { Role } from './game/types'
import { trackMode } from './game/analytics'

const Mayhem = lazy(() => import('./modes/mayhem/Mayhem'))
const Classic = lazy(() => import('./modes/classic/Classic'))
const AgentGuess = lazy(() => import('./modes/agent/AgentGuess'))
const AbilityGuess = lazy(() => import('./modes/puzzle/AbilityGuess'))
const QuoteGuess = lazy(() => import('./modes/puzzle/QuoteGuess'))
const EmojiGuess = lazy(() => import('./modes/puzzle/EmojiGuess'))

type Mode = 'mayhem' | 'classic' | 'agent' | 'ability' | 'quote' | 'emoji'

/** Caminho e nome de cada modo no contador de visitas */
const TRACK: Record<Mode, [path: string, title: string]> = {
  mayhem: ['/mayhem', 'Champions Mayhem'],
  classic: ['/pro', 'Adivinhe o Pro'],
  agent: ['/agente', 'Adivinhe o Agente'],
  ability: ['/habilidade', 'Habilidade'],
  quote: ['/falas', 'Falas'],
  emoji: ['/emoji', 'Emoji'],
}

const SMALL: { id: Mode; name: string; desc: string; icon: Role }[] = [
  { id: 'ability', name: 'Habilidade', desc: 'De quem é esse ícone?', icon: 'sentinel' },
  { id: 'quote', name: 'Falas', desc: 'Quem disse isso?', icon: 'controller' },
  { id: 'emoji', name: 'Emoji', desc: 'Um agente em emojis', icon: 'flex' },
]

export default function App() {
  const [mode, setModeState] = useState<Mode | null>(null)
  function setMode(next: Mode | null) {
    if (next) trackMode(...TRACK[next])
    setModeState(next)
  }

  return (
    <div className="app">
      <header className="top">
        <button className="logo" onClick={() => setMode(null)}>
          VALO<span>DLE</span>
        </button>
        {mode && (
          <button className="home-link" onClick={() => setMode(null)}>← Modos</button>
        )}
      </header>

      <main>
        {mode === null && (
          <div className="home">
            <button className="hero-card" onClick={() => setMode('mayhem')}>
              <span className="hero-badge">Novo</span>
              <span className="hero-title">Champions <b>Mayhem</b></span>
              <span className="hero-desc">
                Monte o time dos sonhos com pro-players de 2021 a 2026 e tente levantar a taça do Champions.
              </span>
              <span className="hero-cta">Jogar agora →</span>
              <span className="hero-art" aria-hidden>
                {(['duelist', 'initiator', 'controller', 'sentinel', 'flex'] as Role[]).map((r) => (
                  <RoleIcon key={r} role={r} size={34} />
                ))}
              </span>
            </button>
            <button className="mode-card playable" onClick={() => setMode('classic')}>
              <RoleIcon role="initiator" size={26} />
              <div>
                <div className="mode-name">Adivinhe o Pro</div>
                <div className="mode-desc">Um pro-player por dia. Cada palpite dá pistas: país, time, função, agente…</div>
              </div>
              <span className="play">Jogar →</span>
            </button>
            <button className="mode-card playable" onClick={() => setMode('agent')}>
              <RoleIcon role="duelist" size={26} />
              <div>
                <div className="mode-name">Adivinhe o Agente</div>
                <div className="mode-desc">Um agente por dia. Pistas de função, país, kit, lançamento…</div>
              </div>
              <span className="play">Jogar →</span>
            </button>
            <div className="small-grid">
              {SMALL.map((m) => (
                <button key={m.id} className="mode-card playable" onClick={() => setMode(m.id)}>
                  <RoleIcon role={m.icon} size={22} />
                  <div>
                    <div className="mode-name">{m.name}</div>
                    <div className="mode-desc">{m.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
        <Suspense fallback={<p className="hint center" role="status">Carregando modo...</p>}>
          {mode === 'mayhem' && <Mayhem />}
          {mode === 'classic' && <Classic />}
          {mode === 'agent' && <AgentGuess />}
          {mode === 'ability' && <AbilityGuess />}
          {mode === 'quote' && <QuoteGuess />}
          {mode === 'emoji' && <EmojiGuess />}
        </Suspense>
      </main>

      <footer>
        Valodle não é endossado pela Riot Games e não reflete as opiniões ou posições da Riot Games
        ou de qualquer pessoa oficialmente envolvida na produção ou gestão de propriedades da Riot Games.
        Riot Games e todas as propriedades associadas são marcas comerciais ou registradas da Riot Games, Inc.
      </footer>
    </div>
  )
}
