import { useRef, useState } from 'react'
import { loadDaily } from '../game/daily'
import { loadStats } from '../modes/mayhem/stats'
import { Countdown } from './Guess'
import { asset } from './Media'
import Icon from './Icon'

const challenges = [
  { id: 'classic', name: 'Adivinhe o Pro', description: 'Descubra o jogador pelas pistas.' },
  { id: 'agent', name: 'Adivinhe o Agente', description: 'Use as pistas para revelar o agente.' },
  { id: 'ability', name: 'Habilidade', description: 'De quem é esse ícone?' },
  { id: 'quote', name: 'Falas', description: 'Quem disse isso?' },
  { id: 'emoji', name: 'Emoji', description: 'Um agente em emojis.' },
] as const

export type Mode = 'mayhem' | (typeof challenges)[number]['id']

export function Home({ onPlay }: { onPlay: (mode: Mode) => void }) {
  return (
    <>
      <h1 className="sr-only">Modos de jogo do Valodle</h1>
      <button className="hero-card" onClick={() => onPlay('mayhem')}>
        <img className="cover" src={asset('img/champions.webp')} alt="" fetchPriority="high" />
        <span className="hero-badge"><Icon name="trophy" size={17} /> Em destaque</span>
        <span className="hero-title">Champions <b>Draft</b></span>
        <span className="hero-desc">Monte seu time dos sonhos com pro-players de 2021 a 2026 e dispute o título do Champions.</span>
        <span className="hero-cta"><Icon name="play" size={16} /> Jogar agora</span>
      </button>

      <section aria-labelledby="daily-title">
        <div className="daily-head">
          <h2 id="daily-title">Desafios diários</h2>
          <span className="reset-time">
            <Icon name="clock" size={16} /><span>Renovam em</span> <Countdown />
          </span>
        </div>
        <div className="mode-grid">
          {challenges.map(({ id, name, description }) => (
            <button key={id} className={`mode-card ${id}`} onClick={() => onPlay(id)}>
              <img className="cover" src={asset(`img/${id}.webp`)} alt="" />
              <span className="mode-name">{name}</span>
              <span className="mode-desc">{description}</span>
              <span className="play">Jogar <Icon name="arrow" size={17} /></span>
            </button>
          ))}
        </div>
      </section>
    </>
  )
}

function Stats() {
  const draft = loadStats()
  return (
    <>
      <h3>Desafios diários</h3>
      <table>
        <thead><tr><th>Modo</th><th>Acertos</th><th>Sequência</th><th>Recorde</th></tr></thead>
        <tbody>
          {challenges.map(({ id, name }) => {
            const save = loadDaily(`valodle.${id}`)
            return (
              <tr key={id}>
                <th scope="row">{name}</th>
                <td>{save.wins}</td><td>{save.streak}</td><td>{save.best}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <h3>Champions Draft</h3>
      <div className="stats">
        <div><b>{draft.played}</b><span>Jogos</span></div>
        <div><b>{draft.finals}</b><span>Finais</span></div>
        <div><b>{draft.titles}</b><span>Títulos</span></div>
      </div>
      <p>Os resultados ficam salvos neste navegador.</p>
    </>
  )
}

function Help() {
  return (
    <>
      <h3>Champions Draft</h3>
      <p>Sorteie três times, escolha um deles e recrute um jogador para uma vaga livre. Você pode repetir o sorteio até três vezes por partida. Com cinco jogadores, seu time disputa um Champions simulado.</p>
      <h3>Desafios diários</h3>
      <p>Digite um nome e escolha uma sugestão para dar seu palpite. Em Pro e Agente, compare as cores das pistas. Verde indica acerto, amarelo indica acerto parcial e vermelho indica diferença. As setas apontam para valores maiores ou menores.</p>
      <p>Nos outros desafios, descubra o agente pelo ícone de uma habilidade, por uma fala ou pelos emojis. Cada erro aproxima você de uma nova dica.</p>
      <p>Os desafios mudam à meia-noite no seu horário local. No treino, você pode jogar quantas vezes quiser sem afetar sua sequência.</p>
    </>
  )
}

export function Header({ mode, onHome }: { mode: Mode | null; onHome: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [panel, setPanel] = useState<'stats' | 'help' | null>(null)
  function openPanel(next: 'stats' | 'help') {
    setPanel(next)
    dialog.current?.showModal()
  }

  return (
    <header className="top">
      <button className="logo" onClick={onHome} aria-label="Valodle — Início">
        <img src={asset('favicon.svg')} alt="" />
        <span>Valo<b>dle</b></span>
      </button>
      {mode && <button className="home-link" onClick={onHome}><Icon name="arrow" size={17} /> Modos</button>}
      <div className="tools">
        <button onClick={() => openPanel('stats')} aria-label="Estatísticas">
          <Icon name="stats" /><span>Estatísticas</span>
        </button>
        <button onClick={() => openPanel('help')} aria-label="Como jogar">
          <Icon name="help" /><span>Como jogar</span>
        </button>
      </div>
      <dialog ref={dialog} aria-labelledby="dialog-title" onClose={() => setPanel(null)}>
        <div className="dialog-head">
          <h2 id="dialog-title">{panel === 'stats' ? 'Estatísticas' : 'Como jogar'}</h2>
          <button aria-label="Fechar" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
        </div>
        {panel === 'stats' && <Stats />}
        {panel === 'help' && <Help />}
      </dialog>
    </header>
  )
}
