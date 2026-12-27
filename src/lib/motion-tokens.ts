/**
 * ==============================================================================
 * Scholarly 论坛统一运动学令牌 (Motion Tokens)
 * 深度整合 Emil Kowalski 设计工程体系与 Apple 物理弹簧模型
 * ==============================================================================
 */

/**
 * 物理弹簧参数库 (Spring Configurations)
 * 适用于 Framer Motion, Motion (v11+) 以及可打断交互 (Interruptible Gestures)
 */
export const MOTION_SPRINGS = {
  /** 胶囊流体滑块 (Tabs, Segmented Controls, 浮动指示器) */
  fluidPill: {
    type: "spring" as const,
    stiffness: 450,
    damping: 35,
    mass: 0.8,
  },

  /** 弹窗与核心面板弹出 (Modal, Dialog, Card Expansion) */
  panelPop: {
    type: "spring" as const,
    stiffness: 380,
    damping: 28,
    mass: 1,
  },

  /** 按钮与按压触觉响应 (Tap Feedback) */
  hapticTap: {
    type: "spring" as const,
    stiffness: 600,
    damping: 30,
  },

  /** 抽屉与浮层滑动手势 (Sheet, Drawer, Drag-to-dismiss) */
  sheetGesture: {
    type: "spring" as const,
    damping: 32,
    stiffness: 320,
    mass: 0.85,
  },

  /** 边界阻尼回弹 (Rubber-banding / Boundary Damping) */
  boundaryDamp: {
    type: "spring" as const,
    stiffness: 260,
    damping: 22,
  },

  /** 3D 晶体翻转面板 (Duel 3D Crystal Arena Flip) */
  crystalFlip: {
    type: "spring" as const,
    stiffness: 260,
    damping: 28,
    mass: 0.9,
  },
} as const;

/**
 * 强劲三次贝塞尔曲线常数 (Strong Custom Cubic Bezier)
 * 拒绝浏览器默认弱缓动，为 UI 交互注入坚决且优雅的动态特征
 */
export const MOTION_EASINGS = {
  /** 强劲易出（UI 首选：入场起步极快，柔和沉降） */
  snappy: [0.23, 1, 0.32, 1] as const,

  /** 原位位置移动与形变（加减速自然过渡） */
  fluidInOut: [0.77, 0, 0.175, 1] as const,

  /** Apple iOS 抽屉展开曲线 (Ionic / WWDC Fluid) */
  drawer: [0.32, 0.72, 0, 1] as const,

  /** Apple 仿弹簧缓动 */
  appleSpringEase: [0.16, 1, 0.3, 1] as const,
} as const;

/**
 * 交互时间常量 (毫秒)
 * 规则：UI 交互尽量控制在 250ms 内，杜绝拖沓粘滞感
 */
export const MOTION_DURATIONS = {
  press: 0.14,
  morph: 0.16,
  popover: 0.18,
  modalEnter: 0.22,
  modalExit: 0.12,
  drawer: 0.32,
} as const;

/**
 * Emil Kowalski 速度阈值手势判断
 * 用户拖拽时即便位移未达临界线，只要瞬间速度超过阈值即可触发 Dismiss / 动作
 */
export function shouldDismissByVelocity(distance: number, elapsedTimeMs: number, minDistance = 60, velocityThreshold = 0.11): boolean {
  if (Math.abs(distance) >= minDistance) return true;
  if (elapsedTimeMs <= 0) return false;
  const velocity = Math.abs(distance) / elapsedTimeMs;
  return velocity > velocityThreshold;
}

/**
 * 120fps 物理漫射光斑光随鼠动
 * 直接写入当前 DOM 节点的 CSS 变量，完全跳过 React 状态重绘管道
 */
export function trackPointer120fps(e: React.MouseEvent<HTMLElement>) {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
  el.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
}

/**
 * SSR 安全的减弱动态效果检测
 * 用于 WAAPI 与原生指针交互的即时降级判断
 */
export function prefersReducedMotionNow(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * 渐进式软边界阻尼（源自 UI Moments interaction.mjs）
 * 拖拽超出边界时提供连续物理阻力而非生硬截断
 */
export function rubberBand(
  value: number,
  min: number,
  max: number,
  limit = 28
): number {
  const edge = Math.min(max, Math.max(min, value));
  const excess = (value - edge) * 0.35;
  return edge + excess / (1 + Math.abs(excess) / limit);
}

/**
 * 触控端轻触觉震动反馈（仅对 touch 指针生效）
 */
export function vibrateOnTouch(
  event?: { pointerType?: string } | null,
  durationMs = 10
): void {
  if (
    event?.pointerType === "touch" &&
    typeof navigator !== "undefined" &&
    typeof navigator.vibrate === "function"
  ) {
    navigator.vibrate(durationMs);
  }
}

export interface DampedSpringController {
  readonly value: number[];
  set: (next: number[]) => void;
  to: (target: number[], velocity?: number[]) => void;
  stop: () => void;
}

/**
 * 闭式阻尼谐振弹簧控制器（源自 UI Moments interaction.mjs）
 * 中断时完整保留当前视觉位置与瞬时速度，任意帧率下保持同一物理轨迹
 */
export function createDampedSpring(
  initial: number[],
  onPaint: (values: number[]) => void,
  isMotionEnabled: () => boolean = () => !prefersReducedMotionNow()
): DampedSpringController {
  let current = initial.slice();
  let frame = 0;

  const stop = () => {
    if (frame && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(frame);
    }
    frame = 0;
  };

  const set = (next: number[]) => {
    stop();
    current = next.slice();
    onPaint(current);
  };

  const to = (target: number[], velocity: number[] = []) => {
    stop();
    if (!isMotionEnabled() || typeof requestAnimationFrame !== "function") {
      set(target);
      return;
    }
    const from = current.slice();
    const start = performance.now();

    const tick = (now: number) => {
      const time = Math.max(0, now - start) / 1000;
      if (!isMotionEnabled() || time >= 0.48) {
        set(target);
        return;
      }
      const decay = Math.exp(-15 * time);
      const cos = Math.cos(13 * time);
      const sin = Math.sin(13 * time);
      current = target.map((end, index) => {
        const distance = (from[index] ?? end) - end;
        const rawSpeed = velocity[index] ?? 0;
        const speed = Math.min(1100, Math.max(-1100, rawSpeed));
        return end + decay * (distance * cos + ((speed + 15 * distance) / 13) * sin);
      });
      onPaint(current);
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
  };

  return {
    get value() {
      return current;
    },
    set,
    to,
    stop,
  };
}

export interface PointerDragEndInfo {
  released: boolean;
  vx: number;
  vy: number;
}

export interface BindPointerDragOptions {
  horizontal?: boolean;
  native?: boolean;
  start?: (event: PointerEvent) => boolean | void;
  move?: (event: PointerEvent) => void;
  end?: (event: Event, info: PointerDragEndInfo) => void;
}

/**
 * 统一指针拖拽绑定器（源自 UI Moments interaction.mjs）
 * - 触控端 7px 方向滞后判定，避免与页面纵向滚动冲突
 * - 自动 pointer capture、lostpointercapture 目标保护与 100ms 速度采样窗
 * - 返回清理函数，供 React useEffect 安全卸载
 */
export function bindPointerDrag(
  handle: HTMLElement,
  options: BindPointerDragOptions
): () => void {
  const { horizontal = false, native = false, start, move, end } = options;
  const view = handle.ownerDocument.defaultView;
  const doc = handle.ownerDocument;
  if (!view) return () => undefined;

  let active: AbortController | undefined;

  const onPointerDown = (event: PointerEvent) => {
    if (active || event.button !== 0 || !event.isPrimary || event.ctrlKey) return;
    const listeners = new AbortController();
    const opts = { signal: listeners.signal, capture: true };
    const origin = event;
    const pendingTouch = horizontal && event.pointerType === "touch" && !native;
    let started = false;
    const samples = [{ x: event.clientX, y: event.clientY, time: event.timeStamp }];
    active = listeners;

    const begin = () => {
      if (start?.(origin) === false) return false;
      started = true;
      handle.dataset.pointerActive = "";
      if (!native) {
        handle.focus({ preventScroll: true });
        handle.setPointerCapture(origin.pointerId);
      }
      return true;
    };

    const finish = (finishEvent: Event, released = false) => {
      if (active !== listeners) return;
      active = undefined;
      listeners.abort();
      if (!started) return;
      delete handle.dataset.pointerActive;
      if (!native && handle.hasPointerCapture(origin.pointerId)) {
        handle.releasePointerCapture(origin.pointerId);
      }
      const last = samples[samples.length - 1];
      const first = samples[0];
      const age = released ? finishEvent.timeStamp - last.time : Infinity;
      const seconds = Math.max(0.008, (last.time - first.time) / 1000);
      const weight = Math.max(0, 1 - age / 100);
      end?.(finishEvent, {
        released,
        vx: ((last.x - first.x) * weight) / seconds,
        vy: ((last.y - first.y) * weight) / seconds,
      });
    };

    if (!pendingTouch && !begin()) {
      finish(event);
      return;
    }
    if (!native && event.pointerType === "mouse") {
      event.preventDefault();
    }

    view.addEventListener(
      "pointermove",
      (moveEvent) => {
        if (moveEvent.pointerId !== origin.pointerId) return;
        if (moveEvent.pointerType === "mouse" && !(moveEvent.buttons & 1)) {
          finish(moveEvent);
          return;
        }
        if (!started) {
          const dx = Math.abs(moveEvent.clientX - origin.clientX);
          const dy = Math.abs(moveEvent.clientY - origin.clientY);
          if (dy >= 7 && dy >= dx) {
            finish(moveEvent);
            return;
          }
          if (dx < 7 || dx <= dy) return;
          if (!begin()) {
            finish(moveEvent);
            return;
          }
        }
        const point = {
          x: moveEvent.clientX,
          y: moveEvent.clientY,
          time: moveEvent.timeStamp,
        };
        samples.push(point);
        while (samples.length > 2 && point.time - samples[1].time >= 100) {
          samples.shift();
        }
        move?.(moveEvent);
      },
      opts
    );

    const onUpOrCancel = (upEvent: PointerEvent) => {
      if (upEvent.pointerId !== origin.pointerId) return;
      if (upEvent.type === "lostpointercapture" && upEvent.composedPath()[0] !== handle) {
        return;
      }
      finish(upEvent, upEvent.type === "pointerup");
    };

    view.addEventListener("pointerup", onUpOrCancel, opts);
    view.addEventListener("pointercancel", onUpOrCancel, opts);
    view.addEventListener("lostpointercapture", onUpOrCancel, opts);
    view.addEventListener("contextmenu", (e) => finish(e), {
      signal: listeners.signal,
      capture: true,
    });
    view.addEventListener("blur", (e) => finish(e), { signal: listeners.signal });
    view.addEventListener("pagehide", (e) => finish(e), { signal: listeners.signal });
    doc.addEventListener("visibilitychange", (e) => finish(e), opts);
  };

  handle.addEventListener("pointerdown", onPointerDown);
  return () => {
    handle.removeEventListener("pointerdown", onPointerDown);
    active?.abort();
    active = undefined;
  };
}
