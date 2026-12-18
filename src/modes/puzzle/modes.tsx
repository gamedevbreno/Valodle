import { AGENTS } from '../../game/agents'
import { asset } from '../../components/Media'
import quotes from '../../data/quotes.json'
import emojis from '../../data/emojis.json'
import AgentPuzzle, { faceHint, roleHint, toPuzzles } from './AgentPuzzle'

const ABILITIES = toPuzzles(
  AGENTS.flatMap((a) => a.abilities.map((b, i) => ({
    agent: a.key,
    // o ícone aparece girado pra não ser reconhecido de cara; o giro é sempre o mesmo pra todo mundo
    puzzle: { ...b, turn: 90 * (1 + ((a.name.length + i) % 3)) },
  }))),
)

export function AbilityGuess() {
  return (
    <AgentPuzzle
      id="ability"
      mode="Habilidade"
      eyebrow="Habilidade do dia"
      title={<>De quem é a <span>Habilidade</span>?</>}
      desc="O ícone está girado. Descubra qual agente usa essa habilidade."
      puzzles={ABILITIES}
      clue={(p, _, done) => (
        <img
          key={p.icon}
          className="puzzle-icon"
          src={asset(p.icon)}
          style={{ transform: done ? 'none' : `rotate(${p.turn}deg)` }}
          alt="Ícone da habilidade"
        />
      )}
      hints={(a) => [
        roleHint(2, a),
        { at: 4, label: 'Nome', body: <>A habilidade se chama <b>{a.puzzle.name}</b>.</> },
        faceHint(6, a),
      ]}
      note={(p) => <>Habilidade: <b>{p.name}</b></>}
    />
  )
}

const QUOTES = toPuzzles(quotes.map(({ agent, ...puzzle }) => ({ agent, puzzle })))

export function QuoteGuess() {
  return (
    <AgentPuzzle
      id="quote"
      mode="Falas"
      eyebrow="Fala do dia"
      title={<>De quem é a <span>Fala</span>?</>}
      desc="Uma fala do jogo, na dublagem em inglês. Descubra qual agente diz isso."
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

const EMOJIS = toPuzzles(Object.entries(emojis).map(([agent, puzzle]) => ({ agent, puzzle })))
/** quantos emojis aparecem antes do primeiro erro */
const FIRST = 2

export function EmojiGuess() {
  return (
    <AgentPuzzle
      id="emoji"
      mode="Emoji"
      eyebrow="Emojis do dia"
      title={<>Adivinhe pelos <span>Emojis</span></>}
      desc="Descubra o agente pelos emojis. Cada erro revela mais um."
      puzzles={EMOJIS}
      clue={(p, misses, done) => (
        <div className="puzzle-emojis">
          {p.map((e, i) => {
            const open = done || i < FIRST + misses
            return <span key={i} className={open ? 'open' : ''} aria-label={open ? undefined : 'Emoji escondido'}>{open ? e : '?'}</span>
          })}
        </div>
      )}
      hints={(a) => [roleHint(4, a), faceHint(6, a)]}
    />
  )
}
