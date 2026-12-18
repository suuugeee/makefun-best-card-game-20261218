// 桌面卡牌渲染器：绘制木纹/绒布牌桌、矢量元素花色符号、缩略图级清晰牌面、三线战区与四大界面

import {
  DIFFICULTIES,
  FIELD,
  FONT,
  HAND_LIMIT,
  LANE_CARD_CAP,
  LANE_COUNT,
  LANE_NAMES,
  LAYOUT,
  MAX_HP,
  PALETTE,
  SERIF,
  SUITS,
} from './config.js';
import { SHOWCASE_CARDS } from './cards.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSS = 'loss';

/** 绘制圆角矩形路径 */
function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * 绘制四种完全不同几何轮廓的矢量元素花色徽记，确保在缩略图尺寸下无需文字即可分辨。
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} suitId ember | grove | tide | aether
 */
export function drawSuitSymbol(ctx, suitId, cx, cy, r, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = Math.max(1, r * 0.09);

  if (suitId === 'ember') {
    // 锐利双舌火焰菱形
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.55, -r * 0.35, r * 0.92, r * 0.1, r * 0.58, r * 0.68);
    ctx.bezierCurveTo(r * 0.32, r * 0.98, 0, r * 0.96, 0, r * 0.96);
    ctx.bezierCurveTo(-r * 0.48, r * 0.96, -r * 0.85, r * 0.5, -r * 0.62, -r * 0.02);
    ctx.bezierCurveTo(-r * 0.4, -r * 0.3, -r * 0.22, -r * 0.15, -r * 0.18, -r * 0.48);
    ctx.bezierCurveTo(-r * 0.14, -r * 0.72, -r * 0.05, -r * 0.88, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 内芯亮焰
    ctx.fillStyle = 'rgba(255, 240, 200, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.2);
    ctx.quadraticCurveTo(r * 0.35, r * 0.35, 0, r * 0.72);
    ctx.quadraticCurveTo(-r * 0.35, r * 0.35, 0, -r * 0.2);
    ctx.fill();
  } else if (suitId === 'grove') {
    // 三叶森冠盾徽
    const offsets = [
      { x: 0, y: -r * 0.42, rad: r * 0.42 },
      { x: -r * 0.4, y: r * 0.18, rad: r * 0.4 },
      { x: r * 0.4, y: r * 0.18, rad: r * 0.4 },
    ];
    ctx.beginPath();
    for (const leaf of offsets) {
      ctx.moveTo(leaf.x + leaf.rad, leaf.y);
      ctx.arc(leaf.x, leaf.y, leaf.rad, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();
    // 叶脉枝干
    ctx.strokeStyle = 'rgba(13, 30, 24, 0.75)';
    ctx.lineWidth = Math.max(1.5, r * 0.14);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.22);
    ctx.lineTo(0, r * 0.92);
    ctx.moveTo(0, r * 0.28);
    ctx.lineTo(-r * 0.32, r * 0.08);
    ctx.moveTo(0, r * 0.28);
    ctx.lineTo(r * 0.32, r * 0.08);
    ctx.stroke();
  } else if (suitId === 'tide') {
    // 潮汐浪滴新月
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.96);
    ctx.bezierCurveTo(r * 0.78, -r * 0.18, r * 0.88, r * 0.52, r * 0.36, r * 0.84);
    ctx.bezierCurveTo(0, r * 1.02, -r * 0.68, r * 0.88, -r * 0.78, r * 0.28);
    ctx.bezierCurveTo(-r * 0.84, -r * 0.18, -r * 0.32, -r * 0.58, 0, -r * 0.96);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 浪花月牙高光
    ctx.strokeStyle = 'rgba(224, 247, 255, 0.82)';
    ctx.lineWidth = Math.max(1.5, r * 0.13);
    ctx.beginPath();
    ctx.arc(-r * 0.06, r * 0.24, r * 0.4, Math.PI * 0.25, Math.PI * 1.1);
    ctx.stroke();
  } else {
    // 以太四角星芒
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const ang = (i * Math.PI) / 4 - Math.PI / 2;
      const rad = i % 2 === 0 ? r * 0.98 : r * 0.34;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** 计算玩家手牌第 i 张的目标中心坐标与倾角 */
export function getPlayerHandCardLayout(index, total, selectedIndex, hoveredIndex) {
  const { centerX, y, cardW, cardH, gap } = LAYOUT.playerHand;
  const count = Math.max(1, total);
  const stepX = Math.min(cardW + gap, (750 - cardW) / Math.max(1, count - 1) || cardW + gap);
  const totalSpan = (count - 1) * stepX;
  const startX = centerX - totalSpan / 2;
  const offsetFromMid = index - (count - 1) / 2;
  const isSelected = index === selectedIndex;
  const isHovered = index === hoveredIndex;
  const arcY = Math.abs(offsetFromMid) * Math.abs(offsetFromMid) * 3.5;
  const liftY = isSelected ? -26 : isHovered ? -14 : 0;

  return {
    cx: startX + index * stepX,
    cy: y + cardH / 2 + arcY + liftY + 6,
    w: cardW,
    h: cardH,
    rot: isSelected || isHovered ? 0 : offsetFromMid * 0.035,
    scale: isSelected ? 1.07 : isHovered ? 1.035 : 1,
  };
}

/** 计算战线上单张卡牌的位置（支持 1 张居中或 2 张并排） */
export function getLaneCardLayout(laneIndex, slotIndex, totalInSlot, isOpponent) {
  const lanes = LAYOUT.lanes;
  const laneX = lanes.startX + laneIndex * (lanes.w + lanes.gap);
  const cardW = lanes.cardW;
  const cardH = lanes.cardH;
  const spacing = totalInSlot > 1 ? cardW + 14 : 0;
  const centerX = laneX + lanes.w / 2 + (totalInSlot === 1 ? 0 : (slotIndex - 0.5) * spacing);
  const topY = isOpponent ? lanes.oppCardY : lanes.playerCardY;
  return {
    cx: centerX,
    cy: topY + cardH / 2,
    w: cardW,
    h: cardH,
    rot: 0,
    scale: 1,
  };
}

/** 绘制华丽灯笼纹章牌背（用于对手手牌与发牌翻转前半段） */
function drawCardBack(ctx, w, h, highlighted = false) {
  const x = -w / 2;
  const y = -h / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;
  roundRectPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = PALETTE.cardBack;
  ctx.fill();
  ctx.restore();

  roundRectPath(ctx, x, y, w, h, 10);
  ctx.strokeStyle = highlighted ? PALETTE.brassBright : PALETTE.brass;
  ctx.lineWidth = highlighted ? 2.5 : 1.8;
  ctx.stroke();

  // 内框几何星纹
  const pad = Math.max(6, w * 0.08);
  roundRectPath(ctx, x + pad, y + pad, w - pad * 2, h - pad * 2, 6);
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.42)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 中心四灯菱徽
  ctx.save();
  ctx.strokeStyle = 'rgba(246, 213, 122, 0.65)';
  ctx.fillStyle = 'rgba(212, 168, 83, 0.2)';
  ctx.lineWidth = 1.4;
  const r = Math.min(w, h) * 0.24;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.72, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.72, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawSuitSymbol(ctx, 'aether', 0, 0, r * 0.48, PALETTE.brassBright);
  ctx.restore();
}

/**
 * 绘制正面牌面：高对比费用晶体、战力徽章、居中大号花色符号、牌名与精简效果条。
 * 同时适配手牌大尺寸（142x204）与战线紧凑尺寸（118x122）。
 */
function drawCardFace(ctx, card, w, h, opts = {}) {
  const x = -w / 2;
  const y = -h / 2;
  const suit = SUITS[card.suit];
  const compact = w < 130;
  const effectivePower = opts.effectivePower ?? card.power;
  const buffed = effectivePower > card.power;
  const activeBorder = opts.selected
    ? '#fde68a'
    : opts.countered
      ? '#34d399'
      : opts.hovered
        ? PALETTE.brassBright
        : suit.border;

  // 1. 外阴影与牌底渐变
  ctx.save();
  ctx.shadowColor = opts.selected ? 'rgba(251, 191, 36, 0.5)' : 'rgba(0,0,0,0.62)';
  ctx.shadowBlur = opts.selected ? 18 : 11;
  ctx.shadowOffsetY = 6;
  roundRectPath(ctx, x, y, w, h, compact ? 9 : 12);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, suit.bg);
  grad.addColorStop(0.52, PALETTE.cardFace);
  grad.addColorStop(1, '#0d1318');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  // 2. 牌框描边（未够费用置暗提示）
  roundRectPath(ctx, x, y, w, h, compact ? 9 : 12);
  ctx.strokeStyle = activeBorder;
  ctx.lineWidth = opts.selected || opts.countered ? 3 : 1.8;
  ctx.stroke();

  if (opts.unaffordable) {
    roundRectPath(ctx, x, y, w, h, compact ? 9 : 12);
    ctx.fillStyle = 'rgba(6, 10, 14, 0.42)';
    ctx.fill();
  }

  // 3. 顶部费用宝石（左上）与战力盾徽（右上）
  const gemR = compact ? 13 : 15;
  const gemX = x + gemR + 6;
  const gemY = y + gemR + 6;
  ctx.save();
  ctx.fillStyle = opts.unaffordable ? '#475569' : '#f59e0b';
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(gemX, gemY, gemR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.font = `900 ${compact ? 15 : 17}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(card.cost), gemX, gemY + 0.5);
  ctx.restore();

  // 战力角标（右上）
  const pwrW = compact ? 34 : 38;
  const pwrH = compact ? 24 : 28;
  const pwrX = x + w - pwrW - 6;
  const pwrY = y + 6;
  roundRectPath(ctx, pwrX, pwrY, pwrW, pwrH, 7);
  ctx.fillStyle = buffed ? '#065f46' : '#1e293b';
  ctx.fill();
  ctx.strokeStyle = buffed ? '#34d399' : suit.border;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = buffed ? '#6ee7b7' : '#ffffff';
  ctx.font = `900 ${compact ? 15 : 18}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(effectivePower), pwrX + pwrW / 2, pwrY + pwrH / 2 + 0.5);

  // 4. 牌面插画框与大号花色符号
  const artY = y + (compact ? 35 : 42);
  const artH = compact ? 42 : 76;
  const artPad = compact ? 8 : 10;
  roundRectPath(ctx, x + artPad, artY, w - artPad * 2, artH, 7);
  ctx.fillStyle = 'rgba(7, 12, 16, 0.68)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 微弱花色背景光晕
  const glowGrad = ctx.createRadialGradient(0, artY + artH / 2, 2, 0, artY + artH / 2, artH * 0.65);
  glowGrad.addColorStop(0, suit.glow);
  glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(x + artPad, artY, w - artPad * 2, artH);

  drawSuitSymbol(ctx, card.suit, 0, artY + artH / 2, compact ? 15 : 25, suit.color);

  // 若在战线上触发了克制或升费连携，叠加上标微章
  if (opts.tagText) {
    const tagW = w - 16;
    roundRectPath(ctx, -tagW / 2, artY - 8, tagW, 16, 4);
    ctx.fillStyle = '#065f46';
    ctx.fill();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ecfdf5';
    ctx.font = `800 10px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.tagText, 0, artY);
  }

  // 5. 牌名与效果说明区
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 ${compact ? 11.5 : 13.5}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(card.name, 0, artY + artH + (compact ? 14 : 19));

  if (!compact) {
    // 花色 + 关键词标签行
    ctx.fillStyle = suit.border;
    ctx.font = `700 10.5px ${FONT}`;
    ctx.fillText(`${suit.name.toUpperCase()} · ${card.keyword.toUpperCase()}`, 0, artY + artH + 37);
  }

  // 底部效果胶囊
  const effH = compact ? 19 : 26;
  const effY = y + h - effH - 7;
  roundRectPath(ctx, x + 8, effY, w - 16, effH, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = `700 ${compact ? 10 : 12}px ${FONT}`;
  ctx.fillText(card.effectText, 0, effY + effH / 2 + 0.5);
}

/** 按动画姿态渲染单张卡牌（支持 3D 翻转缩放与俯仰偏移） */
function renderCardWithPose(ctx, card, pose, w, h, opts = {}) {
  const flip = pose ? pose.flip : 1;
  const flipScaleX = Math.max(0.06, Math.abs(flip * 2 - 1));
  const cx = pose ? pose.x : opts.fallbackX;
  const cy = (pose ? pose.y : opts.fallbackY) + (pose ? pose.lungeY : 0);
  const scale = pose ? pose.scale : opts.scale ?? 1;
  const rot = pose ? pose.rot : opts.rot ?? 0;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(scale * flipScaleX, scale);
  if (flip < 0.5) {
    drawCardBack(ctx, w, h, opts.selected);
  } else {
    drawCardFace(ctx, card, w, h, opts);
  }
  ctx.restore();
}

/** 绘制带图标与进度条的生命/护盾/法力面板 */
function drawFighterHud(ctx, rect, fighter, title, isOpponent, statsText) {
  ctx.save();
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = isOpponent ? 'rgba(244, 63, 94, 0.45)' : 'rgba(52, 211, 153, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const pad = 14;
  // 阵营标题
  ctx.fillStyle = isOpponent ? '#fda4af' : '#6ee7b7';
  ctx.font = `800 14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(title, rect.x + pad, rect.y + 11);

  // 生命条
  const barX = rect.x + pad;
  const barY = rect.y + 34;
  const barW = rect.w - pad * 2;
  const barH = 22;
  roundRectPath(ctx, barX, barY, barW, barH, 6);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  const hpRatio = Math.max(0, Math.min(1, fighter.hp / MAX_HP));
  if (hpRatio > 0) {
    roundRectPath(ctx, barX, barY, Math.max(12, barW * hpRatio), barH, 6);
    ctx.fillStyle = isOpponent ? '#e11d48' : '#10b981';
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`HP  ${fighter.hp} / ${MAX_HP}`, barX + barW / 2, barY + barH / 2 + 0.5);

  // 护盾与法力珠行
  const rowY = rect.y + 68;
  ctx.textAlign = 'left';
  // Ward 胶囊
  roundRectPath(ctx, barX, rowY, 96, 26, 6);
  ctx.fillStyle = fighter.ward > 0 ? 'rgba(59, 130, 246, 0.25)' : 'rgba(30, 41, 59, 0.8)';
  ctx.fill();
  ctx.strokeStyle = fighter.ward > 0 ? '#60a5fa' : 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = fighter.ward > 0 ? '#93c5fd' : PALETTE.muted;
  ctx.font = `800 13px ${FONT}`;
  ctx.fillText(`WARD  ${fighter.ward}`, barX + 12, rowY + 13.5);

  // Mana 文本与水晶
  const manaX = barX + 108;
  ctx.fillStyle = PALETTE.mana;
  ctx.font = `800 13px ${FONT}`;
  ctx.fillText(`MANA ${fighter.mana}/${fighter.maxMana}`, manaX, rowY + 13.5);

  // 底部附加信息（牌库余量 / 分数等）
  if (!isOpponent) {
    // 为玩家面板绘制法力水晶点与牌库统计
    const gemStartY = rect.y + 108;
    for (let m = 0; m < fighter.maxMana; m += 1) {
      const gx = barX + 10 + m * 24;
      ctx.beginPath();
      ctx.arc(gx, gemStartY + 8, 8, 0, Math.PI * 2);
      ctx.fillStyle = m < fighter.mana ? '#fbbf24' : '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#fcd34d';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 12.5px ${FONT}`;
    ctx.fillText(`Deck: ${fighter.deck.length}   Discard: ${fighter.discard.length}`, barX, rect.y + 142);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `800 17px ${FONT}`;
    ctx.fillText(statsText, barX, rect.y + 178);
  } else {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 11.5px ${FONT}`;
    ctx.fillText(statsText, barX, rect.y + 102);
  }
  ctx.restore();
}

/** 创建渲染器与交互命中区域计算器 */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** 将屏幕像素坐标映射为 1280x720 逻辑桌台坐标 */
  function toFieldCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    const px = (clientX - rect.left) * ratio;
    const py = (clientY - rect.top) * ratio;
    return {
      x: (px - view.x) / view.scale,
      y: (py - view.y) / view.scale,
    };
  }

  /** 绘制暗绿绒布与铜饰桌面背景 */
  function drawTableBackdrop() {
    const grad = ctx.createRadialGradient(FIELD.width / 2, FIELD.height * 0.48, 80, FIELD.width / 2, FIELD.height / 2, 760);
    grad.addColorStop(0, PALETTE.feltInner);
    grad.addColorStop(0.7, PALETTE.feltOuter);
    grad.addColorStop(1, '#070e0d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // 铜线外框与内框纹理
    roundRectPath(ctx, 10, 10, FIELD.width - 20, FIELD.height - 20, 16);
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();

    roundRectPath(ctx, 18, 18, FIELD.width - 36, FIELD.height - 36, 12);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  /** 绘制胶囊按钮并返回其矩形 */
  function drawButton(rect, label, opts = {}) {
    const { active = false, primary = false, disabled = false, fontSize = 14 } = opts;
    ctx.save();
    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 9);
    if (disabled) {
      ctx.fillStyle = '#1e293b';
    } else if (primary) {
      const g = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
      g.addColorStop(0, active ? '#fbbf24' : '#d97706');
      g.addColorStop(1, active ? '#d97706' : '#92400e');
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = active ? 'rgba(212, 168, 83, 0.26)' : 'rgba(15, 23, 30, 0.88)';
    }
    ctx.fill();

    ctx.strokeStyle = disabled ? '#334155' : primary ? '#fde68a' : active ? PALETTE.brassBright : PALETTE.brassDim;
    ctx.lineWidth = primary ? 2 : 1.4;
    ctx.stroke();

    ctx.fillStyle = disabled ? '#64748b' : primary ? '#111827' : PALETTE.text;
    ctx.font = `800 ${fontSize}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 0.5);
    ctx.restore();
    return rect;
  }

  /** 绘制三条核心战线、对战预告条与双边卡牌 */
  function drawLanes(state, boardEval, animator, ui) {
    const L = LAYOUT.lanes;
    const regions = { lanes: [], placedCards: [] };
    const selectedCard =
      state.selectedHandIndex >= 0 ? state.player.hand[state.selectedHandIndex] : null;
    const canPlace = state.phase === 'planning' && selectedCard && selectedCard.cost <= state.player.mana;

    for (let l = 0; l < LANE_COUNT; l += 1) {
      const lx = L.startX + l * (L.w + L.gap);
      const laneRect = { x: lx, y: L.y, w: L.w, h: L.h, laneIndex: l };
      regions.lanes.push(laneRect);

      const laneOpen = state.player.lanes[l].length < LANE_CARD_CAP;
      const isLaneHot = canPlace && laneOpen && (ui.hoveredLane === l || ui.dragOverLane === l);
      const isClashing = ui.activeClashLane === l;

      ctx.save();
      roundRectPath(ctx, lx, L.y, L.w, L.h, 12);
      ctx.fillStyle = isClashing
        ? 'rgba(251, 191, 36, 0.14)'
        : isLaneHot
          ? 'rgba(52, 211, 153, 0.14)'
          : PALETTE.laneBg;
      ctx.fill();
      ctx.strokeStyle = isClashing
        ? '#fde68a'
        : isLaneHot
          ? '#34d399'
          : canPlace && laneOpen
            ? 'rgba(246, 213, 122, 0.55)'
            : PALETTE.laneBorder;
      ctx.lineWidth = isClashing || isLaneHot ? 2.5 : 1.5;
      ctx.stroke();

      // 战线标题与实时净战力预告
      const laneInfo = boardEval.lanes[l];
      ctx.fillStyle = PALETTE.brassBright;
      ctx.font = `800 12.5px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(LANE_NAMES[l], lx + 12, L.y + 16);

      // 右侧战力对比角标
      const diff = laneInfo.diff;
      const badgeText =
        diff > 0 ? `YOU +${diff}` : diff < 0 ? `FOE +${-diff}` : `${laneInfo.playerPower} vs ${laneInfo.oppPower}`;
      const badgeColor = diff > 0 ? '#065f46' : diff < 0 ? '#881337' : '#1e293b';
      const badgeStroke = diff > 0 ? '#34d399' : diff < 0 ? '#fb7185' : '#475569';
      roundRectPath(ctx, lx + L.w - 92, L.y + 5, 80, 22, 6);
      ctx.fillStyle = badgeColor;
      ctx.fill();
      ctx.strokeStyle = badgeStroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 11.5px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(badgeText, lx + L.w - 52, L.y + 16.5);

      // 空槽位引导线
      if (state.opponent.lanes[l].length === 0) {
        roundRectPath(ctx, lx + (L.w - L.cardW) / 2, L.oppCardY, L.cardW, L.cardH, 9);
        ctx.strokeStyle = 'rgba(255,255,255,0.09)';
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(159, 176, 186, 0.38)';
        ctx.font = `700 11px ${FONT}`;
        ctx.fillText('No Threat', lx + L.w / 2, L.oppCardY + L.cardH / 2);
      }

      if (state.player.lanes[l].length === 0) {
        roundRectPath(ctx, lx + (L.w - L.cardW) / 2, L.playerCardY, L.cardW, L.cardH, 9);
        ctx.strokeStyle = canPlace ? 'rgba(52, 211, 153, 0.55)' : 'rgba(255,255,255,0.12)';
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = canPlace ? '#6ee7b7' : 'rgba(159, 176, 186, 0.48)';
        ctx.font = `700 11.5px ${FONT}`;
        ctx.fillText(canPlace ? 'Click to Deploy' : 'Empty Slot', lx + L.w / 2, L.playerCardY + L.cardH / 2);
      }

      // 中央交锋分界条（显示克制优势与同花共鸣）
      roundRectPath(ctx, lx + 12, L.dividerY, L.w - 24, 24, 6);
      ctx.fillStyle = 'rgba(10, 17, 22, 0.86)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 168, 83, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();

      let midMsg = `FOE ${laneInfo.oppPower}   ⚔   YOU ${laneInfo.playerPower}`;
      let midColor = PALETTE.muted;
      if (laneInfo.playerCounters > 0) {
        midMsg = `★ COUNTER +${laneInfo.playerCounters * 2}  •  YOU ${laneInfo.playerPower} vs ${laneInfo.oppPower}`;
        midColor = '#6ee7b7';
      } else if (laneInfo.playerTwin) {
        midMsg = `✦ TWIN SURGE  •  YOU ${laneInfo.playerPower} vs ${laneInfo.oppPower}`;
        midColor = '#fde68a';
      }
      ctx.fillStyle = midColor;
      ctx.font = `800 11.5px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(midMsg, lx + L.w / 2, L.dividerY + 12.5);
      ctx.restore();

      // 绘制对手战线卡牌
      const oppCards = state.opponent.lanes[l];
      const oppEvalCards = boardEval.opponent.lanes[l].cards;
      for (let i = 0; i < oppCards.length; i += 1) {
        const c = oppCards[i];
        const info = oppEvalCards[i];
        const layout = getLaneCardLayout(l, i, oppCards.length, true);
        const pose = animator.cardPoses.get(c.uid);
        renderCardWithPose(ctx, c, pose, layout.w, layout.h, {
          fallbackX: layout.cx,
          fallbackY: layout.cy,
          effectivePower: info ? info.effectivePower : c.power,
          countered: info && info.counterBonus > 0,
          tagText: info && info.counterBonus > 0 ? 'FOE COUNTER' : null,
        });
      }

      // 绘制玩家战线卡牌并记录可撤回点击区
      const pCards = state.player.lanes[l];
      const pEvalCards = boardEval.player.lanes[l].cards;
      for (let i = 0; i < pCards.length; i += 1) {
        const c = pCards[i];
        const info = pEvalCards[i];
        const layout = getLaneCardLayout(l, i, pCards.length, false);
        const pose = animator.cardPoses.get(c.uid);
        const tags = [];
        if (info && info.counterBonus > 0) tags.push('COUNTER +2');
        if (info && info.tempoBonus > 0) tags.push('TEMPO +2');
        if (info && info.twinBonus > 0) tags.push('TWIN +1');

        renderCardWithPose(ctx, c, pose, layout.w, layout.h, {
          fallbackX: layout.cx,
          fallbackY: layout.cy,
          effectivePower: info ? info.effectivePower : c.power,
          countered: info && (info.counterBonus > 0 || info.tempoBonus > 0),
          hovered: ui.hoveredPlacedUid === c.uid,
          tagText: tags[0] ?? null,
        });

        regions.placedCards.push({
          uid: c.uid,
          x: layout.cx - layout.w / 2,
          y: layout.cy - layout.h / 2,
          w: layout.w,
          h: layout.h,
        });
      }
    }
    return regions;
  }

  /** 绘制右侧连携战术摘要栏与“结算/撤回”主操作按钮 */
  function drawSideRail(state, boardEval, ui) {
    const rail = LAYOUT.sideRail;
    ctx.save();
    roundRectPath(ctx, rail.x, rail.y, rail.w, rail.h, 12);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.laneBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const cx = rail.x + rail.w / 2;
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `800 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('TACTICAL SYNERGY', cx, rail.y + 12);

    // 克制三角图例（清晰分隔图标与箭头，避免任何重叠）
    const triY = rail.y + 38;
    roundRectPath(ctx, rail.x + 12, triY, rail.w - 24, 54, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fill();
    const iconY = triY + 17;
    drawSuitSymbol(ctx, 'ember', rail.x + 30, iconY, 8.5, SUITS.ember.color);
    drawSuitSymbol(ctx, 'grove', rail.x + 80, iconY, 8.5, SUITS.grove.color);
    drawSuitSymbol(ctx, 'tide', rail.x + 130, iconY, 8.5, SUITS.tide.color);
    drawSuitSymbol(ctx, 'ember', rail.x + 178, iconY, 8.5, SUITS.ember.color);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `800 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('>', rail.x + 55, iconY + 0.5);
    ctx.fillText('>', rail.x + 105, iconY + 0.5);
    ctx.fillText('>', rail.x + 154, iconY + 0.5);
    ctx.fillStyle = '#fde68a';
    ctx.font = `700 10.5px ${FONT}`;
    ctx.fillText('✦ Aether buffs  •  Ascend Cost +2', cx, triY + 41);

    // 实时已激活的连携触发列表
    let listY = rail.y + 104;
    ctx.textAlign = 'left';
    const triggers = [];
    if (boardEval.player.tempoCount > 0) {
      triggers.push({ label: `Tempo Chain x${boardEval.player.tempoCount} (+${boardEval.player.tempoCount * 2})`, color: '#6ee7b7' });
    }
    for (const s of boardEval.player.surges) {
      triggers.push({ label: s.label, color: SUITS[s.suit].border });
    }
    if (boardEval.player.fullCourt) {
      triggers.push({ label: 'Full Court: +1 All Lanes', color: '#fde68a' });
    }
    const pCounters = boardEval.lanes.reduce((acc, l) => acc + l.playerCounters, 0);
    if (pCounters > 0) {
      triggers.push({ label: `Suit Counter x${pCounters} (+${pCounters * 2})`, color: '#34d399' });
    }

    if (triggers.length === 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 11.5px ${FONT}`;
      ctx.fillText('• Match suit for Twin Surge', rail.x + 14, listY);
      ctx.fillText('• Play Cost 1→2→3 for Tempo', rail.x + 14, listY + 19);
      ctx.fillText('• Counter foe suit for +2', rail.x + 14, listY + 38);
    } else {
      for (const item of triggers.slice(0, 4)) {
        ctx.fillStyle = item.color;
        ctx.font = `700 11.5px ${FONT}`;
        ctx.fillText(`✓ ${item.label}`, rail.x + 14, listY);
        listY += 19;
      }
    }

    // 预计对 Vespera 造成的总伤害预告
    const dmg = boardEval.projectedNetDamage + boardEval.player.effects.burn + boardEval.player.effects.drain;
    ctx.textAlign = 'center';
    ctx.fillStyle = dmg > 0 ? '#6ee7b7' : PALETTE.muted;
    ctx.font = `800 13px ${FONT}`;
    ctx.fillText(`Projected Output: ${dmg} DMG`, cx, rail.y + 186);
    ctx.restore();

    const undoBtn = drawButton(LAYOUT.undoBtn, 'UNDO [Z]', {
      disabled: state.phase !== 'planning' || state.playOrder.length === 0,
      active: ui.hoveredButton === 'undo',
      fontSize: 13,
    });
    const resolveBtn = drawButton(LAYOUT.resolveBtn, state.phase === 'clashing' ? 'CLASHING...' : 'RESOLVE CLASH', {
      primary: true,
      disabled: state.phase !== 'planning',
      active: ui.hoveredButton === 'resolve',
      fontSize: 14,
    });

    return { undoBtn, resolveBtn };
  }

  /** 绘制顶部对手手牌背影与右上角快捷菜单 */
  function drawTopBar(state, audioMuted, ui) {
    // 1. 对手 HUD
    drawFighterHud(
      ctx,
      LAYOUT.oppHud,
      state.opponent,
      `VESPERA · ${state.difficulty.toUpperCase()}`,
      true,
      `Hand: ${state.opponent.hand.length}  |  Deck: ${state.opponent.deck.length}  |  Turn ${state.turn}`
    );

    // 2. 对手手牌牌背
    const oh = LAYOUT.oppHand;
    const count = state.opponent.hand.length;
    const span = (count - 1) * (oh.cardW + oh.gap);
    const startX = oh.centerX - span / 2;
    for (let i = 0; i < count; i += 1) {
      const cx = startX + i * (oh.cardW + oh.gap);
      const offset = i - (count - 1) / 2;
      ctx.save();
      ctx.translate(cx, oh.y + oh.cardH / 2 + Math.abs(offset) * 2);
      ctx.rotate(offset * 0.04);
      drawCardBack(ctx, oh.cardW, oh.cardH, false);
      ctx.restore();
    }

    // 3. 右上控制栏
    const tc = LAYOUT.topControls;
    ctx.save();
    roundRectPath(ctx, tc.x, tc.y, tc.w, tc.h, 12);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.laneBorder;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `800 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`FOUR LANTERNS  •  TURN ${state.turn}`, tc.x + tc.w / 2, tc.y + 12);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 11.5px ${FONT}`;
    ctx.fillText('1-5 Card  •  Q/W/E Lane  •  Space Clash', tc.x + tc.w / 2, tc.y + 34);
    ctx.restore();

    const btnY = tc.y + 62;
    const rulesBtn = drawButton({ x: tc.x + 12, y: btnY, w: 82, h: 38 }, 'Rules [H]', {
      active: ui.hoveredButton === 'rules',
      fontSize: 12.5,
    });
    const muteBtn = drawButton({ x: tc.x + 102, y: btnY, w: 82, h: 38 }, audioMuted ? 'Sound Off' : 'Sound On', {
      active: ui.hoveredButton === 'mute',
      fontSize: 12.5,
    });
    const resetBtn = drawButton({ x: tc.x + 192, y: btnY, w: 82, h: 38 }, 'Reset [R]', {
      active: ui.hoveredButton === 'reset',
      fontSize: 12.5,
    });
    return { rulesBtn, muteBtn, resetBtn };
  }

  /** 绘制底部玩家面板与扇形手牌 */
  function drawPlayerZone(state, animator, ui) {
    drawFighterHud(
      ctx,
      LAYOUT.playerHud,
      state.player,
      'YOU · LANTERN KEEPER',
      false,
      `Score: ${state.score.toLocaleString('en-US')}`
    );

    const handRegions = [];
    const total = state.player.hand.length;
    for (let i = 0; i < total; i += 1) {
      if (ui.draggingHandIndex === i) continue; // 正在拖拽中的牌稍后置于最顶层绘制
      const card = state.player.hand[i];
      const layout = getPlayerHandCardLayout(i, total, state.selectedHandIndex, ui.hoveredHandIndex);
      const pose = animator.cardPoses.get(card.uid);
      renderCardWithPose(ctx, card, pose, layout.w, layout.h, {
        fallbackX: layout.cx,
        fallbackY: layout.cy,
        scale: layout.scale,
        rot: layout.rot,
        selected: i === state.selectedHandIndex,
        hovered: i === ui.hoveredHandIndex,
        unaffordable: card.cost > state.player.mana,
      });
      handRegions.push({
        handIndex: i,
        x: layout.cx - (layout.w * layout.scale) / 2,
        y: layout.cy - (layout.h * layout.scale) / 2,
        w: layout.w * layout.scale,
        h: layout.h * layout.scale,
      });
    }

    // 拖拽手牌置于最顶层
    if (ui.draggingHandIndex >= 0 && ui.draggingHandIndex < total) {
      const card = state.player.hand[ui.draggingHandIndex];
      ctx.save();
      ctx.translate(ui.dragX, ui.dragY);
      ctx.scale(1.08, 1.08);
      drawCardFace(ctx, card, LAYOUT.playerHand.cardW, LAYOUT.playerHand.cardH, {
        selected: true,
        unaffordable: card.cost > state.player.mana,
      });
      ctx.restore();
    }

    return handRegions;
  }

  /** 绘制粒子与漂浮数字 */
  function drawEffects(animator) {
    for (const p of animator.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const f of animator.floaters) {
      const alpha = Math.max(0, 1 - f.life / f.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${Math.round(22 * f.scale)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  /** 绘制标题主页：突出四花色代表卡、规则速览、难度选择与开始按钮 */
  function drawTitleScreen(difficultyId, stats, ui) {
    drawTableBackdrop();

    // 柔和顶部光晕
    const halo = ctx.createRadialGradient(FIELD.width / 2, 160, 20, FIELD.width / 2, 220, 520);
    halo.addColorStop(0, 'rgba(251, 191, 36, 0.16)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // 标题文字
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText('ORIGINAL TACTICAL DUEL CARD GAME', FIELD.width / 2, 62);

    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 58px ${SERIF}`;
    ctx.fillText('FOUR LANTERNS', FIELD.width / 2, 112);

    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText('Read Vespera’s telegraphed lanes  •  Counter suits  •  Chain ascending costs', FIELD.width / 2, 156);

    // 四张代表卡扇形陈列
    const cardW = 152;
    const cardH = 216;
    const centerY = 328;
    for (let i = 0; i < SHOWCASE_CARDS.length; i += 1) {
      const card = SHOWCASE_CARDS[i];
      const offset = i - 1.5;
      const cx = FIELD.width / 2 + offset * 176;
      const cy = centerY + Math.abs(offset) * 14;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(offset * 0.055);
      drawCardFace(ctx, card, cardW, cardH, {
        effectivePower: card.power,
        hovered: i === 1 || i === 2,
      });
      ctx.restore();
    }

    // 简明规则徽章条
    const stripW = 780;
    const stripX = (FIELD.width - stripW) / 2;
    const stripY = 470;
    roundRectPath(ctx, stripX, stripY, stripW, 44, 10);
    ctx.fillStyle = 'rgba(13, 21, 25, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(
      'Ember > Grove > Tide > Ember (+2 Counter)   |   Aether Amplifies   |   Ascend Cost (+2 Tempo)   |   Twin Suit Surge',
      FIELD.width / 2,
      stripY + 22.5
    );

    // 难度选择按钮
    const diffBtns = [];
    const diffW = 148;
    const diffGap = 14;
    const diffTotalW = DIFFICULTIES.length * diffW + (DIFFICULTIES.length - 1) * diffGap;
    const diffStartX = (FIELD.width - diffTotalW) / 2;
    for (let i = 0; i < DIFFICULTIES.length; i += 1) {
      const d = DIFFICULTIES[i];
      const rect = { x: diffStartX + i * (diffW + diffGap), y: 536, w: diffW, h: 38, id: d.id };
      drawButton(rect, d.label, {
        active: difficultyId === d.id || ui.hoveredButton === `diff-${d.id}`,
        primary: difficultyId === d.id,
        fontSize: 13.5,
      });
      diffBtns.push(rect);
    }

    // 主开始按钮与规则按钮
    const startBtn = drawButton({ x: FIELD.width / 2 - 200, y: 594, w: 260, h: 56 }, 'BEGIN DUEL  [Space]', {
      primary: true,
      active: ui.hoveredButton === 'titleStart',
      fontSize: 17,
    });
    const helpBtn = drawButton({ x: FIELD.width / 2 + 76, y: 594, w: 132, h: 56 }, 'RULES [H]', {
      active: ui.hoveredButton === 'titleHelp',
      fontSize: 14,
    });

    // 战绩记录角标
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText(`Best Score: ${stats.bestScore.toLocaleString('en-US')}   •   Victories: ${stats.wins}`, FIELD.width / 2, 682);

    return { startBtn, helpBtn, diffBtns };
  }

  /** 绘制胜利或战败结算覆层（保留底层真实对局牌面可见） */
  function drawEndOverlay(state, screen, stats, ui) {
    const isWin = screen === SCREEN_WIN;
    ctx.save();
    ctx.fillStyle = isWin ? 'rgba(6, 20, 16, 0.56)' : 'rgba(18, 8, 14, 0.64)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    const w = 590;
    const h = 368;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;

    roundRectPath(ctx, x, y, w, h, 18);
    ctx.fillStyle = 'rgba(12, 19, 24, 0.96)';
    ctx.fill();
    ctx.strokeStyle = isWin ? '#fbbf24' : '#fb7185';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isWin ? '#fde68a' : '#fda4af';
    ctx.font = `800 14px ${FONT}`;
    ctx.fillText(
      isWin ? 'LANTERN CROWN CLAIMED' : 'LANTERNS EXTINGUISHED',
      FIELD.width / 2,
      y + 42
    );

    ctx.fillStyle = isWin ? '#34d399' : '#fb7185';
    ctx.font = `700 50px ${SERIF}`;
    ctx.fillText(isWin ? 'VICTORY' : 'DEFEAT', FIELD.width / 2, y + 96);

    // 核心统计数据网格
    const rows = [
      ['Your Final HP', `${state.player.hp} / ${MAX_HP}`, 'Vespera HP', `${state.opponent.hp} / ${MAX_HP}`],
      ['Match Score', state.score.toLocaleString('en-US'), 'Best Score', stats.bestScore.toLocaleString('en-US')],
      ['Clashes Won', String(state.clashesWon), 'Turns Played', String(state.turn)],
    ];

    let ry = y + 150;
    for (const [l1, v1, l2, v2] of rows) {
      roundRectPath(ctx, x + 36, ry, 250, 36, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fill();
      roundRectPath(ctx, x + 304, ry, 250, 36, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `700 12.5px ${FONT}`;
      ctx.fillText(l1, x + 50, ry + 18);
      ctx.fillText(l2, x + 318, ry + 18);

      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.text;
      ctx.font = `800 14.5px ${FONT}`;
      ctx.fillText(v1, x + 272, ry + 18);
      ctx.fillText(v2, x + 540, ry + 18);
      ry += 44;
    }

    const playAgainBtn = drawButton(
      { x: FIELD.width / 2 - 204, y: y + 292, w: 214, h: 48 },
      isWin ? 'PLAY AGAIN [Space]' : 'REMATCH [Space]',
      { primary: true, active: ui.hoveredButton === 'endReplay', fontSize: 15 }
    );
    const titleBtn = drawButton(
      { x: FIELD.width / 2 + 24, y: y + 292, w: 180, h: 48 },
      'TITLE SCREEN',
      { active: ui.hoveredButton === 'endTitle', fontSize: 14 }
    );
    ctx.restore();
    return { playAgainBtn, titleBtn };
  }

  /** 绘制规则说明弹窗 */
  function drawHelpModal(ui) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 9, 13, 0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    const w = 740;
    const h = 480;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    roundRectPath(ctx, x, y, w, h, 16);
    ctx.fillStyle = PALETTE.panelSolid;
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `700 28px ${SERIF}`;
    ctx.fillText('HOW TO PLAY FOUR LANTERNS', FIELD.width / 2, y + 40);

    const items = [
      ['1. Read Vespera’s Lanes', 'At turn start, Vespera commits face-up cards to lanes. Counter her suits directly!'],
      ['2. Elemental Triangle', 'Ember beats Grove, Grove beats Tide, Tide beats Ember (+2 Power). Aether buffs allies.'],
      ['3. Multi-Way Combos', 'Twin Surge: 2 same-suit cards in one lane (+2 & suit bonus). Tempo: ascend Cost (1→2→3) for +2 each.'],
      ['4. Full Court & Ward', 'Place at least 1 card in all 3 lanes for +1 everywhere. Ward blocks lane damage (except Pierce).'],
      ['5. Controls', 'Click or press 1-5 to select card; click lane or Q/W/E to deploy; Z to undo; Space to Resolve Clash.'],
    ];

    let iy = y + 96;
    ctx.textAlign = 'left';
    for (const [head, body] of items) {
      ctx.fillStyle = '#6ee7b7';
      ctx.font = `800 15px ${FONT}`;
      ctx.fillText(head, x + 36, iy);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `600 13.5px ${FONT}`;
      ctx.fillText(body, x + 36, iy + 22);
      iy += 64;
    }

    const closeBtn = drawButton(
      { x: FIELD.width / 2 - 90, y: y + h - 64, w: 180, h: 42 },
      'CLOSE [H / Esc]',
      { primary: true, active: ui.hoveredButton === 'helpClose', fontSize: 14 }
    );
    ctx.restore();
    return { closeBtn };
  }

  /**
   * 渲染完整一帧，并返回所有交互命中区域供 input 模块使用。
   */
  function draw(state, screen, animator, ui, stats, audioMuted) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const shake = animator.getShakeOffset();
    ctx.setTransform(
      view.scale,
      0,
      0,
      view.scale,
      view.x + shake.dx * view.scale,
      view.y + shake.dy * view.scale
    );

    if (screen === SCREEN_TITLE) {
      const titleRegions = drawTitleScreen(ui.difficulty, stats, ui);
      const help = ui.showHelp ? drawHelpModal(ui) : null;
      return { screen, ...titleRegions, help };
    }

    drawTableBackdrop();
    const boardEval = state.lastPreview ?? {
      player: { lanes: [{ cards: [] }, { cards: [] }, { cards: [] }], tempoCount: 0, surges: [], fullCourt: false, effects: { burn: 0, drain: 0 } },
      opponent: { lanes: [{ cards: [] }, { cards: [] }, { cards: [] }] },
      lanes: [
        { diff: 0, playerPower: 0, oppPower: 0, playerCounters: 0, playerTwin: null },
        { diff: 0, playerPower: 0, oppPower: 0, playerCounters: 0, playerTwin: null },
        { diff: 0, playerPower: 0, oppPower: 0, playerCounters: 0, playerTwin: null },
      ],
      projectedNetDamage: 0,
    };

    const topRegions = drawTopBar(state, audioMuted, ui);
    const laneRegions = drawLanes(state, boardEval, animator, ui);
    const railRegions = drawSideRail(state, boardEval, ui);
    const handRegions = drawPlayerZone(state, animator, ui);

    drawEffects(animator);

    let endRegions = null;
    if (screen === SCREEN_WIN || screen === SCREEN_LOSS) {
      endRegions = drawEndOverlay(state, screen, stats, ui);
    }

    const help = ui.showHelp ? drawHelpModal(ui) : null;
    return {
      screen,
      ...topRegions,
      ...laneRegions,
      ...railRegions,
      handRegions,
      endRegions,
      help,
    };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toFieldCoords, HAND_LIMIT };
}
