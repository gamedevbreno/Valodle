import emojis from '../../data/emojis.json'
import AgentPuzzle, { faceHint, roleHint, toPuzzles } from './AgentPuzzle'
import { dailyCatalog } from '../../game/dailyCatalog'

const EMOJIS = toPuzzles(Object.entries(emojis).map(([agent, puzzle]) => ({ agent, puzzle })))
/** quantos emojis aparecem antes do primeiro erro */
const FIRST = 2

const calendar = dailyCatalog('emoji', EMOJIS, (p) => p.key)

export default function EmojiGuess() {
  return (
    <AgentPuzzle
      id="emoji"
      mode="Emoji"
      eyebrow="Emojis do dia"
      title={<>Adivinhe pelos <span>Emojis</span></>}
      desc="Descubra o agente pelos emojis. Cada erro revela mais um."
      calendar={calendar}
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
