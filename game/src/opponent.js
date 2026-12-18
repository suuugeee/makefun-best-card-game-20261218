// 对手 AI（Vespera）出牌规划：在预算内根据难度权衡花色配合、攻防倾向并提前明牌预告

import { DIFFICULTIES, LANE_CARD_CAP, LANE_COUNT, MAX_HP } from './config.js';
import { evaluateSide } from './rules.js';

/** 获取当前难度参数 */
function getDifficulty(id) {
  return DIFFICULTIES.find((d) => d.id === id) ?? DIFFICULTIES[1];
}

/**
 * 为 Vespera 规划本回合的明牌预告布阵。
 * 在玩家操作前落子 2-3 张牌至战线，使玩家可阅读其花色、费用与意图并做出反制。
 * @param {object} state 整局状态
 * @param {() => number} random 随机数函数
 * @returns {Array<{ card: object, laneIndex: number }>} 本回合对手打出的牌列表
 */
export function planOpponentPlays(state, random) {
  const opp = state.opponent;
  const diff = getDifficulty(state.difficulty);
  const lowHp = opp.hp <= MAX_HP * 0.45;
  const played = [];

  // 1. 枚举最多 3 张牌预算内的合法候选方案，按预期战力与当前局势评分择优
  const indices = opp.hand.map((_, idx) => idx);
  let bestScore = -Infinity;
  let bestPlan = [];

  // 为避免高组合爆炸，每回合手牌最多 5 张、最多选 2-3 张放入 3 条线，采样+贪心评估即可瞬间完成
  const maxPicks = Math.min(3, opp.hand.length);
  const trials = 48;

  for (let t = 0; t < trials; t += 1) {
    // 拷贝一份候选索引顺序
    const order = [...indices];
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }

    let manaLeft = opp.mana;
    const plan = [];
    const laneCounts = [0, 0, 0];

    for (const idx of order) {
      if (plan.length >= maxPicks) break;
      const card = opp.hand[idx];
      if (card.cost > manaLeft) continue;

      // 优先挑选未满线，并倾向把同花色放在一起触发 Twin Surge
      const openLanes = [0, 1, 2].filter((l) => laneCounts[l] < LANE_CARD_CAP);
      if (openLanes.length === 0) break;

      let chosenLane = openLanes[Math.floor(random() * openLanes.length)];
      if (random() < diff.counterBias) {
        const sameSuitLane = openLanes.find((l) =>
          plan.some((p) => p.laneIndex === l && opp.hand[p.handIndex].suit === card.suit)
        );
        if (sameSuitLane !== undefined) chosenLane = sameSuitLane;
      }

      manaLeft -= card.cost;
      laneCounts[chosenLane] += 1;
      plan.push({ handIndex: idx, laneIndex: chosenLane });
    }

    if (plan.length === 0) continue;

    // 临时应用方案以复用统一规则引擎评估战力与协同
    const tempSide = {
      lanes: [[], [], []],
    };
    for (const step of plan) tempSide.lanes[step.laneIndex].push(opp.hand[step.handIndex]);
    const evalRes = evaluateSide(tempSide, state.player, null);

    let score =
      evalRes.totalPower * 10 +
      evalRes.tempoCount * 14 +
      evalRes.surges.length * 16 +
      (evalRes.fullCourt ? 12 : 0) +
      evalRes.effects.burn * (lowHp ? 6 : 12) +
      evalRes.effects.ward * (lowHp ? 14 : 7) +
      evalRes.effects.heal * (lowHp ? 16 : 6) +
      evalRes.effects.draw * 9;

    // Apprentice 难度故意保留少量随机失误，Grandmaster 几乎总选最优布阵
    score = score * diff.aggro + random() * (1 - diff.counterBias) * 28;

    if (score > bestScore) {
      bestScore = score;
      bestPlan = plan;
    }
  }

  // 2. 按选中方案从高索引到低索引移除手牌并落位到对手战线
  const pickedSet = new Set(bestPlan.map((p) => p.handIndex));
  for (const step of bestPlan) {
    const card = opp.hand[step.handIndex];
    opp.mana -= card.cost;
    opp.lanes[step.laneIndex].push(card);
    played.push({ card, laneIndex: step.laneIndex });
  }
  opp.hand = opp.hand.filter((_, idx) => !pickedSet.has(idx));

  return played;
}
