"use client";

import * as React from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { prefersReducedMotionNow, vibrateOnTouch } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export interface HoldConfirmButtonProps {
  /** 长按完成后的回调 */
  onConfirm: () => void | Promise<void>;
  /** 常态文案 */
  label?: string;
  /** 完成态文案 */
  doneLabel?: string;
  /** 短按时的引导提示 */
  hintText?: string;
  /** 需要长按的时长（毫秒） */
  holdDurationMs?: number;
  /** 常态图标 */
  icon?: React.ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 是否禁用 */
  disabled?: boolean;
  /** 悬停标题 */
  title?: string;
}

/**
 * UI Moments 长按确认防误删水滴胶囊 (Zero Layout Shift)
 * - CSS Grid 隐式占位锁死胶囊外径，完成前后 0px 布局跳动
 * - 支持鼠标、触屏及键盘 Space/Enter 长按；提前松手 200ms 弹性回退
 * - 进度超过 55% 时文字轻微颤动警示，减弱动态模式下自动关闭颤动
 */
export function HoldConfirmButton({
  onConfirm,
  label = "清空",
  doneLabel = "已清空",
  hintText = "长按以确认清空操作",
  holdDurationMs = 1100,
  icon,
  className,
  disabled = false,
  title,
}: HoldConfirmButtonProps) {
  const fillRef = React.useRef<HTMLSpanElement | null>(null);
  const labelRef = React.useRef<HTMLSpanElement | null>(null);
  const progressAnimRef = React.useRef<Animation | null>(null);
  const trembleAnimRef = React.useRef<Animation | null>(null);
  const holdTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedAtRef = React.useRef<number>(0);
  const holdingRef = React.useRef<boolean>(false);
  const lastPointerRef = React.useRef<{ pointerType?: string } | null>(null);

  const [isHolding, setIsHolding] = React.useState(false);
  const [isDone, setIsDone] = React.useState(false);
  const [statusText, setStatusText] = React.useState("");

  const stopMotion = React.useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    progressAnimRef.current?.cancel();
    progressAnimRef.current = null;
    trembleAnimRef.current?.cancel();
    trembleAnimRef.current = null;
  }, []);

  const snapFillBack = React.useCallback((fromScale: number) => {
    const fill = fillRef.current;
    if (!fill) return;
    if (
      fromScale <= 0.001 ||
      prefersReducedMotionNow() ||
      typeof fill.animate !== "function"
    ) {
      fill.style.transform = "scaleX(0)";
      return;
    }
    fill.style.transform = `scaleX(${fromScale})`;
    const anim = fill.animate(
      [
        { transform: `scaleX(${fromScale})` },
        { transform: "scaleX(0)" },
      ],
      { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
    );
    progressAnimRef.current = anim;
    anim.onfinish = () => {
      if (progressAnimRef.current === anim) {
        progressAnimRef.current = null;
      }
      if (!holdingRef.current && fillRef.current) {
        fillRef.current.style.transform = "scaleX(0)";
      }
    };
  }, []);

  const finishConfirm = React.useCallback(async () => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setIsHolding(false);
    stopMotion();
    if (fillRef.current) fillRef.current.style.transform = "scaleX(1)";
    vibrateOnTouch(lastPointerRef.current);
    setIsDone(true);
    setStatusText(doneLabel);

    try {
      await onConfirm();
    } finally {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => {
        setIsDone(false);
        setStatusText("");
        if (fillRef.current) fillRef.current.style.transform = "scaleX(0)";
      }, 1400);
    }
  }, [doneLabel, onConfirm, stopMotion]);

  const startHold = React.useCallback(
    (pointer?: { pointerType?: string }) => {
      if (disabled || isDone || holdingRef.current) return;
      holdingRef.current = true;
      setIsHolding(true);
      lastPointerRef.current = pointer ?? null;
      startedAtRef.current = performance.now();
      stopMotion();

      const fill = fillRef.current;
      const lbl = labelRef.current;

      if (fill) {
        if (prefersReducedMotionNow() || typeof fill.animate !== "function") {
          fill.style.transform = "scaleX(1)";
        } else {
          progressAnimRef.current = fill.animate(
            [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
            {
              duration: holdDurationMs,
              easing: "cubic-bezier(0.45, 0, 0.6, 1)",
              fill: "forwards",
            }
          );
        }
      }

      if (lbl && !prefersReducedMotionNow() && typeof lbl.animate === "function") {
        trembleAnimRef.current = lbl.animate(
          [
            { transform: "translateX(0px)" },
            { transform: "translateX(-0.6px)" },
            { transform: "translateX(0.6px)" },
            { transform: "translateX(0px)" },
          ],
          { duration: 110, iterations: Infinity, delay: holdDurationMs * 0.55 }
        );
      }

      holdTimerRef.current = setTimeout(() => {
        void finishConfirm();
      }, holdDurationMs);
    },
    [disabled, isDone, holdDurationMs, finishConfirm, stopMotion]
  );

  const releaseHold = React.useCallback(() => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setIsHolding(false);
    const heldMs = performance.now() - startedAtRef.current;
    let currentScale = 0;
    if (fillRef.current) {
      const matrix = new DOMMatrixReadOnly(
        getComputedStyle(fillRef.current).transform
      );
      currentScale = Math.max(0, Math.min(1, matrix.a || 0));
    }
    stopMotion();
    snapFillBack(currentScale);
    if (heldMs < 240 && hintText) {
      setStatusText(hintText);
      toast.info(hintText, { duration: 1800 });
    }
  }, [hintText, snapFillBack, stopMotion]);

  React.useEffect(() => {
    const onVisibility = () => releaseHold();
    window.addEventListener("blur", releaseHold);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopMotion();
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      window.removeEventListener("blur", releaseHold);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [releaseHold, stopMotion]);

  const longerLabel = doneLabel.length >= label.length ? doneLabel : label;

  return (
    <button
      type="button"
      disabled={disabled || isDone}
      title={title ?? hintText}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        startHold(e.nativeEvent);
      }}
      onPointerUp={releaseHold}
      onPointerCancel={releaseHold}
      onPointerLeave={releaseHold}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== " " && e.key !== "Enter") return;
        e.preventDefault();
        if (!e.repeat) startHold();
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") releaseHold();
      }}
      onBlur={releaseHold}
      className={cn(
        "relative inline-grid place-items-center overflow-hidden rounded-full border-0 font-medium select-none touch-manipulation cursor-pointer outline-none",
        "h-7 px-2.5 text-xs",
        "bg-zinc-200/45 dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-400",
        "[@media(hover:hover)_and_(pointer:fine)]:hover:text-rose-600 dark:[@media(hover:hover)_and_(pointer:fine)]:hover:text-rose-400",
        "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-rose-500/[0.08] dark:[@media(hover:hover)_and_(pointer:fine)]:hover:bg-rose-500/[0.12]",
        "shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.75)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.1)]",
        "transition-[transform,background-color,color,box-shadow] duration-150 ease-[var(--ease-out-snappy)] motion-reduce:transition-none",
        "focus-visible:ring-2 focus-visible:ring-rose-500/35 disabled:opacity-70",
        isHolding && "scale-[0.96] text-rose-600 dark:text-rose-400",
        isDone &&
          "bg-rose-500/18 dark:bg-rose-500/24 text-rose-700 dark:text-rose-300 shadow-[0_0_14px_rgba(244,63,94,0.2),inset_0_1px_0.5px_rgba(255,255,255,0.5)]",
        className
      )}
    >
      {/* 进度填充层（纯 GPU scaleX） */}
      <span
        ref={fillRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 origin-left bg-rose-500/22 dark:bg-rose-500/30 will-change-transform"
        style={{ transform: "scaleX(0)" }}
      />

      {/* 隐形占位锚点：锁死外径防止文字切换位移 */}
      <span
        aria-hidden="true"
        className="invisible col-start-1 row-start-1 inline-flex items-center gap-1.5 pointer-events-none whitespace-nowrap font-medium"
      >
        <span className="h-3.5 w-3.5 shrink-0" />
        <span>{longerLabel}</span>
      </span>

      {/* 可见文案与图标层 */}
      <span
        ref={labelRef}
        className="relative z-10 col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 whitespace-nowrap will-change-transform"
      >
        {isDone ? (
          <svg
            viewBox="0 0 16 16"
            className="h-3.5 w-3.5 fill-none stroke-current shrink-0"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path
              d="M3.5 8.5l3 3 6-7"
              className="[stroke-dasharray:18] [stroke-dashoffset:0] animate-in fade-in duration-150"
            />
          </svg>
        ) : (
          icon ?? <Trash2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
        )}
        <span>{isDone ? doneLabel : label}</span>
      </span>
      <span className="sr-only" aria-live="polite">
        {statusText}
      </span>
    </button>
  );
}
