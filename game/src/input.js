// 键鼠统一输入控制器：支持手牌悬停/点击/拖拽放牌、点击场上已放牌撤回、全键盘快捷键操作

/** 判断点 (x, y) 是否落在矩形内 */
function inRect(x, y, rect) {
  return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/**
 * 创建输入监听器，将浏览器键鼠事件转为语义化交互动作队列。
 * @param {HTMLCanvasElement} canvas 画布元素
 * @param {(clientX: number, clientY: number) => {x: number, y: number}} toFieldCoords 坐标映射函数
 */
export function createInput(canvas, toFieldCoords) {
  const queue = [];
  let regions = null;
  let hover = {
    x: -1,
    y: -1,
    hoveredHandIndex: -1,
    hoveredLane: -1,
    hoveredPlacedUid: null,
    hoveredButton: null,
    draggingHandIndex: -1,
    dragStartX: 0,
    dragStartY: 0,
    dragX: 0,
    dragY: 0,
    isDragging: false,
    dragOverLane: -1,
  };

  function updateHoverState(fx, fy) {
    hover.x = fx;
    hover.y = fy;
    hover.hoveredHandIndex = -1;
    hover.hoveredLane = -1;
    hover.hoveredPlacedUid = null;
    hover.hoveredButton = null;
    hover.dragOverLane = -1;

    if (!regions) return;

    if (regions.help) {
      if (inRect(fx, fy, regions.help.closeBtn)) hover.hoveredButton = 'helpClose';
      return;
    }

    if (regions.screen === 'title') {
      if (inRect(fx, fy, regions.startBtn)) hover.hoveredButton = 'titleStart';
      else if (inRect(fx, fy, regions.helpBtn)) hover.hoveredButton = 'titleHelp';
      else if (regions.diffBtns) {
        for (const btn of regions.diffBtns) {
          if (inRect(fx, fy, btn)) hover.hoveredButton = `diff-${btn.id}`;
        }
      }
      return;
    }

    if (regions.endRegions) {
      if (inRect(fx, fy, regions.endRegions.playAgainBtn)) hover.hoveredButton = 'endReplay';
      else if (inRect(fx, fy, regions.endRegions.titleBtn)) hover.hoveredButton = 'endTitle';
      return;
    }

    if (inRect(fx, fy, regions.resolveBtn)) hover.hoveredButton = 'resolve';
    else if (inRect(fx, fy, regions.undoBtn)) hover.hoveredButton = 'undo';
    else if (inRect(fx, fy, regions.rulesBtn)) hover.hoveredButton = 'rules';
    else if (inRect(fx, fy, regions.muteBtn)) hover.hoveredButton = 'mute';
    else if (inRect(fx, fy, regions.resetBtn)) hover.hoveredButton = 'reset';

    if (regions.handRegions) {
      // 从后往前检测（扇形叠放右侧牌在最上层）
      for (let i = regions.handRegions.length - 1; i >= 0; i -= 1) {
        const hr = regions.handRegions[i];
        if (inRect(fx, fy, hr)) {
          hover.hoveredHandIndex = hr.handIndex;
          break;
        }
      }
    }

    if (regions.placedCards) {
      for (const pc of regions.placedCards) {
        if (inRect(fx, fy, pc)) {
          hover.hoveredPlacedUid = pc.uid;
          break;
        }
      }
    }

    if (regions.lanes) {
      for (const lane of regions.lanes) {
        if (inRect(fx, fy, lane)) {
          hover.hoveredLane = lane.laneIndex;
          if (hover.isDragging) hover.dragOverLane = lane.laneIndex;
          break;
        }
      }
    }
  }

  canvas.addEventListener('pointermove', (event) => {
    const pt = toFieldCoords(event.clientX, event.clientY);
    if (hover.draggingHandIndex >= 0) {
      hover.dragX = pt.x;
      hover.dragY = pt.y;
      if (Math.hypot(pt.x - hover.dragStartX, pt.y - hover.dragStartY) > 10) {
        hover.isDragging = true;
      }
    }
    updateHoverState(pt.x, pt.y);
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button === 2) {
      queue.push({ type: 'undo' });
      return;
    }
    const pt = toFieldCoords(event.clientX, event.clientY);
    updateHoverState(pt.x, pt.y);

    if (regions?.help) {
      if (inRect(pt.x, pt.y, regions.help.closeBtn)) queue.push({ type: 'toggleHelp' });
      return;
    }

    if (regions?.screen === 'title') {
      if (inRect(pt.x, pt.y, regions.startBtn)) queue.push({ type: 'startMatch' });
      else if (inRect(pt.x, pt.y, regions.helpBtn)) queue.push({ type: 'toggleHelp' });
      else if (regions.diffBtns) {
        for (const btn of regions.diffBtns) {
          if (inRect(pt.x, pt.y, btn)) queue.push({ type: 'setDifficulty', difficulty: btn.id });
        }
      }
      return;
    }

    if (regions?.endRegions) {
      if (inRect(pt.x, pt.y, regions.endRegions.playAgainBtn)) queue.push({ type: 'startMatch' });
      else if (inRect(pt.x, pt.y, regions.endRegions.titleBtn)) queue.push({ type: 'goTitle' });
      return;
    }

    if (hover.hoveredButton === 'resolve') {
      queue.push({ type: 'resolve' });
      return;
    }
    if (hover.hoveredButton === 'undo') {
      queue.push({ type: 'undo' });
      return;
    }
    if (hover.hoveredButton === 'rules') {
      queue.push({ type: 'toggleHelp' });
      return;
    }
    if (hover.hoveredButton === 'mute') {
      queue.push({ type: 'toggleMute' });
      return;
    }
    if (hover.hoveredButton === 'reset') {
      queue.push({ type: 'startMatch' });
      return;
    }

    if (hover.hoveredHandIndex >= 0) {
      hover.draggingHandIndex = hover.hoveredHandIndex;
      hover.dragStartX = pt.x;
      hover.dragStartY = pt.y;
      hover.dragX = pt.x;
      hover.dragY = pt.y;
      hover.isDragging = false;
      return;
    }

    if (hover.hoveredPlacedUid) {
      queue.push({ type: 'undoCard', uid: hover.hoveredPlacedUid });
      return;
    }

    if (hover.hoveredLane >= 0) {
      queue.push({ type: 'clickLane', laneIndex: hover.hoveredLane });
    }
  });

  canvas.addEventListener('pointerup', (event) => {
    if (hover.draggingHandIndex < 0) return;
    const pt = toFieldCoords(event.clientX, event.clientY);
    updateHoverState(pt.x, pt.y);
    const draggedIdx = hover.draggingHandIndex;
    const wasDragged = hover.isDragging;
    const targetLane = hover.hoveredLane;

    hover.draggingHandIndex = -1;
    hover.isDragging = false;
    hover.dragOverLane = -1;

    if (wasDragged && targetLane >= 0) {
      queue.push({ type: 'playCard', handIndex: draggedIdx, laneIndex: targetLane });
    } else if (!wasDragged) {
      queue.push({ type: 'selectHand', handIndex: draggedIdx });
    }
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const code = event.code;
    if (code === 'KeyH') {
      queue.push({ type: 'toggleHelp' });
    } else if (code === 'Escape') {
      queue.push({ type: 'escape' });
    } else if (code === 'KeyM') {
      queue.push({ type: 'toggleMute' });
    } else if (code === 'KeyR') {
      queue.push({ type: 'startMatch' });
    } else if (code === 'KeyZ') {
      queue.push({ type: 'undo' });
    } else if (code === 'Space' || code === 'Enter') {
      queue.push({ type: 'confirm' });
    } else if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3' || code === 'Digit4' || code === 'Digit5') {
      queue.push({ type: 'selectHand', handIndex: Number(code.slice(5)) - 1 });
    } else if (code === 'KeyQ') {
      queue.push({ type: 'clickLane', laneIndex: 0 });
    } else if (code === 'KeyW') {
      queue.push({ type: 'clickLane', laneIndex: 1 });
    } else if (code === 'KeyE') {
      queue.push({ type: 'clickLane', laneIndex: 2 });
    } else if (code === 'ArrowLeft') {
      queue.push({ type: 'cycleHand', dir: -1 });
    } else if (code === 'ArrowRight') {
      queue.push({ type: 'cycleHand', dir: 1 });
    } else {
      return;
    }
    event.preventDefault();
  });

  return {
    setRegions(nextRegions) {
      regions = nextRegions;
    },
    getHover() {
      return hover;
    },
    takeActions() {
      return queue.splice(0);
    },
  };
}
