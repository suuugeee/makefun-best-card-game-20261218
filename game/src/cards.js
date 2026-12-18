// 原创卡牌库定义与卡组构建：共 18 种基础牌面，构成 24 张均衡费用曲线牌组

/**
 * 卡牌模板目录。
 * 每张卡拥有原创名称、元素花色、费用（1-4）、基础战力、关键词与即时/协同效果。
 */
export const CARD_CATALOG = [
  // --- Ember（余烬：进攻、灼烧、破防）---
  {
    key: 'kindle_wisp',
    name: 'Kindle Wisp',
    suit: 'ember',
    cost: 1,
    power: 3,
    keyword: 'Strike',
    effectText: 'Burn 1 HP',
    effect: { burn: 1 },
  },
  {
    key: 'cinder_fox',
    name: 'Cinder Fox',
    suit: 'ember',
    cost: 2,
    power: 4,
    keyword: 'Strike',
    effectText: 'Burn 2 HP',
    effect: { burn: 2 },
  },
  {
    key: 'forge_lancer',
    name: 'Forge Lancer',
    suit: 'ember',
    cost: 3,
    power: 6,
    keyword: 'Pierce',
    effectText: 'Pierce Ward',
    effect: { pierce: true },
  },
  {
    key: 'pyre_sovereign',
    name: 'Pyre Sovereign',
    suit: 'ember',
    cost: 4,
    power: 7,
    keyword: 'Strike',
    effectText: 'Burn 3 HP',
    effect: { burn: 3 },
  },
  {
    key: 'ash_duelist',
    name: 'Ash Duelist',
    suit: 'ember',
    cost: 2,
    power: 5,
    keyword: 'Vanguard',
    effectText: '+1 Lane Ally',
    effect: { buffLane: 1 },
  },

  // --- Grove（林冠：护盾、回复、成长）---
  {
    key: 'moss_sprout',
    name: 'Moss Sprout',
    suit: 'grove',
    cost: 1,
    power: 2,
    keyword: 'Ward',
    effectText: '+2 Ward · Heal 1',
    effect: { ward: 2, heal: 1 },
  },
  {
    key: 'briar_warden',
    name: 'Briar Warden',
    suit: 'grove',
    cost: 2,
    power: 3,
    keyword: 'Ward',
    effectText: '+4 Ward',
    effect: { ward: 4 },
  },
  {
    key: 'elder_stag',
    name: 'Elder Stag',
    suit: 'grove',
    cost: 3,
    power: 5,
    keyword: 'Vanguard',
    effectText: 'Heal 3 HP',
    effect: { heal: 3 },
  },
  {
    key: 'canopy_titan',
    name: 'Canopy Titan',
    suit: 'grove',
    cost: 4,
    power: 6,
    keyword: 'Ward',
    effectText: '+5 Ward · Heal 2',
    effect: { ward: 5, heal: 2 },
  },
  {
    key: 'thorn_herald',
    name: 'Thorn Herald',
    suit: 'grove',
    cost: 2,
    power: 4,
    keyword: 'Siphon',
    effectText: 'Drain 1 HP',
    effect: { drain: 1 },
  },

  // --- Tide（潮汐：过牌、削弱、守御）---
  {
    key: 'mist_courier',
    name: 'Mist Courier',
    suit: 'tide',
    cost: 1,
    power: 2,
    keyword: 'Echo',
    effectText: 'Draw 1 Card',
    effect: { draw: 1 },
  },
  {
    key: 'undertow_mage',
    name: 'Undertow Mage',
    suit: 'tide',
    cost: 2,
    power: 4,
    keyword: 'Control',
    effectText: 'Foe Lane -2',
    effect: { debuffEnemy: 2 },
  },
  {
    key: 'tidewall_sage',
    name: 'Tidewall Sage',
    suit: 'tide',
    cost: 3,
    power: 4,
    keyword: 'Ward',
    effectText: '+3 Ward · Draw 1',
    effect: { ward: 3, draw: 1 },
  },
  {
    key: 'abyssal_bell',
    name: 'Abyssal Bell',
    suit: 'tide',
    cost: 4,
    power: 6,
    keyword: 'Control',
    effectText: 'Foe -3 · +2 Ward',
    effect: { debuffEnemy: 3, ward: 2 },
  },
  {
    key: 'brook_scholar',
    name: 'Brook Scholar',
    suit: 'tide',
    cost: 2,
    power: 3,
    keyword: 'Echo',
    effectText: 'Draw 1 · +2 Ward',
    effect: { draw: 1, ward: 2 },
  },

  // --- Aether（以太：增幅、跳费、多面联动）---
  {
    key: 'lantern_spark',
    name: 'Lantern Spark',
    suit: 'aether',
    cost: 1,
    power: 2,
    keyword: 'Echo',
    effectText: '+1 Mana Next',
    effect: { bonusMana: 1 },
  },
  {
    key: 'solar_prism',
    name: 'Solar Prism',
    suit: 'aether',
    cost: 2,
    power: 3,
    keyword: 'Vanguard',
    effectText: '+1 All Allies',
    effect: { buffAllies: 1 },
  },
  {
    key: 'astral_herald',
    name: 'Astral Herald',
    suit: 'aether',
    cost: 3,
    power: 5,
    keyword: 'Siphon',
    effectText: 'Drain 2 · +1 Ally',
    effect: { drain: 2, buffLane: 1 },
  },
];

const CARD_BY_KEY = new Map(CARD_CATALOG.map((card) => [card.key, card]));

/** 构造一套 24 张均衡分布的 1-4 费对决牌组（低费铺场连携与高费终结各半） */
const DECK_RECIPE = [
  'kindle_wisp', 'kindle_wisp',
  'moss_sprout', 'moss_sprout',
  'mist_courier', 'mist_courier',
  'lantern_spark', 'lantern_spark',
  'cinder_fox', 'ash_duelist',
  'briar_warden', 'thorn_herald',
  'undertow_mage', 'brook_scholar',
  'solar_prism', 'solar_prism',
  'forge_lancer', 'elder_stag',
  'tidewall_sage', 'astral_herald',
  'pyre_sovereign', 'canopy_titan',
  'abyssal_bell', 'astral_herald',
];

/**
 * 为指定阵营生成带唯一编号的 24 张牌组实例，便于动画追踪每张牌的唯一身份。
 * @param {string} owner 'player' 或 'opponent'
 * @returns {Array<object>}
 */
export function buildDeck(owner) {
  return DECK_RECIPE.map((key, index) => {
    const base = CARD_BY_KEY.get(key);
    return {
      ...base,
      uid: `${owner}-${index}-${key}`,
      effect: { ...base.effect },
    };
  });
}

/**
 * 标题页展示的四花色代表卡，用于开屏直观呈现牌面数值与符号区分度。
 */
export const SHOWCASE_CARDS = [
  CARD_BY_KEY.get('cinder_fox'),
  CARD_BY_KEY.get('tidewall_sage'),
  CARD_BY_KEY.get('briar_warden'),
  CARD_BY_KEY.get('astral_herald'),
];
