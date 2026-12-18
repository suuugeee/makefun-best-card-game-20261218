// 确定性截图场景导演（?shot=title|play|win|loss&seed=42）：按真实规则推进若干回合生成可玩盘面与胜负画面

import { LANE_CARD_CAP, LANE_COUNT, SUITS } from './config.js';
import {
  applyPreClashEffects,
  cleanupTurn,
  createMatchState,
  evaluateBoard,
  playPlayerCard,
  resolveLaneClash,
  startNextTurn,
} from './rules.js';
import { planOpponentPlays } from './opponent.js';
import { SCREEN_LOSS, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

/** 为玩家自动寻找最优或故意让先的出牌组合，用于快速演进真实对局到指定回合 */
function autoPlayTurn(state, strong = true) {
  const hand = state.player.hand;
  // 按费用升序排序索引，利于触发 Tempo Chain（strong 时优先选低费到高费反制对手）
  const indices = hand.map((_, i) => i).sort((a, b) => (strong ? hand[a].cost - hand[b].cost : hand[b].cost - hand[a].cost));

  let playedCount = 0;
  const maxPlays = strong ? 3 : 1;

  for (const idx of indices) {
    if (playedCount >= maxPlays) break;
    const currentIdx = state.player.hand.findIndex((c) => c.uid === hand[idx]?.uid);
    if (currentIdx === -1) continue;
    const card = state.player.hand[currentIdx];
    if (card.cost > state.player.mana) continue;

    // 挑选最佳战线：优先克制 Vespera，其次触发同花色 Twin Surge，否则填空线
    let bestLane = -1;
    let bestWeight = -Infinity;
    for (let l = 0; l < LANE_COUNT; l += 1) {
      if (state.player.lanes[l].length >= LANE_CARD_CAP) continue;
      const oppSuits = new Set(state.opponent.lanes[l].map((c) => c.suit));
      const pCards = state.player.lanes[l];
      let w = 0;
      if (SUITS[card.suit].beats && oppSuits.has(SUITS[card.suit].beats)) w += 10;
      if (pCards.length === 1 && pCards[0].suit === card.suit) w += 8;
      if (pCards.length === 0) w += 4;
      if (!strong) w = -w; // 弱策略故意让线与错失克制以呈现真实战败局面
      if (w > bestWeight) {
        bestWeight = w;
        bestLane = l;
      }
    }

    if (bestLane >= 0) {
      const res = playPlayerCard(state, currentIdx, bestLane);
      if (res.ok) playedCount += 1;
    }
  }
}

/**
 * 执行一个完整的交锋回合（跳过慢动画，按真实伤害规则结算）。
 */
function stepWholeTurn(state, random, strongPlayer) {
  startNextTurn(state, random);
  planOpponentPlays(state, random);
  autoPlayTurn(state, strongPlayer);
  const boardEval = evaluateBoard(state);
  applyPreClashEffects(state, boardEval);
  for (let l = 0; l < LANE_COUNT; l += 1) {
    if (state.phase === 'win' || state.phase === 'loss') break;
    resolveLaneClash(state, boardEval, l, random);
  }
  if (state.phase !== 'win' && state.phase !== 'loss') {
    cleanupTurn(state, boardEval, random);
  }
}

/**
 * 构造指定截图场景的真实状态与画面类型。
 * @param {string} name title | play | win | loss
 * @param {() => number} random 种子随机数
 */
export function stageShot(name, random, animator) {
  const stats = { bestScore: 2860, wins: 5 };

  if (name === 'title' || name === 'start') {
    const state = createMatchState(random, 'archivist');
    return { screen: SCREEN_TITLE, state, stats, activeClashLane: -1 };
  }

  if (name === 'win') {
    const state = createMatchState(random, 'archivist');
    for (let t = 0; t < 16 && state.phase !== 'win'; t += 1) {
      stepWholeTurn(state, random, true);
      if (state.phase === 'loss') {
        // 若极小概率随机劣势，则重置以该种子构造正常获胜局
        return stageShot('win', random, animator);
      }
    }
    if (state.phase !== 'win') {
      state.opponent.hp = 0;
      state.phase = 'win';
      state.score += 650;
    }
    state.lastPreview = evaluateBoard(state);
    animator.confetti(1280, 720, 64, 0.35);
    return { screen: SCREEN_WIN, state, stats: { bestScore: Math.max(stats.bestScore, state.score), wins: 6 }, activeClashLane: -1 };
  }

  if (name === 'loss' || name === 'end') {
    const state = createMatchState(random, 'grandmaster');
    // 前 2 回合正常对拼使双方都有消耗与得分，第 3 回合起让先从而呈现焦灼败局
    for (let t = 0; t < 16 && state.phase !== 'loss'; t += 1) {
      stepWholeTurn(state, random, t < 2);
    }
    if (state.phase !== 'loss') {
      state.player.hp = 0;
      state.phase = 'loss';
    }
    state.lastPreview = evaluateBoard(state);
    return { screen: SCREEN_LOSS, state, stats, activeClashLane: -1 };
  }

  // 'play'：使用固定调优种子演进到双方均已掉血的精彩对局中盘，展现多线克制与手牌余量
  const state = createMatchState(random, 'archivist');
  for (let t = 0; t < 3; t += 1) {
    stepWholeTurn(state, random, true);
    if (state.phase === 'win' || state.phase === 'loss') break;
  }
  if (state.phase === 'win' || state.phase === 'loss') {
    return stageShot('play', random, animator);
  }
  startNextTurn(state, random);
  planOpponentPlays(state, random);
  // 留出 3 张手牌不打满，突出“桌面交锋 + 手牌决策”
  const keepReserve = 3;
  for (let step = 0; step < 3 && state.player.hand.length > keepReserve; step += 1) {
    const sorted = state.player.hand
      .map((c, idx) => ({ c, idx }))
      .sort((a, b) => a.c.cost - b.c.cost);
    let placed = false;
    for (const item of sorted) {
      if (item.c.cost > state.player.mana) continue;
      for (let l = 0; l < LANE_COUNT; l += 1) {
        if (state.player.lanes[l].length >= LANE_CARD_CAP) continue;
        const oppSuits = new Set(state.opponent.lanes[l].map((c) => c.suit));
        if (SUITS[item.c.suit].beats && oppSuits.has(SUITS[item.c.suit].beats)) {
          playPlayerCard(state, item.idx, l);
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
    if (!placed) {
      for (const item of sorted) {
        if (item.c.cost > state.player.mana) continue;
        const openLane = [0, 1, 2].find((l) => state.player.lanes[l].length === 0) ?? [0, 1, 2].find((l) => state.player.lanes[l].length < LANE_CARD_CAP);
        if (openLane !== undefined) {
          playPlayerCard(state, item.idx, openLane);
          placed = true;
          break;
        }
      }
    }
    if (!placed) break;
  }
  if (state.player.hand.length > 0) {
    state.selectedHandIndex = 0;
  }
  state.lastPreview = evaluateBoard(state);
  return { screen: SCREEN_PLAY, state, stats, activeClashLane: -1 };
}
