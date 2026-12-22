import { agentName, countryName } from '../../game/labels'
import { ROLE_LABEL } from '../../game/types'
import type { CurrentTeam } from '../../game/types'
import {
  PRO_PLAYERS, DAILY_POOL, CURRENT_UPDATED, compare, dailyPlayer,
} from '../../game/players'
import type { ProPlayer } from '../../game/players'
import { dayNumber, useDaily } from '../../game/daily'
import RoleIcon from '../../components/RoleIcon'
import { Avatar, TeamBadge, asset } from '../../components/Media'
import { Cell, GuessHead, GuessInput, Hints, LegendColors, ResultActions } from '../../components/Guess'

/** Dia 1 do jogador do dia, pra numerar os desafios no compartilhar */
const LAUNCH = '2026-12-13'
const BY_KEY = new Map(PRO_PLAYERS.map((p) => [p.key, p]))

const randomPlayer = (not?: ProPlayer) => {
  const pool = DAILY_POOL.filter((p) => p !== not)
  return pool[Math.floor(Math.random() * pool.length)]
}

/** Pistas na ordem das colunas da tabela. */
const clueRow = (g: ProPlayer, answer: ProPlayer) => {
  const c = compare(g, answer)
  return [c.country, c.region, c.role, c.team, c.agent, c.debut, c.titles]
}

const ProAvatar = ({ pro, size }: { pro: ProPlayer; size?: 'sm' }) => (
  <Avatar player={{ ...pro.seasons[pro.seasons.length - 1].player, photo: pro.photo }} color={pro.latest.color} size={size} />
)

export default function Classic() {
  const game = useDaily({ saveKey: 'valodle.classic', items: BY_KEY, daily: dailyPlayer, random: randomPlayer })
  const { answer, guesses, won, practice } = game

  return (
    <div className="classic">
      <GuessHead
        eyebrow="Jogador do dia"
        title={<>Adivinhe o <span>Pro</span></>}
        desc="Chute um pro-player do Masters ou do Champions. Cada palpite mostra o que bate com o jogador secreto."
        save={game.save}
        practice={practice}
        onDaily={game.playDaily}
        onPractice={game.playPractice}
      />

      {won ? (
        <Victory
          answer={answer}
          guesses={guesses}
          day={dayNumber(game.save.date, LAUNCH)}
          gaveUp={game.gaveUp}
          practice={practice}
          onNext={game.nextPractice}
        />
      ) : (
        <>
          <Hints key={`${practice ? 'practice' : game.save.date}-${answer.key}`} hints={hintsFor(answer)} misses={guesses.length} />
          <GuessInput
            key={practice ? 'practice' : game.save.date}
            items={PRO_PLAYERS}
            exclude={new Set(guesses.map((g) => g.key))}
            noun="pro-player"
            renderIcon={(p) => <ProAvatar pro={p} size="sm" />}
            renderNote={(p) => p.current?.team ?? 'Sem time'}
            onGuess={game.guess}
            onGiveUp={game.giveUp}
          />
        </>
      )}

      {guesses.length > 0 ? <GuessTable guesses={guesses} answer={answer} /> : <Legend />}
    </div>
  )
}

/** Dicas e quantos erros destravam cada uma */
function hintsFor(answer: ProPlayer) {
  const first = answer.seasons[0]
  return [
    {
      at: 5,
      label: 'Primeiro time',
      body: (
        <>
          Estreou num evento internacional pela <TeamBadge team={first.team} small /><b>{first.team.team}</b> em <b>{first.team.year}</b>.
        </>
      ),
    },
    {
      at: 10,
      label: 'Nick',
      body: (
        <>
          O nick tem <b>{answer.name.length}</b> caracteres:{' '}
          <span className="nick-hint">{[...answer.name].map((c, j) => (j === 0 ? c.toUpperCase() : '_')).join(' ')}</span>
        </>
      ),
    },
    {
      at: 15,
      label: 'Foto',
      body: answer.photo ? (
        <img className="photo-hint" src={asset(answer.photo)} alt="Foto borrada do jogador" />
      ) : (
        <>Sem foto na base. Último evento internacional: <b>{answer.seasons[answer.seasons.length - 1].team.events?.at(-1)}</b>.</>
      ),
    },
  ]
}

const COLUMNS = ['Jogador', 'País', 'Região', 'Função', 'Time', 'Agente', 'Estreia', 'Títulos'] as const

function GuessTable({ guesses, answer }: { guesses: ProPlayer[]; answer: ProPlayer }) {
  return (
    <div className="guess-scroll">
      <div className="guess-table">
        <div className="guess-row head">{COLUMNS.map((c) => <div key={c}>{c}</div>)}</div>
        {[...guesses].reverse().map((g) => {
          const c = compare(g, answer)
          return (
            <div className="guess-row" key={g.key}>
              <div className={`cell who ${g.key === answer.key ? 'hit' : ''}`}>
                <ProAvatar pro={g} />
                <span className="who-name">{g.name}</span>
              </div>
              <Cell clue={c.country} delay={1}>{countryName(g.country)}</Cell>
              <Cell clue={c.region} delay={2}>{g.region}</Cell>
              <Cell clue={c.role} delay={3}><RoleIcon role={g.mainRole} size={20} />{ROLE_LABEL[g.mainRole]}</Cell>
              <Cell clue={c.team} delay={4}><CurrentTeamLabel current={g.current} /></Cell>
              <Cell clue={c.agent} delay={5}>
                {g.agents[0] ? agentName(g.agents[0]) : '?'}
                {g.agentUse[0] && <small className="team-status">{g.agentUse[0][1]}% dos mapas</small>}
              </Cell>
              <Cell clue={c.debut} delay={6}>{g.debut}</Cell>
              <Cell clue={c.titles} delay={7}>{g.titles}</Cell>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Legend() {
  return (
    <div className="panel legend">
      <LegendColors />
      <ul className="hint">
        <li><b>Time</b>: o time de hoje (ou “Sem time”). Parcial = o jogador secreto já passou por esse time (vale qualquer time do perfil dele no vlr.gg). <b>Região</b>: a do time de hoje. Parcial = ele já jogou nessa região.</li>
        <li><b>Função</b>: a que ele mais jogou em Masters e Champions. Parcial = o jogador secreto também já jogou nessa função.</li>
        <li><b>Agente</b>: o mais jogado na carreira toda (todos os jogos no vlr.gg). Parcial = está entre os 3 mais jogados da carreira do jogador secreto.</li>
        <li><b>Estreia</b>: primeiro ano dele num Masters ou Champions. <b>Títulos</b>: Masters e Champions que ganhou.</li>
      </ul>
      <p className="hint center">Times atuais lidos do vlr.gg em {new Date(CURRENT_UPDATED + 'T12:00').toLocaleDateString('pt-BR')}.</p>
    </div>
  )
}

/** Time de hoje: logo, nome e se ele está inativo ou é técnico. */
function CurrentTeamLabel({ current, inline }: { current: CurrentTeam | null; inline?: boolean }) {
  if (!current) return <span className="no-team">Sem time</span>
  return (
    <span className={`current-team ${inline ? 'inline' : ''}`}>
      {current.logo && <img src={asset(current.logo)} alt="" loading="lazy" />}
      <span>{current.team}</span>
      {current.status && <small className="team-status">{current.status}</small>}
    </span>
  )
}

function Victory({ answer, guesses, day, gaveUp, practice, onNext }: {
  answer: ProPlayer; guesses: ProPlayer[]; day: number; gaveUp: boolean; practice: boolean; onNext: () => void
}) {
  const tries = guesses.length
  return (
    <div className="panel victory">
      <div className="eyebrow">{gaveUp ? 'Era ele' : tries === 1 ? 'De primeira!' : `Acertou em ${tries} tentativas`}</div>
      <div className="victory-player">
        <ProAvatar pro={answer} />
        <div>
          <div className="victory-name">{answer.name}</div>
          <div className="team-meta">{countryName(answer.country)} · {ROLE_LABEL[answer.mainRole]}</div>
          <div className="victory-now">Hoje: <CurrentTeamLabel current={answer.current} inline /></div>
          {answer.agentUse.length > 0 && (
            <div className="victory-now">Na carreira: {answer.agentUse.slice(0, 3).map(([ag, pct]) => `${agentName(ag)} ${pct}%`).join(' · ')}</div>
          )}
        </div>
      </div>
      <div className="career">
        {answer.seasons.map(({ team, player }) => (
          <div className="career-row" key={team.id}>
            <span className="year">{team.year}</span>
            <TeamBadge team={team} small />
            <span>{team.team}</span>
            <span className="career-agents">{player.stats?.agents.map(agentName).join(' · ')}</span>
            {team.titles?.map((t) => <span key={t} className="title-badge">🏆 {t}</span>)}
          </div>
        ))}
      </div>
      <ResultActions
        mode="Adivinhe o Pro"
        day={day}
        rows={guesses.map((g) => clueRow(g, answer))}
        practice={practice}
        gaveUp={gaveUp}
        noun="jogador"
        onNext={onNext}
      />
    </div>
  )
}
