# Valodle

Jogos diários de adivinhação de Valorant, no estilo dos "-dle".

## Modos

- **Champions Mayhem** ✅ — monte o time dos sonhos com pro-players de todas as eras e tente ganhar o Champions.
  - 5 rodadas: são sorteados 3 times históricos (time + ano); escolha um e pegue um jogador dele.
  - Vagas: Duelista, Iniciador, Controlador, Sentinela e Flex. 3 rerolls por partida.
  - Depois o time disputa um Champions simulado (grupos MD3, quartas/semi MD3, final MD5), mapa a mapa, round a round.
- Clássico, Habilidade, Falas, Emoji — em breve.

## Rodando

```bash
npm install
npm run dev
```

## Estrutura

- `src/data/teams.ts` — base de times/jogadores (v0, escrita à mão: elencos, funções e ratings precisam de revisão)
- `src/game/strength.ts` — cálculo da força do time (média, estrela, elo fraco, IGL, entrosamento)
- `src/game/simulate.ts` — simulação de mapas, partidas e do campeonato
- `src/modes/mayhem/` — interface do modo Champions Mayhem

## Aviso

Valodle não é endossado pela Riot Games e não reflete as opiniões ou posições da Riot Games ou de qualquer pessoa oficialmente envolvida na produção ou gestão de propriedades da Riot Games. Riot Games e todas as propriedades associadas são marcas comerciais ou registradas da Riot Games, Inc.
