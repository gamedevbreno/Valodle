import { AGENTS } from '../../game/agents'
import { asset } from '../../components/Media'
import AgentPuzzle, { faceHint, roleHint, toPuzzles } from './AgentPuzzle'
import { dailyCatalog } from '../../game/dailyCatalog'

const ABILITIES = toPuzzles(
  AGENTS.flatMap((a) => a.abilities.map((b, i) => ({
    agent: a.key,
    // o ícone aparece girado pra não ser reconhecido de cara; o giro é sempre o mesmo pra todo mundo
    puzzle: { ...b, id: a.key + '-' + b.slot, turn: 90 * (1 + ((a.name.length + i) % 3)) },
  }))),
)

const calendar = dailyCatalog('ability', ABILITIES, (p) => p.puzzle.id)

export default function AbilityGuess() {
  return (
    <AgentPuzzle
      id="ability"
      mode="Habilidade"
      eyebrow="Habilidade do dia"
      title={<>De quem é a <span>Habilidade</span>?</>}
      desc="O ícone está girado. Descubra qual agente usa essa habilidade."
      calendar={calendar}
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

