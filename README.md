# Valodle

Jogos diários de adivinhação de Valorant, no estilo dos "-dle".

## Modos

- **Champions Draft** ✅ — monte o time dos sonhos com pro-players de todas as eras e tente ganhar o Champions.
  - 5 rodadas: são sorteados 3 times históricos (time + ano); escolha um e pegue um jogador dele.
  - Vagas: Duelista, Iniciador, Controlador, Sentinela e Flex. 3 rerolls por partida.
  - Depois o time disputa um Champions simulado com 16 times: 4 grupos (GSL, MD3) e playoffs com dupla eliminação. Final inferior e grande final em MD5, demais partidas em MD3. Todas as partidas são simuladas round a round, inclusive as dos outros times.
- **Adivinhe o Pro** ✅ — adivinhe o pro-player do dia (o mesmo pra todo mundo na data). Cada palpite compara país, região, função, time, agente, ano de estreia e títulos: verde = igual, amarelo = parcial, vermelho = diferente, setas nos números. Tem modo treino com jogador aleatório.
  - O jogador do dia sai de quem tem pelo menos duas temporadas na base.
  - Dicas: com 5 erros, o primeiro time em evento internacional; com 10, a inicial e o tamanho do nick; com 15, a foto borrada.
  - Função é a classe com mais mapas na carreira, somando todos os agentes da classe. Sem dados do perfil, vale a função mais frequente nas temporadas internacionais.
  - Agente é o mais jogado na carreira toda (perfil do vlr.gg com timespan=all); amarelo = está no top 3 da carreira do jogador secreto.
  - Time e Região são os de hoje, lidos do perfil de cada jogador no vlr.gg (`src/data/current.json`). Só mudam quando os perfis são baixados de novo (`npm run data:players`).
- **Adivinhe o Agente** ✅ — o agente do dia, com pistas de função, gênero, país, kit, lançamento e quantos pros da base jogam com ele. Também tem treino e dicas (3, 5 e 7 erros).
  - Nenhum agente repete até todos terem saído.
  - Agente novo: adicione em `scripts/data/agents-meta.json` e rode `npm run data:agents` (nomes, habilidades e imagens vêm da valorant-api.com).
- **Habilidade** ✅ — descubra o agente pelo ícone (girado) de uma habilidade.
- **Falas** ✅ — descubra o agente por uma fala curta em inglês, com tradução nossa. Frases em `src/data/quotes.json`; agente sem fala conferida fica de fora.
- **Emoji** ✅ — cinco emojis por agente, um a mais a cada erro. Lista em `src/data/emojis.json`.

## Rodando

```bash
npm install
npm run dev
```

## Calendário diário

Os desafios viram à meia-noite do horário local do jogador. O arquivo
`src/data/daily-pools.json` fixa os IDs e a ordem dos itens usados em cada modo.
Para colocar conteúdo novo no diário, acrescente uma lista completa ao modo com
`from` em uma data futura. Preserve as listas anteriores e os itens que elas
referenciam. O treino usa o catálogo atual diretamente. Nas falas, mantenha o ID
ao corrigir o texto ou a tradução.

Rode `npm test` para conferir a estabilidade do calendário e as regras de
progresso na virada do dia.

## Dados dos pro-players

A base (`src/data/teams.json`) é gerada a partir das páginas públicas de estatísticas
dos eventos internacionais no [vlr.gg](https://www.vlr.gg) — todos os Masters e
Champions de 2021 a 2026.

```bash
npm run data           # regera usando o cache local (scripts/.cache)
npm run data:refresh   # baixa as páginas de novo (~1,5 s entre requisições)
npm run data:players   # baixa de novo só os perfis dos jogadores, pra atualizar times e uso de agentes na carreira (~10 min)
```

- **Elenco**: os 5 jogadores com mais rounds pelo time naquele ano (Masters + Champions somados).
- **Função no Champions Draft**: pelos agentes jogados nos eventos internacionais do time naquele ano (≥ 60% numa função; senão vira Flex).
- **Rating 0–100**: rating do vlr ajustado pelo tamanho da amostra e normalizado dentro da função.
- **Títulos**: vencedor da Grande Final de cada evento.
- **Fotos e logos**: miniaturas WebP em `public/img` (96 px fotos, 64 px logos). Foto é a atual do jogador no vlr.gg; logos só existem para times que aparecem na página do evento. Use `--no-images` para pular os downloads.
- **Manual** (`scripts/data/overrides.json`): cores, siglas ambíguas e nomes.
- **IGLs** (`scripts/data/igls.json`): pesquisados um a um, com fonte e confiança (`alta`/`media`). Time fora do arquivo tem IGL desconhecido, e o jogo não pune a falta de IGL de quem escala jogador dele.

Para adicionar um evento novo, inclua o id/slug dele na lista `EVENTS` de `scripts/build-data.ts`.

## Publicação

O site é publicado no GitHub Pages (https://gamedevbreno.github.io/Valodle/) pelo workflow `.github/workflows/deploy.yml` a cada push na `main`. O `base` do Vite é `/Valodle/` no build; com domínio próprio, troque para `/`.

Visitas: GoatCounter (sem cookies), painel em https://brenoh1810.goatcounter.com. Além da abertura do site, cada modo aberto conta como uma página (`/pro`, `/agente`, `/habilidade`, `/falas`, `/emoji` e `/mayhem`). Acessos em localhost não são contados.

## Estrutura

- `scripts/build-data.ts` — coleta e cálculo da base de times
- `src/data/teams.json` — base gerada (não editar à mão)
- `src/game/strength.ts` — cálculo da força do time (média, estrela, elo fraco, IGL, entrosamento)
- `src/game/simulate.ts` — simulação de mapas, partidas e do campeonato
- `src/game/players.ts` — junta as temporadas de cada pro-player e compara os palpites
- `src/modes/mayhem/` — interface do modo Champions Draft
- `src/modes/classic/` — interface do modo Adivinhe o Pro
- `src/modes/agent/` — interface do modo Adivinhe o Agente (comparação em `src/game/agents.ts`)
- `src/modes/puzzle/` — modos Habilidade, Falas e Emoji (base comum em `AgentPuzzle.tsx`)
- `src/components/Guess.tsx` e `src/game/daily.ts` — peças comuns dos modos de adivinhar

## Aviso

Valodle não é endossado pela Riot Games e não reflete as opiniões ou posições da Riot Games ou de qualquer pessoa oficialmente envolvida na produção ou gestão de propriedades da Riot Games. Riot Games e todas as propriedades associadas são marcas comerciais ou registradas da Riot Games, Inc.
