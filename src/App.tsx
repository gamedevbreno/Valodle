import { lazy, Suspense, useState } from 'react'
import { Header, Home, type Mode } from './components/Lobby'
import { trackMode } from './game/analytics'

const Mayhem = lazy(() => import('./modes/mayhem/Mayhem'))
const Classic = lazy(() => import('./modes/classic/Classic'))
const AgentGuess = lazy(() => import('./modes/agent/AgentGuess'))
const AbilityGuess = lazy(() => import('./modes/puzzle/AbilityGuess'))
const QuoteGuess = lazy(() => import('./modes/puzzle/QuoteGuess'))
const EmojiGuess = lazy(() => import('./modes/puzzle/EmojiGuess'))

/** Caminho e nome de cada modo no contador de visitas */
const TRACK: Record<Mode, [path: string, title: string]> = {
  mayhem: ['/mayhem', 'Champions Draft'],
  classic: ['/pro', 'Adivinhe o Pro'],
  agent: ['/agente', 'Adivinhe o Agente'],
  ability: ['/habilidade', 'Habilidade'],
  quote: ['/falas', 'Falas'],
  emoji: ['/emoji', 'Emoji'],
}

export default function App() {
  const [mode, setModeState] = useState<Mode | null>(null)
  function setMode(next: Mode | null) {
    if (next) trackMode(...TRACK[next])
    setModeState(next)
    window.scrollTo(0, 0)
  }

  return (
    <div className="app">
      <Header mode={mode} onHome={() => setMode(null)} />
      <main className={mode ?? 'lobby'}>
        {mode === null && <Home onPlay={setMode} />}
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
