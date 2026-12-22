import quotes from '../../data/quotes.json'
import AgentPuzzle, { faceHint, roleHint, toPuzzles } from './AgentPuzzle'
import { dailyCatalog } from '../../game/dailyCatalog'

const QUOTES = toPuzzles(quotes.map(({ agent, ...puzzle }) => ({ agent, puzzle })))

const calendar = dailyCatalog('quote', QUOTES, (p) => p.puzzle.id)

export default function QuoteGuess() {
  return (
    <AgentPuzzle
      id="quote"
      mode="Falas"
      eyebrow="Fala do dia"
      title={<>De quem é a <span>Fala</span>?</>}
      desc="Uma fala do jogo, na dublagem em inglês. Descubra qual agente diz isso."
      calendar={calendar}
      puzzles={QUOTES}
      clue={(p) => (
        <blockquote className="puzzle-quote">
          <p lang="en">“{p.text}”</p>
          <footer>Tradução nossa: {p.pt}</footer>
        </blockquote>
      )}
      hints={(a) => [
        roleHint(2, a),
        { at: 4, label: 'Ultimate', body: <>A ultimate se chama <b>{a.ult}</b>.</> },
        faceHint(6, a),
      ]}
    />
  )
}

