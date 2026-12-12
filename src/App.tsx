import { useState } from 'react'
import Mayhem from './modes/mayhem/Mayhem'

type Mode = 'mayhem' | 'classic' | 'ability' | 'quote' | 'emoji'

const MODES: { id: Mode; name: string; desc: string; ready: boolean }[] = [
  { id: 'mayhem', name: 'Champions Mayhem', desc: 'Monte seu time de pro-players e ganhe o Champions', ready: true },
  { id: 'classic', name: 'Clássico', desc: 'Pistas a cada tentativa', ready: false },
  { id: 'ability', name: 'Habilidade', desc: 'Uma habilidade, um agente', ready: false },
  { id: 'quote', name: 'Falas', desc: 'Adivinhe pela fala', ready: false },
  { id: 'emoji', name: 'Emoji', desc: 'Adivinhe pelos emojis', ready: false },
]

export default function App() {
  const [mode, setMode] = useState<Mode | null>(null)

  return (
    <div className="app">
      <header className="top">
        <button className="logo" onClick={() => setMode(null)}>
          VALO<span>DLE</span>
        </button>
      </header>

      <main>
        {mode === null && (
          <div className="home">
            {MODES.map((m) => (
              <button
                key={m.id}
                className={`mode-card ${m.id === 'mayhem' ? 'featured' : ''}`}
                disabled={!m.ready}
                onClick={() => setMode(m.id)}
              >
                <div className="mode-name">{m.name}</div>
                <div className="mode-desc">{m.ready ? m.desc : 'Em breve'}</div>
              </button>
            ))}
          </div>
        )}
        {mode === 'mayhem' && <Mayhem />}
      </main>

      <footer>
        Valodle não é endossado pela Riot Games e não reflete as opiniões ou posições da Riot Games
        ou de qualquer pessoa oficialmente envolvida na produção ou gestão de propriedades da Riot Games.
        Riot Games e todas as propriedades associadas são marcas comerciais ou registradas da Riot Games, Inc.
      </footer>
    </div>
  )
}
