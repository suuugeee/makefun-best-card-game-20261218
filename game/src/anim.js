// 卡牌缓动插值（滑入、翻转、回弹吸附）、粒子爆发、浮动战报数值与镜头震动系统

/** 缓动函数：带有轻微过冲的弹性吸附 */
function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = t - 1;
  return 1 + c3 * x * x * x + c1 * x * x;
}

function easeOutCubic(t) {
  const x = 1 - t;
  return 1 - x * x * x;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * 创建动画管理器：维护每张卡牌的视觉坐标/翻转进度、粒子列表、浮动数字与屏幕震动。
 */
export function createAnimator() {
  const cardPoses = new Map();
  const particles = [];
  const floaters = [];
  let shakeTime = 0;
  let shakePower = 0;

  /** 获取或初始化某张卡牌的视觉姿态 */
  function ensurePose(uid, startX, startY, startFlip = 1) {
    if (!cardPoses.has(uid)) {
      cardPoses.set(uid, {
        x: startX,
        y: startY,
        fromX: startX,
        fromY: startY,
        toX: startX,
        toY: startY,
        scale: 1,
        fromScale: 1,
        toScale: 1,
        rot: 0,
        fromRot: 0,
        toRot: 0,
        flip: startFlip,
        fromFlip: startFlip,
        toFlip: startFlip,
        t: 1,
        duration: 0.25,
        delay: 0,
        lungeY: 0,
      });
    }
    return cardPoses.get(uid);
  }

  /** 为卡牌设置带延迟的目标姿态动画 */
  function tweenCard(uid, target, options = {}) {
    const pose = ensurePose(uid, target.x, target.y, target.flip ?? 1);
    const duration = options.duration ?? 0.26;
    const delay = options.delay ?? 0;
    const changed =
      Math.abs(pose.toX - target.x) > 0.5 ||
      Math.abs(pose.toY - target.y) > 0.5 ||
      Math.abs(pose.toScale - (target.scale ?? 1)) > 0.01 ||
      Math.abs(pose.toRot - (target.rot ?? 0)) > 0.005 ||
      Math.abs(pose.toFlip - (target.flip ?? 1)) > 0.01;
    if (!changed && pose.t >= 1) return;

    pose.fromX = pose.x;
    pose.fromY = pose.y;
    pose.fromScale = pose.scale;
    pose.fromRot = pose.rot;
    pose.fromFlip = pose.flip;

    pose.toX = target.x;
    pose.toY = target.y;
    pose.toScale = target.scale ?? 1;
    pose.toRot = target.rot ?? 0;
    pose.toFlip = target.flip ?? 1;
    pose.duration = Math.max(0.05, duration);
    pose.delay = Math.max(0, delay);
    pose.t = 0;
  }

  /** 立即把卡牌放到起点（例如牌库位背面朝上），再动画飞入手牌 */
  function spawnCardFrom(uid, startX, startY, startFlip, target, options = {}) {
    cardPoses.set(uid, {
      x: startX,
      y: startY,
      fromX: startX,
      fromY: startY,
      toX: target.x,
      toY: target.y,
      scale: 0.55,
      fromScale: 0.55,
      toScale: target.scale ?? 1,
      rot: -0.18,
      fromRot: -0.18,
      toRot: target.rot ?? 0,
      flip: startFlip,
      fromFlip: startFlip,
      toFlip: target.flip ?? 1,
      t: 0,
      duration: options.duration ?? 0.38,
      delay: options.delay ?? 0,
      lungeY: 0,
    });
  }

  /** 爆发粒子特效（用于落子吸盘光尘、克制火花、胜利彩纸） */
  function burst(x, y, color, count = 16, speed = 170, spread = Math.PI * 2, gravity = 240) {
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * spread;
      const mag = speed * (0.4 + Math.random() * 0.8);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag,
        size: 3 + Math.random() * 4.5,
        color,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        gravity,
      });
    }
  }

  /** 在屏幕上生成胜利礼花粒子（支持静态截图与动态庆祝） */
  function confetti(width, height, count = 56, preStep = 0) {
    const colors = ['#fbbf24', '#34d399', '#38bdf8', '#f87171', '#f5f2e9'];
    for (let i = 0; i < count; i += 1) {
      const p = {
        x: Math.random() * width,
        y: -20 + Math.random() * (height * 0.55),
        vx: (Math.random() - 0.5) * 140,
        vy: 60 + Math.random() * 140,
        size: 4 + Math.random() * 5,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 1.6 + Math.random() * 1.4,
        gravity: 95,
      };
      if (preStep > 0) {
        p.x += p.vx * preStep;
        p.y += p.vy * preStep;
        p.life += preStep * 0.5;
      }
      particles.push(p);
    }
  }

  /** 添加浮动战报数字（如 -6, +4 WARD, COUNTER!） */
  function floatText(x, y, text, color, scale = 1) {
    floaters.push({
      x,
      y,
      text,
      color,
      scale,
      life: 0,
      maxLife: 1.05,
    });
  }

  /** 触发短暂镜头震动 */
  function shake(power = 7, duration = 0.22) {
    shakePower = Math.max(shakePower, power);
    shakeTime = Math.max(shakeTime, duration);
  }

  /** 按时间步长推进全部动画、粒子与漂浮数字 */
  function update(dt) {
    for (const pose of cardPoses.values()) {
      if (pose.delay > 0) {
        pose.delay = Math.max(0, pose.delay - dt);
        continue;
      }
      if (pose.t < 1) {
        pose.t = Math.min(1, pose.t + dt / pose.duration);
        const eased = easeOutBack(pose.t);
        const smooth = easeOutCubic(pose.t);
        pose.x = lerp(pose.fromX, pose.toX, eased);
        pose.y = lerp(pose.fromY, pose.toY, eased);
        pose.scale = lerp(pose.fromScale, pose.toScale, eased);
        pose.rot = lerp(pose.fromRot, pose.toRot, smooth);
        pose.flip = lerp(pose.fromFlip, pose.toFlip, smooth);
      }
      if (Math.abs(pose.lungeY) > 0.1) {
        pose.lungeY *= Math.pow(0.01, dt);
      } else {
        pose.lungeY = 0;
      }
    }

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = floaters.length - 1; i >= 0; i -= 1) {
      const f = floaters[i];
      f.life += dt;
      if (f.life >= f.maxLife) {
        floaters.splice(i, 1);
        continue;
      }
      f.y -= 44 * dt;
    }

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      if (shakeTime === 0) shakePower = 0;
    }
  }

  /** 将全部卡牌动画瞬间完成，供静态截图直接获取稳定成片状态 */
  function snapAll() {
    for (const pose of cardPoses.values()) {
      pose.delay = 0;
      pose.t = 1;
      pose.x = pose.toX;
      pose.y = pose.toY;
      pose.scale = pose.toScale;
      pose.rot = pose.toRot;
      pose.flip = pose.toFlip;
      pose.lungeY = 0;
    }
  }

  function getShakeOffset() {
    if (shakeTime <= 0) return { dx: 0, dy: 0 };
    const mag = shakePower * (shakeTime / 0.22);
    return {
      dx: (Math.random() * 2 - 1) * mag,
      dy: (Math.random() * 2 - 1) * mag,
    };
  }

  return {
    cardPoses,
    particles,
    floaters,
    ensurePose,
    tweenCard,
    spawnCardFrom,
    burst,
    confetti,
    floatText,
    shake,
    update,
    snapAll,
    getShakeOffset,
  };
}
