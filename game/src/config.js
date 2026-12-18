// 全局画布逻辑尺寸、牌桌配色、花色元数据与排版坐标常量

export const FIELD = { width: 1280, height: 720 };

/** 固定逻辑步长（秒） */
export const STEP = 1 / 60;

export const MAX_HP = 30;
export const HAND_LIMIT = 5;
export const LANE_COUNT = 3;
export const LANE_CARD_CAP = 2;
export const MAX_MANA = 6;
export const BASE_MANA = 2;

export const LANE_NAMES = ['I · DAWN', 'II · ZENITH', 'III · DUSK'];

/** 难度配置：决定对手 Vespera 的出牌预算利用与克制意识 */
export const DIFFICULTIES = [
  { id: 'apprentice', label: 'Apprentice', aggro: 0.75, counterBias: 0.3 },
  { id: 'archivist', label: 'Archivist', aggro: 0.9, counterBias: 0.65 },
  { id: 'grandmaster', label: 'Grandmaster', aggro: 1.0, counterBias: 1.0 },
];

/** 四种原创元素花色及其配色、形状与克制关系（Ember > Grove > Tide > Ember） */
export const SUITS = {
  ember: {
    id: 'ember',
    name: 'Ember',
    color: '#ef5350',
    glow: 'rgba(239, 83, 80, 0.38)',
    bg: '#2c171a',
    border: '#f87171',
    beats: 'grove',
    losesTo: 'tide',
    surgeLabel: 'Ember Surge: +2 Burn',
  },
  grove: {
    id: 'grove',
    name: 'Grove',
    color: '#34d399',
    glow: 'rgba(52, 211, 153, 0.36)',
    bg: '#122921',
    border: '#6ee7b7',
    beats: 'tide',
    losesTo: 'ember',
    surgeLabel: 'Grove Surge: +2 Heal',
  },
  tide: {
    id: 'tide',
    name: 'Tide',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.38)',
    bg: '#132433',
    border: '#7dd3fc',
    beats: 'ember',
    losesTo: 'grove',
    surgeLabel: 'Tide Surge: +2 Ward',
  },
  aether: {
    id: 'aether',
    name: 'Aether',
    color: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.42)',
    bg: '#2c2413',
    border: '#fcd34d',
    beats: null,
    losesTo: null,
    surgeLabel: 'Aether Surge: +1 Mana Next',
  },
};

export const PALETTE = {
  backdrop: '#090d11',
  feltOuter: '#0d1b19',
  feltInner: '#17312c',
  feltRim: '#3a574f',
  brass: '#d4a853',
  brassDim: '#7a6133',
  brassBright: '#f6d57a',
  panel: 'rgba(13, 21, 25, 0.92)',
  panelSolid: '#0e171c',
  laneBg: 'rgba(9, 17, 19, 0.62)',
  laneBorder: 'rgba(212, 168, 83, 0.32)',
  laneActive: 'rgba(246, 213, 122, 0.78)',
  cardFace: '#161e26',
  cardBack: '#1b2633',
  text: '#f5f2e9',
  muted: '#9fb0ba',
  hp: '#f43f5e',
  ward: '#60a5fa',
  mana: '#fbbf24',
  win: '#34d399',
  lose: '#fb7185',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

/** 桌台各区域固定布局矩形（基于 1280x720 坐标系） */
export const LAYOUT = {
  topBarY: 10,
  oppHud: { x: 24, y: 12, w: 300, h: 118 },
  oppHand: { centerX: 640, y: 14, cardW: 78, cardH: 108, gap: 14 },
  topControls: { x: 970, y: 12, w: 286, h: 118 },
  lanes: {
    startX: 28,
    y: 144,
    w: 322,
    h: 324,
    gap: 18,
    cardW: 118,
    cardH: 122,
    oppCardY: 176,
    dividerY: 304,
    playerCardY: 336,
  },
  sideRail: { x: 1050, y: 144, w: 206, h: 324 },
  playerHud: { x: 24, y: 486, w: 248, h: 214 },
  playerHand: { centerX: 660, y: 484, cardW: 142, cardH: 204, gap: 14 },
  resolveBtn: { x: 1064, y: 404, w: 178, h: 50 },
  undoBtn: { x: 1064, y: 356, w: 178, h: 38 },
};

export const STORAGE_KEY = 'four-lanterns.stats.v1';
