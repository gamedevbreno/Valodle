import type { TeamSeason } from '../game/types'

/*
 * Base v0 — escrita à mão, de memória.
 * ⚠ REVISAR: elencos, funções, quem era IGL e principalmente os ratings
 * (são estimativas de 0–100, não estatística real). A ideia é trocar
 * isso por dados gerados por script a partir do Liquipedia / vlr.gg.
 */
export const TEAMS: TeamSeason[] = [
  // ───────────── 2021 ─────────────
  {
    id: 'acend-2021', team: 'Acend', tag: 'ACE', year: 2021, region: 'EMEA', color: '#e0313b',
    titles: ['Champions 2021'],
    players: [
      { name: 'cNed', role: 'duelist', rating: 90 },
      { name: 'zeek', role: 'flex', rating: 84 },
      { name: 'Kiles', role: 'initiator', rating: 80 },
      { name: 'BONECOLD', role: 'sentinel', rating: 79 },
      { name: 'starxo', role: 'controller', rating: 80, igl: true },
    ],
  },
  {
    id: 'gambit-2021', team: 'Gambit Esports', tag: 'GMB', year: 2021, region: 'EMEA', color: '#d6262f',
    titles: ['Masters Berlin 2021'],
    players: [
      { name: 'd3ffo', role: 'duelist', rating: 87 },
      { name: 'sheydos', role: 'flex', rating: 86 },
      { name: 'Redgar', role: 'initiator', rating: 82, igl: true },
      { name: 'nAts', role: 'sentinel', rating: 88 },
      { name: 'Chronicle', role: 'controller', rating: 89 },
    ],
  },
  {
    id: 'sentinels-2021', team: 'Sentinels', tag: 'SEN', year: 2021, region: 'Americas', color: '#ce0037',
    titles: ['Masters Reykjavík 2021'],
    players: [
      { name: 'TenZ', role: 'duelist', rating: 93 },
      { name: 'ShahZaM', role: 'initiator', rating: 82, igl: true },
      { name: 'SicK', role: 'flex', rating: 86 },
      { name: 'dapr', role: 'sentinel', rating: 84 },
      { name: 'zombs', role: 'controller', rating: 79 },
    ],
  },
  {
    id: 'liquid-2021', team: 'Team Liquid', tag: 'TL', year: 2021, region: 'EMEA', color: '#0a2a4a',
    players: [
      { name: 'ScreaM', role: 'duelist', rating: 89 },
      { name: 'Jamppi', role: 'flex', rating: 86 },
      { name: 'soulcas', role: 'initiator', rating: 79, igl: true },
      { name: 'Nivera', role: 'sentinel', rating: 85 },
      { name: 'L1NK', role: 'controller', rating: 80 },
    ],
  },
  {
    id: 'envy-2021', team: 'Team Envy', tag: 'NV', year: 2021, region: 'Americas', color: '#4b2a85',
    players: [
      { name: 'yay', role: 'duelist', rating: 88 },
      { name: 'Victor', role: 'flex', rating: 84 },
      { name: 'crashies', role: 'initiator', rating: 82 },
      { name: 'FNS', role: 'sentinel', rating: 78, igl: true },
      { name: 'Marved', role: 'controller', rating: 82 },
    ],
  },
  {
    id: 'vs-2021', team: 'Vision Strikers', tag: 'VS', year: 2021, region: 'Pacific', color: '#2c6fd1',
    players: [
      { name: 'BuZz', role: 'duelist', rating: 85 },
      { name: 'Rb', role: 'flex', rating: 84 },
      { name: 'stax', role: 'initiator', rating: 81, igl: true },
      { name: 'Zest', role: 'sentinel', rating: 80 },
      { name: 'MaKo', role: 'controller', rating: 85 },
    ],
  },
  {
    id: 'kru-2021', team: 'KRÜ Esports', tag: 'KRÜ', year: 2021, region: 'Americas', color: '#e6007e',
    players: [
      { name: 'keznit', role: 'duelist', rating: 84 },
      { name: 'Mazino', role: 'flex', rating: 81 },
      { name: 'delz1k', role: 'initiator', rating: 78 },
      { name: 'Klaus', role: 'sentinel', rating: 79, igl: true },
      { name: 'NagZ', role: 'controller', rating: 80 },
    ],
  },
  {
    id: 'vikings-2021', team: 'Team Vikings', tag: 'VKS', year: 2021, region: 'Americas', color: '#1f8a4c',
    players: [
      { name: 'frz', role: 'duelist', rating: 80 },
      { name: 'saadhak', role: 'flex', rating: 82, igl: true },
      { name: 'Sacy', role: 'initiator', rating: 84 },
      { name: 'sutecas', role: 'sentinel', rating: 81 },
      { name: 'gtn', role: 'controller', rating: 78 },
    ],
  },

  // ───────────── 2022 ─────────────
  {
    id: 'loud-2022', team: 'LOUD', tag: 'LOUD', year: 2022, region: 'Americas', color: '#13d34e',
    titles: ['Champions 2022'],
    players: [
      { name: 'aspas', role: 'duelist', rating: 91 },
      { name: 'saadhak', role: 'flex', rating: 84, igl: true },
      { name: 'Sacy', role: 'initiator', rating: 86 },
      { name: 'Less', role: 'sentinel', rating: 87 },
      { name: 'pANcada', role: 'controller', rating: 85 },
    ],
  },
  {
    id: 'optic-2022', team: 'OpTic Gaming', tag: 'OPT', year: 2022, region: 'Americas', color: '#5ab031',
    titles: ['Masters Reykjavík 2022'],
    players: [
      { name: 'Victor', role: 'duelist', rating: 85 },
      { name: 'FNS', role: 'flex', rating: 80, igl: true },
      { name: 'crashies', role: 'initiator', rating: 85 },
      { name: 'yay', role: 'sentinel', rating: 92 },
      { name: 'Marved', role: 'controller', rating: 87 },
    ],
  },
  {
    id: 'drx-2022', team: 'DRX', tag: 'DRX', year: 2022, region: 'Pacific', color: '#2c6fd1',
    players: [
      { name: 'BuZz', role: 'duelist', rating: 87 },
      { name: 'Rb', role: 'flex', rating: 84 },
      { name: 'stax', role: 'initiator', rating: 83, igl: true },
      { name: 'Zest', role: 'sentinel', rating: 82 },
      { name: 'MaKo', role: 'controller', rating: 88 },
    ],
  },
  {
    id: 'fpx-2022', team: 'FunPlus Phoenix', tag: 'FPX', year: 2022, region: 'EMEA', color: '#e8382f',
    titles: ['Masters Copenhagen 2022'],
    players: [
      { name: 'ardiis', role: 'duelist', rating: 85 },
      { name: 'Zyppan', role: 'flex', rating: 85 },
      { name: 'Shao', role: 'initiator', rating: 85 },
      { name: 'SUYGETSU', role: 'sentinel', rating: 85 },
      { name: 'ANGE1', role: 'controller', rating: 79, igl: true },
    ],
  },
  {
    id: 'xset-2022', team: 'XSET', tag: 'XSET', year: 2022, region: 'Americas', color: '#8a8f98',
    players: [
      { name: 'Cryocells', role: 'duelist', rating: 86 },
      { name: 'zekken', role: 'flex', rating: 86 },
      { name: 'BcJ', role: 'initiator', rating: 81 },
      { name: 'AYRIN', role: 'sentinel', rating: 82 },
      { name: 'dephh', role: 'controller', rating: 79, igl: true },
    ],
  },
  {
    id: 'fnatic-2022', team: 'Fnatic', tag: 'FNC', year: 2022, region: 'EMEA', color: '#ff5900',
    players: [
      { name: 'Derke', role: 'duelist', rating: 88 },
      { name: 'Chronicle', role: 'flex', rating: 86 },
      { name: 'Leo', role: 'initiator', rating: 83 },
      { name: 'Alfajer', role: 'sentinel', rating: 84 },
      { name: 'Boaster', role: 'controller', rating: 77, igl: true },
    ],
  },
  {
    id: 'prx-2022', team: 'Paper Rex', tag: 'PRX', year: 2022, region: 'Pacific', color: '#a24bd6',
    players: [
      { name: 'Jinggg', role: 'duelist', rating: 86 },
      { name: 'f0rsakeN', role: 'flex', rating: 87 },
      { name: 'd4v41', role: 'initiator', rating: 84 },
      { name: 'Benkai', role: 'sentinel', rating: 78, igl: true },
      { name: 'mindfreak', role: 'controller', rating: 82 },
    ],
  },

  // ───────────── 2023 ─────────────
  {
    id: 'eg-2023', team: 'Evil Geniuses', tag: 'EG', year: 2023, region: 'Americas', color: '#1a73c9',
    titles: ['Champions 2023'],
    players: [
      { name: 'Demon1', role: 'duelist', rating: 91 },
      { name: 'jawgemo', role: 'flex', rating: 85 },
      { name: 'Ethan', role: 'initiator', rating: 83 },
      { name: 'Boostio', role: 'sentinel', rating: 82, igl: true },
      { name: 'C0M', role: 'controller', rating: 83 },
    ],
  },
  {
    id: 'loud-2023', team: 'LOUD', tag: 'LOUD', year: 2023, region: 'Americas', color: '#13d34e',
    players: [
      { name: 'aspas', role: 'duelist', rating: 89 },
      { name: 'saadhak', role: 'flex', rating: 81, igl: true },
      { name: 'cauanzin', role: 'initiator', rating: 84 },
      { name: 'Less', role: 'sentinel', rating: 86 },
      { name: 'tuyz', role: 'controller', rating: 82 },
    ],
  },
  {
    id: 'fnatic-2023', team: 'Fnatic', tag: 'FNC', year: 2023, region: 'EMEA', color: '#ff5900',
    titles: ['Masters Tokyo 2023'],
    players: [
      { name: 'Derke', role: 'duelist', rating: 89 },
      { name: 'Chronicle', role: 'flex', rating: 87 },
      { name: 'Leo', role: 'initiator', rating: 86 },
      { name: 'Alfajer', role: 'sentinel', rating: 89 },
      { name: 'Boaster', role: 'controller', rating: 78, igl: true },
    ],
  },
  {
    id: 'prx-2023', team: 'Paper Rex', tag: 'PRX', year: 2023, region: 'Pacific', color: '#a24bd6',
    players: [
      { name: 'something', role: 'duelist', rating: 88 },
      { name: 'f0rsakeN', role: 'flex', rating: 87 },
      { name: 'd4v41', role: 'initiator', rating: 84, igl: true },
      { name: 'Jinggg', role: 'sentinel', rating: 86 },
      { name: 'mindfreak', role: 'controller', rating: 82 },
    ],
  },
  {
    id: 'drx-2023', team: 'DRX', tag: 'DRX', year: 2023, region: 'Pacific', color: '#2c6fd1',
    players: [
      { name: 'Foxy9', role: 'duelist', rating: 84 },
      { name: 'BuZz', role: 'flex', rating: 84 },
      { name: 'stax', role: 'initiator', rating: 83, igl: true },
      { name: 'Rb', role: 'sentinel', rating: 82 },
      { name: 'MaKo', role: 'controller', rating: 87 },
    ],
  },
  {
    id: 'edg-2023', team: 'EDward Gaming', tag: 'EDG', year: 2023, region: 'China', color: '#1d1d1d',
    players: [
      { name: 'ZmjjKK', role: 'duelist', rating: 87 },
      { name: 'CHICHOO', role: 'flex', rating: 81 },
      { name: 'Smoggy', role: 'initiator', rating: 79 },
      { name: 'Haodong', role: 'sentinel', rating: 77, igl: true },
      { name: 'nobody', role: 'controller', rating: 80 },
    ],
  },

  // ───────────── 2024 ─────────────
  {
    id: 'edg-2024', team: 'EDward Gaming', tag: 'EDG', year: 2024, region: 'China', color: '#1d1d1d',
    titles: ['Champions 2024'],
    players: [
      { name: 'ZmjjKK', role: 'duelist', rating: 92 },
      { name: 'CHICHOO', role: 'flex', rating: 85 },
      { name: 'Smoggy', role: 'initiator', rating: 84 },
      { name: 'S1Mon', role: 'sentinel', rating: 81 },
      { name: 'nobody', role: 'controller', rating: 82, igl: true },
    ],
  },
  {
    id: 'th-2024', team: 'Team Heretics', tag: 'TH', year: 2024, region: 'EMEA', color: '#c9a227',
    players: [
      { name: 'MiniBoo', role: 'duelist', rating: 88 },
      { name: 'Wo0t', role: 'flex', rating: 86 },
      { name: 'Boo', role: 'initiator', rating: 82 },
      { name: 'benjyfishy', role: 'sentinel', rating: 84 },
      { name: 'RieNs', role: 'controller', rating: 79, igl: true },
    ],
  },
  {
    id: 'sentinels-2024', team: 'Sentinels', tag: 'SEN', year: 2024, region: 'Americas', color: '#ce0037',
    titles: ['Masters Madrid 2024'],
    players: [
      { name: 'TenZ', role: 'duelist', rating: 85 },
      { name: 'zekken', role: 'flex', rating: 89 },
      { name: 'Sacy', role: 'initiator', rating: 84 },
      { name: 'johnqt', role: 'sentinel', rating: 80, igl: true },
      { name: 'Zellsis', role: 'controller', rating: 82 },
    ],
  },
  {
    id: 'g2-2024', team: 'G2 Esports', tag: 'G2', year: 2024, region: 'Americas', color: '#e5322d',
    players: [
      { name: 'icy', role: 'duelist', rating: 86 },
      { name: 'JonahP', role: 'flex', rating: 84 },
      { name: 'trent', role: 'initiator', rating: 85 },
      { name: 'leaf', role: 'sentinel', rating: 87 },
      { name: 'valyn', role: 'controller', rating: 81, igl: true },
    ],
  },
  {
    id: 'lev-2024', team: 'Leviatán', tag: 'LEV', year: 2024, region: 'Americas', color: '#2a9fd6',
    players: [
      { name: 'aspas', role: 'duelist', rating: 90 },
      { name: 'Mazino', role: 'flex', rating: 83 },
      { name: 'C0M', role: 'initiator', rating: 84 },
      { name: 'tex', role: 'sentinel', rating: 85 },
      { name: 'kiNgg', role: 'controller', rating: 81, igl: true },
    ],
  },
  {
    id: 'geng-2024', team: 'Gen.G', tag: 'GEN', year: 2024, region: 'Pacific', color: '#aa8a00',
    titles: ['Masters Shanghai 2024'],
    players: [
      { name: 't3xture', role: 'duelist', rating: 89 },
      { name: 'Munchkin', role: 'flex', rating: 83 },
      { name: 'Lakia', role: 'initiator', rating: 82, igl: true },
      { name: 'Meteor', role: 'sentinel', rating: 87 },
      { name: 'Karon', role: 'controller', rating: 84 },
    ],
  },
  {
    id: 'prx-2024', team: 'Paper Rex', tag: 'PRX', year: 2024, region: 'Pacific', color: '#a24bd6',
    players: [
      { name: 'something', role: 'duelist', rating: 87 },
      { name: 'f0rsakeN', role: 'flex', rating: 86 },
      { name: 'd4v41', role: 'initiator', rating: 83, igl: true },
      { name: 'Jinggg', role: 'sentinel', rating: 87 },
      { name: 'mindfreak', role: 'controller', rating: 82 },
    ],
  },

  // ───────────── 2025 ─────────────
  {
    id: 'nrg-2025', team: 'NRG', tag: 'NRG', year: 2025, region: 'Americas', color: '#ff6a13',
    titles: ['Champions 2025'],
    players: [
      { name: 'mada', role: 'duelist', rating: 89 },
      { name: 'brawk', role: 'flex', rating: 86 },
      { name: 'Ethan', role: 'initiator', rating: 84, igl: true },
      { name: 'skuba', role: 'sentinel', rating: 85 },
      { name: 's0m', role: 'controller', rating: 85 },
    ],
  },
  {
    id: 'fnatic-2025', team: 'Fnatic', tag: 'FNC', year: 2025, region: 'EMEA', color: '#ff5900',
    players: [
      { name: 'kaajak', role: 'duelist', rating: 90 },
      { name: 'Chronicle', role: 'flex', rating: 85 },
      { name: 'crashies', role: 'initiator', rating: 85 },
      { name: 'Alfajer', role: 'sentinel', rating: 87 },
      { name: 'Boaster', role: 'controller', rating: 78, igl: true },
    ],
  },
  {
    id: 'prx-2025', team: 'Paper Rex', tag: 'PRX', year: 2025, region: 'Pacific', color: '#a24bd6',
    titles: ['Masters Toronto 2025'],
    players: [
      { name: 'something', role: 'duelist', rating: 89 },
      { name: 'f0rsakeN', role: 'flex', rating: 87 },
      { name: 'd4v41', role: 'initiator', rating: 83, igl: true },
      { name: 'Jinggg', role: 'sentinel', rating: 86 },
      { name: 'invy', role: 'controller', rating: 82 },
    ],
  },
  {
    id: 't1-2025', team: 'T1', tag: 'T1', year: 2025, region: 'Pacific', color: '#e2012d',
    titles: ['Masters Bangkok 2025'],
    players: [
      { name: 'BuZz', role: 'duelist', rating: 85 },
      { name: 'iZu', role: 'flex', rating: 87 },
      { name: 'stax', role: 'initiator', rating: 82, igl: true },
      { name: 'Meteor', role: 'sentinel', rating: 85 },
      { name: 'Sylvan', role: 'controller', rating: 81 },
    ],
  },
  {
    id: 'th-2025', team: 'Team Heretics', tag: 'TH', year: 2025, region: 'EMEA', color: '#c9a227',
    players: [
      { name: 'MiniBoo', role: 'duelist', rating: 88 },
      { name: 'Wo0t', role: 'flex', rating: 87 },
      { name: 'Boo', role: 'initiator', rating: 83 },
      { name: 'benjyfishy', role: 'sentinel', rating: 85 },
      { name: 'RieNs', role: 'controller', rating: 80, igl: true },
    ],
  },
]
