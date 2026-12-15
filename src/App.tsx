import { useState } from 'react'
import Mayhem from './modes/mayhem/Mayhem'
import Classic from './modes/classic/Classic'
import AgentGuess from './modes/agent/AgentGuess'
import RoleIcon from './components/RoleIcon'
import type { Role } from './game/types'
import { trackMode } from './game/analytics'

type Mode = 'mayhem' | 'classic' | 'agent' | 'ability' | 'quote' | 'emoji'

const SOON: { id: Mode; name: string; desc: string; icon: Role }[] = [
  { id: 'ability', name: 'Habilidade', desc: 'Uma habilidade, um agente', icon: 'duelist' },
  { id: 'quote', name: 'Falas', desc: 'Adivinhe pela fala', icon: 'controller' },
  { id: 'emoji', name: 'Emoji', desc: 'Adivinhe pelos emojis', icon: 'flex' },
]

export default function App() {
  const [mode, setModeState] = useState<Mode | null>(null)
  function setMode(next: Mode | null) {
    if (next === 'mayhem') trackMode('/mayhem', 'Champions Mayhem')
    if (next === 'classic') trackMode('/pro', 'Adivinhe o Pro')
    if (next === 'agent') trackMode('/agente', 'Adivinhe o Agente')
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
            <div className="soon-grid">
              {SOON.map((m) => (
                <div key={m.id} className="mode-card">
                  <RoleIcon role={m.icon} size={22} />
                  <div>
                    <div className="mode-name">{m.name}</div>
                    <div className="mode-desc">{m.desc}</div>
                  </div>
                  <span className="soon">Em breve</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {mode === 'mayhem' && <Mayhem />}
        {mode === 'classic' && <Classic />}
        {mode === 'agent' && <AgentGuess />}
      </main>

      <footer>
        Valodle não é endossado pela Riot Games e não reflete as opiniões ou posições da Riot Games
        ou de qualquer pessoa oficialmente envolvida na produção ou gestão de propriedades da Riot Games.
        Riot Games e todas as propriedades associadas são marcas comerciais ou registradas da Riot Games, Inc.
      </footer>
    </div>
  )
}
