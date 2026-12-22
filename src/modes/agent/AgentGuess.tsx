import { ROLE_LABEL } from '../../game/types'
import {
  AGENTS, AGENT_LAUNCH, GENDER_LABEL, KIT_LABEL, agentCountry, compareAgents, dailyAgent, randomAgent, releaseLabel,
} from '../../game/agents'
import type { Agent } from '../../game/agents'
import { dayNumber, useDaily } from '../../game/daily'
import RoleIcon from '../../components/RoleIcon'
import { asset } from '../../components/Media'
import { Cell, GuessHead, GuessInput, Hints, LegendColors, ResultActions } from '../../components/Guess'

const BY_KEY = new Map(AGENTS.map((a) => [a.key, a]))
const COLUMNS = ['Agente', 'Função', 'Gênero', 'País', 'Kit', 'Lançamento', 'Pros']

const kitText = (a: Agent) => a.kit.map((k) => KIT_LABEL[k]).join(' · ')

/** Pistas na ordem das colunas da tabela. */
const clueRow = (g: Agent, answer: Agent) => {
  const c = compareAgents(g, answer)
  return [c.role, c.gender, c.country, c.kit, c.release, c.pros]
}

const Face = ({ agent, size = '' }: { agent: Agent; size?: 'sm' | 'big' | '' }) => (
  <img className={`agent-face ${size}`} src={asset(agent.icon)} alt="" />
)

export default function AgentGuess() {
  const game = useDaily({ saveKey: 'valodle.agent', items: BY_KEY, daily: dailyAgent, random: randomAgent })
  const { answer, guesses, won, practice } = game

  return (
    <div className="classic">
      <GuessHead
        eyebrow="Agente do dia"
        title={<>Adivinhe o <span>Agente</span></>}
        desc="Chute um agente do Valorant. Cada palpite mostra o que bate com o agente secreto."
        save={game.save}
        practice={practice}
        onDaily={game.playDaily}
        onPractice={game.playPractice}
      />

      {won ? (
        <div className="panel victory">
          <div className="eyebrow">
            {game.gaveUp ? 'A resposta era' : guesses.length === 1 ? 'De primeira!' : `Acertou em ${guesses.length} tentativas`}
          </div>
          <div className="victory-player">
            <Face agent={answer} size="big" />
            <div>
              <div className="victory-name">{answer.name}</div>
              <div className="team-meta">{agentCountry(answer.country)} · {ROLE_LABEL[answer.role]} · {releaseLabel(answer.release)}</div>
              <div className="victory-now">Kit: {kitText(answer)}</div>
              <div className="victory-now">Top 3 da carreira de {answer.pros} {answer.pros === 1 ? 'pro' : 'pros'}</div>
            </div>
          </div>
          <ResultActions
            mode="Adivinhe o Agente"
            day={dayNumber(game.save.date, AGENT_LAUNCH)}
            rows={guesses.map((g) => clueRow(g, answer))}
            practice={practice}
            gaveUp={game.gaveUp}
            noun="agente"
            onNext={game.nextPractice}
          />
        </div>
      ) : (
        <>
          <Hints
            key={`${practice ? 'practice' : game.save.date}-${answer.key}`}
            misses={guesses.length}
            hints={[
              { at: 3, label: 'Habilidade', body: <img className="skill-hint" src={asset(answer.abilities[0].icon)} alt="Ícone de uma habilidade do agente" /> },
              { at: 5, label: 'Ultimate', body: <>A ultimate se chama <b>{answer.ult}</b>.</> },
              { at: 7, label: 'Rosto', body: <img className="photo-hint" src={asset(answer.icon)} alt="Rosto borrado do agente" /> },
            ]}
          />
          <GuessInput
            key={practice ? 'practice' : game.save.date}
            items={AGENTS}
            exclude={new Set(guesses.map((g) => g.key))}
            noun="agente"
            renderIcon={(a) => <Face agent={a} size="sm" />}
            renderNote={(a) => ROLE_LABEL[a.role]}
            onGuess={game.guess}
            onGiveUp={game.giveUp}
          />
        </>
      )}

      {guesses.length > 0 ? (
        <div className="guess-scroll">
          <div className="guess-table agents">
            <div className="guess-row head">{COLUMNS.map((c) => <div key={c}>{c}</div>)}</div>
            {[...guesses].reverse().map((g) => {
              const [role, gender, country, kit, release, pros] = clueRow(g, answer)
              return (
                <div className="guess-row" key={g.key}>
                  <div className={`cell who ${g.key === answer.key ? 'hit' : ''}`}>
                    <Face agent={g} />
                    <span className="who-name">{g.name}</span>
                  </div>
                  <Cell clue={role} delay={1}><RoleIcon role={g.role} size={20} />{ROLE_LABEL[g.role]}</Cell>
                  <Cell clue={gender} delay={2}>{GENDER_LABEL[g.gender]}</Cell>
                  <Cell clue={country} delay={3}>{agentCountry(g.country)}</Cell>
                  <Cell clue={kit} delay={4}>{kitText(g)}</Cell>
                  <Cell clue={release} delay={5}>{releaseLabel(g.release)}</Cell>
                  <Cell clue={pros} delay={6}>{g.pros}</Cell>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="panel legend">
          <LegendColors />
          <ul className="hint">
            <li><b>País</b>: de onde o agente é. Parcial = mesmo continente.</li>
            <li><b>Kit</b>: o que as habilidades fazem. Fumaça inclui paredes que bloqueiam a visão, e Cega inclui visão turva. Parcial = pelo menos uma em comum.</li>
            <li><b>Lançamento</b>: mês em que o agente saiu. Parcial = mesmo ano.</li>
            <li><b>Pros</b>: quantos pro-players da nossa base têm o agente entre os 3 mais jogados da carreira.</li>
          </ul>
        </div>
      )}
    </div>
  )
}
