// 纯游戏规则引擎：洗牌抽牌、法力校验、多维度连携计算（克制/同花共鸣/升费连携/全线列阵）与分线交锋结算

import {
  BASE_MANA,
  HAND_LIMIT,
  LANE_CARD_CAP,
  LANE_COUNT,
  MAX_HP,
  MAX_MANA,
  SUITS,
} from './config.js';
import { buildDeck } from './cards.js';

/**
 * 原地 Fisher-Yates 洗牌，确保同种子随机序列完全可复现。
 * @param {Array} list 待洗牌数组
 * @param {() => number} random 随机数函数
 */
export function shuffle(list, random) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

/** 创建单方阵营的初始状态 */
function createFighter(owner, random) {
  const deck = shuffle(buildDeck(owner), random);
  return {
    owner,
    hp: MAX_HP,
    ward: 0,
    mana: BASE_MANA + 1,
    maxMana: BASE_MANA + 1,
    bonusMana: 0,
    deck,
    hand: [],
    discard: [],
    lanes: [[], [], []],
    playCounter: 0,
  };
}

/**
 * 初始化整局对战状态。
 * @param {() => number} random 随机数生成器
 * @param {string} difficultyId 难度标识
 */
export function createMatchState(random, difficultyId = 'archivist') {
  return {
    turn: 0,
    phase: 'planning', // 'planning' | 'clashing' | 'win' | 'loss'
    difficulty: difficultyId,
    score: 0,
    clashesWon: 0,
    bestCombo: 0,
    selectedHandIndex: -1,
    player: createFighter('player', random),
    opponent: createFighter('opponent', random),
    playOrder: [], // 记录本回合玩家放置顺序 [{ uid, laneIndex, cost }] 用于判定升费连携
    lastPreview: null,
    log: [],
  };
}

/**
 * 为指定方补牌至上限（或额外抽牌），牌库耗尽时自动洗入弃牌堆。
 * @param {object} fighter 阵营状态
 * @param {number} targetCount 目标手牌数或额外抽牌数
 * @param {() => number} random 随机数函数
 * @param {boolean} isExtra 是否为额外抽牌（不超上限 6）
 * @returns {Array<object>} 本次新抽到的牌列表
 */
export function drawCards(fighter, targetCount, random, isExtra = false) {
  const drawn = [];
  const cap = isExtra ? Math.min(HAND_LIMIT + 1, fighter.hand.length + targetCount) : targetCount;
  while (fighter.hand.length < cap) {
    if (fighter.deck.length === 0) {
      if (fighter.discard.length === 0) break;
      fighter.deck = shuffle(fighter.discard.splice(0), random);
    }
    const card = fighter.deck.pop();
    if (!card) break;
    fighter.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}

/**
 * 统一计算单方三线战力、花色克制、同花共鸣、升费连携与全线加成。
 * 预览面板与真实交锋结算共用此函数，保证画面显示与实际伤害严丝合缝。
 * @param {object} side 我方阵营
 * @param {object} foe 敌方阵营
 * @param {Array} playOrder 本回合出牌顺序（仅玩家传 playOrder，对手按线序）
 */
export function evaluateSide(side, foe, playOrder = null) {
  const orderList =
    playOrder && playOrder.length > 0
      ? playOrder
      : side.lanes.flatMap((cards, laneIndex) => cards.map((c) => ({ uid: c.uid, laneIndex, cost: c.cost })));

  // 1. 判定升费连携：按出牌顺序严格递增费用，第二张起每张 +2 战力
  const tempoUids = new Set();
  for (let i = 1; i < orderList.length; i += 1) {
    if (orderList[i].cost > orderList[i - 1].cost) {
      tempoUids.add(orderList[i].uid);
    }
  }

  // 2. 计算全局光环（buffAllies）与全线列阵（三线均有牌）
  let globalAllyBuff = 0;
  let activeLanes = 0;
  const suitCounts = { ember: 0, grove: 0, tide: 0, aether: 0 };
  for (let l = 0; l < LANE_COUNT; l += 1) {
    if (side.lanes[l].length > 0) activeLanes += 1;
    for (const c of side.lanes[l]) {
      suitCounts[c.suit] += 1;
      if (c.effect.buffAllies) globalAllyBuff += c.effect.buffAllies;
    }
  }
  const fullCourt = activeLanes === LANE_COUNT;

  // 3. 逐线计算每张牌的实际战力与整线汇总
  const laneResults = [];
  const surges = [];
  let totalPower = 0;
  let totalBurn = 0;
  let totalHeal = 0;
  let totalWard = 0;
  let totalDrain = 0;
  let totalDraw = 0;
  let totalBonusMana = 0;

  for (let l = 0; l < LANE_COUNT; l += 1) {
    const cards = side.lanes[l];
    const enemyCards = foe.lanes[l];
    const enemySuits = new Set(enemyCards.map((c) => c.suit));

    // 本线局部光环与削弱
    let laneAllyBuff = 0;
    let sameSuitTwin = null;
    if (cards.length === 2 && cards[0].suit === cards[1].suit) {
      sameSuitTwin = cards[0].suit;
      surges.push({ laneIndex: l, suit: sameSuitTwin, label: SUITS[sameSuitTwin].surgeLabel });
      if (sameSuitTwin === 'ember') totalBurn += 2;
      else if (sameSuitTwin === 'grove') totalHeal += 2;
      else if (sameSuitTwin === 'tide') totalWard += 2;
      else if (sameSuitTwin === 'aether') totalBonusMana += 1;
    }
    for (const c of cards) {
      if (c.effect.buffLane) laneAllyBuff += c.effect.buffLane;
      if (c.effect.burn) totalBurn += c.effect.burn;
      if (c.effect.heal) totalHeal += c.effect.heal;
      if (c.effect.ward) totalWard += c.effect.ward;
      if (c.effect.drain) totalDrain += c.effect.drain;
      if (c.effect.draw) totalDraw += c.effect.draw;
      if (c.effect.bonusMana) totalBonusMana += c.effect.bonusMana;
    }

    // 敌方本线削弱效果
    let enemyDebuff = 0;
    for (const ec of enemyCards) {
      if (ec.effect.debuffEnemy) enemyDebuff += ec.effect.debuffEnemy;
    }

    let laneRaw = 0;
    let laneCounterCount = 0;
    let hasPierce = false;
    const cardDetails = cards.map((c) => {
      const suitMeta = SUITS[c.suit];
      const countered = Boolean(suitMeta.beats && enemySuits.has(suitMeta.beats));
      const counterBonus = countered ? 2 : 0;
      const tempoBonus = tempoUids.has(c.uid) ? 2 : 0;
      const twinBonus = sameSuitTwin ? 1 : 0;
      // 光环不加成自身（除全线列阵外）
      const selfAlliesBuff = Math.max(0, globalAllyBuff - (c.effect.buffAllies || 0));
      const selfLaneBuff = Math.max(0, laneAllyBuff - (c.effect.buffLane || 0));
      const effectivePower = c.power + counterBonus + tempoBonus + twinBonus + selfAlliesBuff + selfLaneBuff;
      laneRaw += effectivePower;
      if (countered) laneCounterCount += 1;
      if (c.effect.pierce) hasPierce = true;
      return {
        uid: c.uid,
        effectivePower,
        counterBonus,
        tempoBonus,
        twinBonus,
      };
    });

    const fullCourtBonus = fullCourt && cards.length > 0 ? 1 : 0;
    const netPower = Math.max(0, laneRaw + fullCourtBonus - enemyDebuff);
    totalPower += netPower;

    laneResults.push({
      laneIndex: l,
      netPower,
      counterCount: laneCounterCount,
      twinSuit: sameSuitTwin,
      fullCourtBonus,
      enemyDebuff,
      hasPierce,
      cards: cardDetails,
    });
  }

  return {
    totalPower,
    lanes: laneResults,
    tempoCount: tempoUids.size,
    fullCourt,
    surges,
    effects: {
      burn: totalBurn,
      heal: totalHeal,
      ward: totalWard,
      drain: totalDrain,
      draw: totalDraw,
      bonusMana: totalBonusMana,
    },
  };
}

/** 汇总双方当前盘面预测，返回每条线的净胜负与触发连携 */
export function evaluateBoard(state) {
  const playerEval = evaluateSide(state.player, state.opponent, state.playOrder);
  const oppEval = evaluateSide(state.opponent, state.player, null);
  const lanes = [];
  let projectedNetDamage = 0;

  for (let l = 0; l < LANE_COUNT; l += 1) {
    const p = playerEval.lanes[l];
    const o = oppEval.lanes[l];
    const diff = p.netPower - o.netPower;
    if (diff > 0) projectedNetDamage += diff;
    lanes.push({
      laneIndex: l,
      playerPower: p.netPower,
      oppPower: o.netPower,
      diff,
      playerCounters: p.counterCount,
      oppCounters: o.counterCount,
      playerTwin: p.twinSuit,
      playerPierce: p.hasPierce,
      oppPierce: o.hasPierce,
    });
  }

  return {
    player: playerEval,
    opponent: oppEval,
    lanes,
    projectedNetDamage,
  };
}

/**
 * 玩家将指定手牌打入目标战线，校验费用与槽位上限。
 * @returns {{ ok: boolean, reason?: string, card?: object }}
 */
export function playPlayerCard(state, handIndex, laneIndex) {
  if (state.phase !== 'planning') return { ok: false, reason: 'Wait for clash to finish.' };
  const player = state.player;
  if (handIndex < 0 || handIndex >= player.hand.length) return { ok: false, reason: 'Select a card first.' };
  if (laneIndex < 0 || laneIndex >= LANE_COUNT) return { ok: false, reason: 'Choose a valid lane.' };
  if (player.lanes[laneIndex].length >= LANE_CARD_CAP) return { ok: false, reason: 'Lane is full (max 2).' };

  const card = player.hand[handIndex];
  if (card.cost > player.mana) return { ok: false, reason: `Need ${card.cost} Mana.` };

  player.hand.splice(handIndex, 1);
  player.mana -= card.cost;
  player.lanes[laneIndex].push(card);
  state.playOrder.push({ uid: card.uid, laneIndex, cost: card.cost });
  state.selectedHandIndex = -1;
  state.lastPreview = evaluateBoard(state);
  return { ok: true, card };
}

/**
 * 玩家在交锋前撤回战线上的某张卡（默认撤回最后打出的牌），返还法力。
 * @returns {{ ok: boolean, card?: object, laneIndex?: number }}
 */
export function undoPlayerCard(state, targetUid = null) {
  if (state.phase !== 'planning' || state.playOrder.length === 0) return { ok: false };
  const orderIdx = targetUid
    ? state.playOrder.findIndex((entry) => entry.uid === targetUid)
    : state.playOrder.length - 1;
  if (orderIdx === -1) return { ok: false };

  const entry = state.playOrder.splice(orderIdx, 1)[0];
  const lane = state.player.lanes[entry.laneIndex];
  const cardIdx = lane.findIndex((c) => c.uid === entry.uid);
  if (cardIdx === -1) return { ok: false };

  const [card] = lane.splice(cardIdx, 1);
  state.player.mana += card.cost;
  state.player.hand.push(card);
  state.selectedHandIndex = -1;
  state.lastPreview = evaluateBoard(state);
  return { ok: true, card, laneIndex: entry.laneIndex };
}

/** 对目标阵营施加伤害，优先消耗护盾（除非破甲 pierce） */
export function applyDamage(target, amount, pierce = false) {
  if (amount <= 0) return { hpLost: 0, wardBlocked: 0 };
  let remaining = amount;
  let wardBlocked = 0;
  if (!pierce && target.ward > 0) {
    wardBlocked = Math.min(target.ward, remaining);
    target.ward -= wardBlocked;
    remaining -= wardBlocked;
  }
  const hpLost = Math.min(target.hp, remaining);
  target.hp -= hpLost;
  return { hpLost, wardBlocked };
}

/** 结算回合同步触发的护盾、治疗、灼烧、汲取、额外抽牌与下回合跳费 */
export function applyPreClashEffects(state, boardEval) {
  const events = [];
  const pFx = boardEval.player.effects;
  const oFx = boardEval.opponent.effects;

  if (pFx.ward > 0) {
    state.player.ward += pFx.ward;
    events.push({ side: 'player', kind: 'ward', amount: pFx.ward });
  }
  if (oFx.ward > 0) {
    state.opponent.ward += oFx.ward;
    events.push({ side: 'opponent', kind: 'ward', amount: oFx.ward });
  }
  if (pFx.heal > 0) {
    const healed = Math.min(MAX_HP - state.player.hp, pFx.heal);
    state.player.hp += healed;
    if (healed > 0) events.push({ side: 'player', kind: 'heal', amount: healed });
  }
  if (oFx.heal > 0) {
    const healed = Math.min(MAX_HP - state.opponent.hp, oFx.heal);
    state.opponent.hp += healed;
    if (healed > 0) events.push({ side: 'opponent', kind: 'heal', amount: healed });
  }
  if (pFx.burn > 0) {
    const res = applyDamage(state.opponent, pFx.burn, true);
    state.score += pFx.burn * 35;
    events.push({ side: 'opponent', kind: 'damage', amount: res.hpLost, label: 'BURN' });
  }
  if (oFx.burn > 0) {
    const res = applyDamage(state.player, oFx.burn, true);
    events.push({ side: 'player', kind: 'damage', amount: res.hpLost, label: 'BURN' });
  }
  if (pFx.drain > 0) {
    const res = applyDamage(state.opponent, pFx.drain, true);
    const healed = Math.min(MAX_HP - state.player.hp, res.hpLost);
    state.player.hp += healed;
    state.score += pFx.drain * 40;
    events.push({ side: 'opponent', kind: 'damage', amount: res.hpLost, label: 'DRAIN' });
    if (healed > 0) events.push({ side: 'player', kind: 'heal', amount: healed });
  }
  if (oFx.drain > 0) {
    const res = applyDamage(state.player, oFx.drain, true);
    const healed = Math.min(MAX_HP - state.opponent.hp, res.hpLost);
    state.opponent.hp += healed;
    events.push({ side: 'player', kind: 'damage', amount: res.hpLost, label: 'DRAIN' });
    if (healed > 0) events.push({ side: 'opponent', kind: 'heal', amount: healed });
  }
  if (pFx.bonusMana > 0) state.player.bonusMana += pFx.bonusMana;
  if (oFx.bonusMana > 0) state.opponent.bonusMana += oFx.bonusMana;

  // 连携评分奖励
  const comboCount =
    boardEval.player.tempoCount +
    boardEval.player.surges.length +
    (boardEval.player.fullCourt ? 1 : 0);
  if (comboCount > state.bestCombo) state.bestCombo = comboCount;
  state.score += comboCount * 75;

  return events;
}

/** 结算单条战线的交锋胜负与得分 */
export function resolveLaneClash(state, boardEval, laneIndex, random) {
  const lane = boardEval.lanes[laneIndex];
  const result = {
    laneIndex,
    winner: 'tie',
    damage: 0,
    hpLost: 0,
    wardBlocked: 0,
    pierce: false,
  };

  if (lane.diff > 0) {
    result.winner = 'player';
    result.damage = lane.diff;
    result.pierce = lane.playerPierce;
    const hit = applyDamage(state.opponent, lane.diff, lane.playerPierce);
    result.hpLost = hit.hpLost;
    result.wardBlocked = hit.wardBlocked;
    state.clashesWon += 1;
    state.score += 100 + lane.diff * 50 + lane.playerCounters * 60;
  } else if (lane.diff < 0) {
    result.winner = 'opponent';
    result.damage = -lane.diff;
    result.pierce = lane.oppPierce;
    const hit = applyDamage(state.player, -lane.diff, lane.oppPierce);
    result.hpLost = hit.hpLost;
    result.wardBlocked = hit.wardBlocked;
  }

  // 若此战线打完胜负已分，立即标记阶段
  if (state.opponent.hp <= 0) {
    state.phase = 'win';
    state.score += 500 + state.player.hp * 25;
  } else if (state.player.hp <= 0) {
    state.phase = 'loss';
  }

  // 额外抽牌（Echo 等效果）在全部线结算后于 cleanupTurn 执行，这里保持只读 random 预留
  void random;
  return result;
}

/**
 * 回合收尾：将本回合场上牌移入弃牌堆，重置临时护盾，检查极限回合或进入下一回合。
 */
export function cleanupTurn(state, boardEval, random) {
  for (let l = 0; l < LANE_COUNT; l += 1) {
    state.player.discard.push(...state.player.lanes[l].splice(0));
    state.opponent.discard.push(...state.opponent.lanes[l].splice(0));
  }
  state.playOrder.length = 0;
  state.player.ward = 0;
  state.opponent.ward = 0;

  if (state.opponent.hp <= 0) {
    state.phase = 'win';
    return;
  }
  if (state.player.hp <= 0) {
    state.phase = 'loss';
    return;
  }

  // 回合额外抽牌（如 Mist Courier）
  if (boardEval.player.effects.draw > 0) {
    drawCards(state.player, boardEval.player.effects.draw, random, true);
  }
  if (boardEval.opponent.effects.draw > 0) {
    drawCards(state.opponent, boardEval.opponent.effects.draw, random, true);
  }
}

/** 开启新回合：递增回合数、刷新法力上限、补满手牌 */
export function startNextTurn(state, random) {
  state.turn += 1;
  state.phase = 'planning';
  state.selectedHandIndex = -1;

  const baseMax = Math.min(MAX_MANA, BASE_MANA + state.turn);
  state.player.maxMana = baseMax + state.player.bonusMana;
  state.player.mana = state.player.maxMana;
  state.player.bonusMana = 0;

  state.opponent.maxMana = baseMax + state.opponent.bonusMana;
  state.opponent.mana = state.opponent.maxMana;
  state.opponent.bonusMana = 0;

  const playerDrawn = drawCards(state.player, HAND_LIMIT, random, false);
  const oppDrawn = drawCards(state.opponent, HAND_LIMIT, random, false);
  return { playerDrawn, oppDrawn };
}
