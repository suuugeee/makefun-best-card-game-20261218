// 游戏主入口与状态机协调器：驱动发牌翻面动画、三线交锋依次结算、本地战绩持久化与截图模式

import { FIELD, LANE_COUNT, LAYOUT, STEP, STORAGE_KEY, SUITS } from './config.js';
import { createRandom } from './random.js';
import {
  applyPreClashEffects,
  cleanupTurn,
  createMatchState,
  evaluateBoard,
  playPlayerCard,
  resolveLaneClash,
  startNextTurn,
  undoPlayerCard,
} from './rules.js';
import { planOpponentPlays } from './opponent.js';
import { createAudio } from './audio.js';
import { createAnimator } from './anim.js';
import { createInput } from './input.js';
import {
  createRenderer,
  getLaneCardLayout,
  getPlayerHandCardLayout,
  SCREEN_LOSS,
  SCREEN_PLAY,
  SCREEN_TITLE,
  SCREEN_WIN,
} from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');

const random = createRandom(seed);
const renderer = createRenderer(canvas);
const animator = createAnimator();
const audio = createAudio();
const input = createInput(canvas, renderer.toFieldCoords);

function loadStats() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        bestScore: Number(parsed.bestScore) || 0,
        wins: Number(parsed.wins) || 0,
      };
    }
  } catch {
    // 隐私窗口下禁用存储时使用单次会话默认值
  }
  return { bestScore: 0, wins: 0 };
}

function saveStats(stats) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // 忽略本地存储写入异常
  }
}

function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

/** 同步所有场上与手牌卡牌到其目标动画姿态 */
function syncCardTargets(state, ui) {
  const total = state.player.hand.length;
  for (let i = 0; i < total; i += 1) {
    const card = state.player.hand[i];
    const layout = getPlayerHandCardLayout(i, total, state.selectedHandIndex, ui.hoveredHandIndex);
    animator.tweenCard(card.uid, {
      x: layout.cx,
      y: layout.cy,
      scale: layout.scale,
      rot: layout.rot,
      flip: 1,
    });
  }

  for (let l = 0; l < LANE_COUNT; l += 1) {
    const oppCards = state.opponent.lanes[l];
    for (let i = 0; i < oppCards.length; i += 1) {
      const layout = getLaneCardLayout(l, i, oppCards.length, true);
      animator.tweenCard(oppCards[i].uid, {
        x: layout.cx,
        y: layout.cy,
        scale: 1,
        rot: 0,
        flip: 1,
      });
    }

    const pCards = state.player.lanes[l];
    for (let i = 0; i < pCards.length; i += 1) {
      const layout = getLaneCardLayout(l, i, pCards.length, false);
      animator.tweenCard(pCards[i].uid, {
        x: layout.cx,
        y: layout.cy,
        scale: 1,
        rot: 0,
        flip: 1,
      });
    }
  }
}

/** 运行截图直出模式 */
function runShotMode(shotName) {
  const staged = stageShot(shotName, random, animator);
  const ui = {
    difficulty: staged.state.difficulty,
    showHelp: false,
    hoveredHandIndex: -1,
    hoveredLane: -1,
    hoveredPlacedUid: null,
    hoveredButton: null,
    draggingHandIndex: -1,
    dragX: 0,
    dragY: 0,
    dragOverLane: -1,
    activeClashLane: staged.activeClashLane,
  };
  syncCardTargets(staged.state, ui);
  animator.snapAll();

  let painted = 0;
  function paint() {
    renderer.draw(staged.state, staged.screen, animator, ui, staged.stats, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** 运行可交互完整游戏主循环 */
function runLiveGame() {
  let screen = SCREEN_TITLE;
  let stats = loadStats();
  let state = createMatchState(random, 'archivist');
  let clashTimeline = null;

  const ui = {
    difficulty: 'archivist',
    showHelp: false,
    hoveredHandIndex: -1,
    hoveredLane: -1,
    hoveredPlacedUid: null,
    hoveredButton: null,
    draggingHandIndex: -1,
    dragX: 0,
    dragY: 0,
    dragOverLane: -1,
    activeClashLane: -1,
  };

  /** 开启一局新对局并启动发牌动画 */
  function beginNewMatch() {
    state = createMatchState(random, ui.difficulty);
    screen = SCREEN_PLAY;
    clashTimeline = null;
    ui.activeClashLane = -1;
    beginTurnWithAnimations();
    announce(`Duel started on ${ui.difficulty}. Turn 1.`);
  }

  /** 进入下一回合：发牌翻面动画 + Vespera 明牌布阵 */
  function beginTurnWithAnimations() {
    const { playerDrawn } = startNextTurn(state, random);
    // 先让新抽入手牌从牌库背面飞入并逐张翻转
    const deckOriginX = LAYOUT.playerHud.x + LAYOUT.playerHud.w - 30;
    const deckOriginY = LAYOUT.playerHud.y + 120;
    const total = state.player.hand.length;
    playerDrawn.forEach((card, idx) => {
      const handIdx = state.player.hand.indexOf(card);
      const target = getPlayerHandCardLayout(handIdx, total, -1, -1);
      animator.spawnCardFrom(
        card.uid,
        deckOriginX,
        deckOriginY,
        0,
        { x: target.cx, y: target.cy, scale: 1, rot: target.rot, flip: 1 },
        { duration: 0.42, delay: idx * 0.08 }
      );
      audio.playDeal(idx * 0.08);
    });

    // Vespera 明牌预告出牌（从顶部牌库滑入对应战线）
    const oppPlayed = planOpponentPlays(state, random);
    oppPlayed.forEach((step, idx) => {
      const oppLaneCards = state.opponent.lanes[step.laneIndex];
      const slotIdx = oppLaneCards.indexOf(step.card);
      const target = getLaneCardLayout(step.laneIndex, slotIdx, oppLaneCards.length, true);
      animator.spawnCardFrom(
        step.card.uid,
        FIELD.width / 2,
        66,
        0,
        { x: target.cx, y: target.cy, scale: 1, rot: 0, flip: 1 },
        { duration: 0.38, delay: 0.14 + idx * 0.1 }
      );
    });

    state.lastPreview = evaluateBoard(state);
  }

  /** 玩家把牌放入战线时播放回弹吸附与克制火花 */
  function executePlayCard(handIndex, laneIndex) {
    const res = playPlayerCard(state, handIndex, laneIndex);
    if (!res.ok) {
      animator.floatText(FIELD.width / 2, 468, res.reason, '#fb7185', 0.9);
      return;
    }
    const laneCards = state.player.lanes[laneIndex];
    const slotIdx = laneCards.indexOf(res.card);
    const target = getLaneCardLayout(laneIndex, slotIdx, laneCards.length, false);
    const laneInfo = state.lastPreview.lanes[laneIndex];
    const countered = laneInfo.playerCounters > 0;

    animator.tweenCard(res.card.uid, { x: target.cx, y: target.cy, scale: 1, rot: 0, flip: 1 }, { duration: 0.22 });
    animator.burst(target.cx, target.cy, countered ? '#34d399' : SUITS[res.card.suit].color, countered ? 22 : 12, 160);
    if (countered) {
      animator.floatText(target.cx, target.cy - 44, 'COUNTER +2!', '#6ee7b7', 0.95);
    }
    audio.playSnap(countered);
    announce(`Deployed ${res.card.name} to lane ${laneIndex + 1}.`);
  }

  /** 启动逐线动画交锋结算 */
  function startClashSequence() {
    if (state.phase !== 'planning') return;
    state.phase = 'clashing';
    state.selectedHandIndex = -1;
    const boardEval = evaluateBoard(state);
    state.lastPreview = boardEval;
    const fxEvents = applyPreClashEffects(state, boardEval);
    for (const ev of fxEvents) {
      const y = ev.side === 'player' ? 540 : 74;
      const x = ev.side === 'player' ? 148 : 174;
      const color = ev.kind === 'ward' ? '#60a5fa' : ev.kind === 'heal' ? '#34d399' : '#fb7185';
      const prefix = ev.kind === 'damage' ? `-${ev.amount} ${ev.label || ''}` : `+${ev.amount} ${ev.kind.toUpperCase()}`;
      animator.floatText(x, y, prefix.trim(), color, 0.95);
    }

    if (state.opponent.hp <= 0 || state.player.hp <= 0) {
      finishMatch();
      return;
    }

    clashTimeline = {
      boardEval,
      nextLane: 0,
      timer: 0.16,
    };
  }

  function finishMatch() {
    clashTimeline = null;
    ui.activeClashLane = -1;
    if (state.opponent.hp <= 0) {
      state.phase = 'win';
      screen = SCREEN_WIN;
      stats.wins += 1;
      stats.bestScore = Math.max(stats.bestScore, state.score);
      saveStats(stats);
      animator.confetti(FIELD.width, FIELD.height, 84, 0);
      audio.playVictory();
      announce(`Victory! Final score ${state.score}.`);
    } else {
      state.phase = 'loss';
      screen = SCREEN_LOSS;
      stats.bestScore = Math.max(stats.bestScore, state.score);
      saveStats(stats);
      audio.playDefeat();
      announce(`Defeat. Final score ${state.score}.`);
    }
  }

  function stepClash(dt) {
    if (!clashTimeline) return;
    clashTimeline.timer -= dt;
    if (clashTimeline.timer > 0) return;

    const l = clashTimeline.nextLane;
    if (l >= LANE_COUNT) {
      ui.activeClashLane = -1;
      cleanupTurn(state, clashTimeline.boardEval, random);
      clashTimeline = null;
      if (state.phase === 'win' || state.phase === 'loss') {
        finishMatch();
      } else {
        beginTurnWithAnimations();
      }
      return;
    }

    ui.activeClashLane = l;
    // 战线内双方卡牌前冲撞击表现
    for (const c of state.player.lanes[l]) {
      const pose = animator.cardPoses.get(c.uid);
      if (pose) pose.lungeY = -20;
    }
    for (const c of state.opponent.lanes[l]) {
      const pose = animator.cardPoses.get(c.uid);
      if (pose) pose.lungeY = 20;
    }

    const res = resolveLaneClash(state, clashTimeline.boardEval, l, random);
    const L = LAYOUT.lanes;
    const laneCenterX = L.startX + l * (L.w + L.gap) + L.w / 2;
    const midY = L.dividerY + 12;

    if (res.winner === 'player') {
      animator.burst(laneCenterX, midY, '#34d399', 22, 200);
      animator.floatText(laneCenterX, midY - 12, `-${res.damage} FOE`, '#6ee7b7', 1.08);
      animator.shake(6, 0.16);
      audio.playClash(true);
    } else if (res.winner === 'opponent') {
      animator.burst(laneCenterX, midY, '#fb7185', 22, 200);
      animator.floatText(laneCenterX, midY + 12, `-${res.damage} YOU`, '#fb7185', 1.08);
      animator.shake(7, 0.18);
      audio.playClash(false);
    } else {
      animator.floatText(laneCenterX, midY, 'TIE', '#94a3b8', 0.85);
    }

    if (state.phase === 'win' || state.phase === 'loss') {
      finishMatch();
      return;
    }

    clashTimeline.nextLane += 1;
    clashTimeline.timer = 0.44;
  }

  function handleAction(action) {
    if (action.type === 'toggleHelp') {
      ui.showHelp = !ui.showHelp;
      return;
    }
    if (action.type === 'escape') {
      if (ui.showHelp) ui.showHelp = false;
      else state.selectedHandIndex = -1;
      return;
    }
    if (action.type === 'toggleMute') {
      audio.toggleMute();
      return;
    }
    if (ui.showHelp) return;

    if (action.type === 'setDifficulty' && screen === SCREEN_TITLE) {
      ui.difficulty = action.difficulty;
      audio.playSelect();
      return;
    }
    if (action.type === 'startMatch') {
      beginNewMatch();
      return;
    }
    if (action.type === 'goTitle') {
      screen = SCREEN_TITLE;
      return;
    }
    if (action.type === 'confirm') {
      if (screen === SCREEN_TITLE || screen === SCREEN_WIN || screen === SCREEN_LOSS) beginNewMatch();
      else if (screen === SCREEN_PLAY && state.phase === 'planning') startClashSequence();
      return;
    }

    if (screen !== SCREEN_PLAY || state.phase !== 'planning') return;

    if (action.type === 'selectHand') {
      if (action.handIndex >= 0 && action.handIndex < state.player.hand.length) {
        state.selectedHandIndex = state.selectedHandIndex === action.handIndex ? -1 : action.handIndex;
        audio.playSelect();
      }
    } else if (action.type === 'cycleHand') {
      const len = state.player.hand.length;
      if (len > 0) {
        state.selectedHandIndex =
          state.selectedHandIndex < 0 ? 0 : (state.selectedHandIndex + action.dir + len) % len;
        audio.playSelect();
      }
    } else if (action.type === 'playCard') {
      executePlayCard(action.handIndex, action.laneIndex);
    } else if (action.type === 'clickLane') {
      if (state.selectedHandIndex >= 0) {
        executePlayCard(state.selectedHandIndex, action.laneIndex);
      }
    } else if (action.type === 'undo') {
      const res = undoPlayerCard(state);
      if (res.ok) audio.playUndo();
    } else if (action.type === 'undoCard') {
      const res = undoPlayerCard(state, action.uid);
      if (res.ok) audio.playUndo();
    } else if (action.type === 'resolve') {
      startClashSequence();
    }
  }

  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const hover = input.getHover();
    ui.hoveredHandIndex = hover.hoveredHandIndex;
    ui.hoveredLane = hover.hoveredLane;
    ui.hoveredPlacedUid = hover.hoveredPlacedUid;
    ui.hoveredButton = hover.hoveredButton;
    ui.draggingHandIndex = hover.isDragging ? hover.draggingHandIndex : -1;
    ui.dragX = hover.dragX;
    ui.dragY = hover.dragY;
    ui.dragOverLane = hover.dragOverLane;

    for (const action of input.takeActions()) {
      handleAction(action);
    }

    while (accumulator >= STEP) {
      stepClash(STEP);
      if (screen === SCREEN_PLAY) syncCardTargets(state, ui);
      animator.update(STEP);
      accumulator -= STEP;
    }

    const regions = renderer.draw(state, screen, animator, ui, stats, audio.isMuted());
    input.setRegions(regions);
  }

  announce('Four Lanterns. Press Space or click Begin Duel to start.');
  requestAnimationFrame(frame);
}

if (shot) runShotMode(shot);
else runLiveGame();
