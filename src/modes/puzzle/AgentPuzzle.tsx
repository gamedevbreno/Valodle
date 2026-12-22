import type { ReactNode } from 'react'
import { ROLE_LABEL } from '../../game/types'
import { AGENTS } from '../../game/agents'
import type { Agent } from '../../game/agents'
import { dailyPick, dayNumber, randomPick, useDaily } from '../../game/daily'
import { asset } from '../../components/Media'
import { GuessHead, GuessInput, Hints, ResultActions } from '../../components/Guess'

/* Base dos modos Habilidade, Falas e Emoji: um enigma, e a resposta é sempre um agente. */

const BY_KEY = new Map(AGENTS.map((a) => [a.key, a]))

/** Dia 1 dos três modos */
const LAUNCH = '2026-12-18'

/** O agente da resposta junto com o enigma que leva até ele. */
export type Puzzle<P> = Agent & { puzzle: P }

/** Junta cada enigma ao seu agente. */
export const toPuzzles = <P,>(list: { agent: string; puzzle: P }[]): Puzzle<P>[] =>
  list.map(({ agent, puzzle }) => {
    const a = BY_KEY.get(agent)
    if (!a) throw new Error(`Agente desconhecido: ${agent}`)
    return { ...a, puzzle }
  })

interface Props<P> {
  /** usado no salvamento e no sorteio do dia */
  id: string
  /** nome no compartilhar */
  mode: string
  eyebrow: string
  title: ReactNode
  desc: string
  calendar: (date: string) => Puzzle<P>[]
  puzzles: Puzzle<P>[]
  clue: (puzzle: P, misses: number, done: boolean) => ReactNode
  hints: (answer: Puzzle<P>) => { at: number; label: string; body: ReactNode }[]
  /** linha extra no resultado */
  note?: (puzzle: P) => ReactNode
}

export default function AgentPuzzle<P>({ id, mode, eyebrow, title, desc, calendar, puzzles, clue, hints, note }: Props<P>) {
  const game = useDaily<Agent, Puzzle<P>>({
    saveKey: `valodle.${id}`,
    items: BY_KEY,
    daily: (date) => dailyPick(calendar(date), id, dayNumber(date, LAUNCH)),
    random: (not) => randomPick(puzzles, not),
  })
  const { answer, guesses, won, practice } = game

  return (
    <div className="classic">
      <GuessHead
        eyebrow={eyebrow}
        title={title}
        desc={desc}
        save={game.save}
        practice={practice}
        onDaily={game.playDaily}
        onPractice={game.playPractice}
      />

      <div className="panel puzzle">{clue(answer.puzzle, guesses.length, won)}</div>

      {won ? (
        <div className="panel victory">
          <div className="eyebrow">
            {game.gaveUp ? 'A resposta era' : guesses.length === 1 ? 'De primeira!' : `Acertou em ${guesses.length} tentativas`}
          </div>
          <div className="victory-player">
            <img className="agent-face big" src={asset(answer.icon)} alt="" />
            <div>
              <div className="victory-name">{answer.name}</div>
              <div className="team-meta">{ROLE_LABEL[answer.role]}</div>
              {note && <div className="victory-now">{note(answer.puzzle)}</div>}
            </div>
          </div>
          <ResultActions
            mode={mode}
            day={dayNumber(game.save.date, LAUNCH)}
            rows={guesses.map((g) => [{ verdict: g.key === answer.key ? 'hit' : 'miss' }])}
            practice={practice}
            gaveUp={game.gaveUp}
            noun="desafio"
            onNext={game.nextPractice}
          />
        </div>
      ) : (
        <>
          <Hints key={`${practice ? 'practice' : game.save.date}-${puzzles.indexOf(answer)}`} misses={guesses.length} hints={hints(answer)} />
          <GuessInput
            key={practice ? 'practice' : game.save.date}
            items={AGENTS}
            exclude={new Set(guesses.map((g) => g.key))}
            noun="agente"
            renderIcon={(a) => <img className="agent-face sm" src={asset(a.icon)} alt="" />}
            renderNote={(a) => ROLE_LABEL[a.role]}
            onGuess={game.guess}
            onGiveUp={game.giveUp}
          />
        </>
      )}

      {guesses.length > 0 && (
        <ul className="tries" aria-label="Seus palpites">
          {[...guesses].reverse().map((g) => (
            <li key={g.key} className={g.key === answer.key ? 'hit' : 'miss'}>
              <img className="agent-face sm" src={asset(g.icon)} alt="" />
              {g.name}<span className="sr-only">, {g.key === answer.key ? 'Correto' : 'Incorreto'}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export const roleHint = (at: number, a: Agent) => ({ at, label: 'Função', body: <>A função é <b>{ROLE_LABEL[a.role]}</b>.</> })

export const faceHint = (at: number, a: Agent) => ({
  at, label: 'Rosto', body: <img className="photo-hint" src={asset(a.icon)} alt="Rosto borrado do agente" />,
})
