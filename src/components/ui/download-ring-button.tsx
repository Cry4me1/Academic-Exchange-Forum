"use client";

import * as React from "react";
import { Download } from "lucide-react";
import { prefersReducedMotionNow } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type DownloadRingState = "idle" | "loading" | "done";

export interface DownloadRingButtonProps {
  /** 按钮状态：idle -> loading（进度环）-> done（对勾绘制） */
  state: DownloadRingState;
  /** 可选真实进度 0~1；不传则在 loading 态执行丝滑缓动模拟进度 */
  progress?: number;
  /** 常态文案 */
  idleLabel: string;
  /** 加载中文案 */
  loadingLabel?: string;
  /** 完成态文案 */
  doneLabel?: string;
  /** 常态图标 */
  idleIcon?: React.ReactNode;
  /** 点击事件（idle 态触发） */
  onClick?: () => void;
  /** 取消事件（loading 态点击触发） */
  onCancel?: () => void;
  /** 是否禁用 */
  disabled?: boolean;
  /** 外观变体：obsidian（黑曜石）/ moonlight（白月光）/ outline（磨砂） */
  variant?: "obsidian" | "moonlight" | "outline";
  /** 自定义类名 */
  className?: string;
  /** 无障碍播报文案 */
  title?: string;
}

const RING_RADIUS = 6.5;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const VARIANT_STYLES: Record<
  NonNullable<DownloadRingButtonProps["variant"]>,
  string
> = {
  obsidian:
    "bg-zinc-950/85 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-zinc-900/95 text-white shadow-[0_4px_16px_-2px_rgba(0,0,0,0.28),inset_0_1px_1px_rgba(255,255,255,0.38)] dark:bg-white/92 dark:[@media(hover:hover)_and_(pointer:fine)]:hover:bg-white dark:text-zinc-950 dark:shadow-[0_4px_20px_-2px_rgba(255,255,255,0.18),inset_0_1px_1.5px_rgba(255,255,255,1)]",
  moonlight:
    "bg-white/95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white text-zinc-950 shadow-[0_8px_24px_-4px_rgba(255,255,255,0.28),inset_0_1px_1px_rgba(255,255,255,1)]",
  outline:
    "bg-white/75 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/95 text-zinc-800 dark:bg-white/[0.08] dark:[@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.14] dark:text-zinc-100 shadow-[0_4px_16px_-4px_rgba(0,0,0,0.06),inset_0_1px_0.5px_rgba(255,255,255,0.85)] dark:shadow-[0_4px_16px_-4px_rgba(0,0,0,0.35),inset_0_1px_0.5px_rgba(255,255,255,0.14)]",
};

/**
 * UI Moments 下载进度环胶囊 (Zero Layout Shift)
 * - CSS Grid 锁死最大文本宽度，idle / loading / done 三态切换零位移
 * - 进度环直接写入 DOM strokeDashoffset，零 React 逐帧重绘
 */
export function DownloadRingButton({
  state,
  progress,
  idleLabel,
  loadingLabel = "生成中...",
  doneLabel = "已完成",
  idleIcon,
  onClick,
  onCancel,
  disabled = false,
  variant = "obsidian",
  className,
  title,
}: DownloadRingButtonProps) {
  const barRef = React.useRef<SVGCircleElement | null>(null);
  const frameRef = React.useRef<number>(0);

  React.useEffect(() => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    }

    const bar = barRef.current;
    if (!bar) return;

    if (state === "idle") {
      bar.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
      return;
    }

    if (state === "done") {
      bar.style.strokeDashoffset = "0";
      return;
    }

    if (typeof progress === "number") {
      const clamped = Math.max(0, Math.min(1, progress));
      bar.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - clamped));
      return;
    }

    if (prefersReducedMotionNow()) {
      bar.style.strokeDashoffset = String(RING_CIRCUMFERENCE * 0.35);
      return;
    }

    let current = 0.08;
    const step = () => {
      current = Math.min(0.92, current + (0.92 - current) * 0.055 + 0.003);
      bar.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - current));
      if (current < 0.918) {
        frameRef.current = requestAnimationFrame(step);
      }
    };
    frameRef.current = requestAnimationFrame(step);

    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = 0;
      }
    };
  }, [state, progress]);

  const longestLabel = [idleLabel, loadingLabel, doneLabel].reduce((a, b) =>
    b.length >= a.length ? b : a
  );
  const activeLabel =
    state === "loading" ? loadingLabel : state === "done" ? doneLabel : idleLabel;

  const handleClick = () => {
    if (disabled) return;
    if (state === "loading") {
      onCancel?.();
      return;
    }
    if (state === "done") return;
    onClick?.();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || (state === "loading" && !onCancel)}
      title={title ?? activeLabel}
      aria-busy={state === "loading"}
      className={cn(
        "relative inline-grid place-items-center rounded-full border-0 font-medium select-none cursor-pointer outline-none backdrop-blur-xl",
        "h-9 px-4 text-xs",
        "transition-[transform,background-color,color,box-shadow,opacity] duration-150 ease-[var(--ease-out-snappy)] motion-reduce:transition-none",
        "active:scale-[0.97] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-sky-500/35 disabled:opacity-65",
        state === "done"
          ? "bg-emerald-500/90 text-white shadow-[0_6px_20px_-4px_rgba(16,185,129,0.42),inset_0_1px_1px_rgba(255,255,255,0.45)]"
          : VARIANT_STYLES[variant],
        className
      )}
    >
      {/* 隐形占位锚点：锁死外层胶囊物理宽度 */}
      <span
        aria-hidden="true"
        className="invisible col-start-1 row-start-1 inline-flex items-center gap-2 pointer-events-none whitespace-nowrap font-medium"
      >
        <span className="size-4 shrink-0" />
        <span>{longestLabel}</span>
      </span>

      <span className="col-start-1 row-start-1 inline-flex items-center justify-center gap-2 whitespace-nowrap">
        <span className="relative inline-grid place-items-center size-4 shrink-0">
          {/* 常态下载图标 */}
          <span
            className={cn(
              "col-start-1 row-start-1 inline-flex transition-[opacity,transform] duration-180 ease-[var(--ease-out-snappy)] motion-reduce:transition-none",
              state === "idle" ? "opacity-100 scale-100" : "opacity-0 scale-75"
            )}
          >
            {idleIcon ?? <Download className="size-4" strokeWidth={1.85} />}
          </span>

          {/* SVG 环形进度 */}
          <svg
            viewBox="0 0 18 18"
            className={cn(
              "col-start-1 row-start-1 size-4 -rotate-90 transition-opacity duration-180 motion-reduce:transition-none",
              state === "loading" ? "opacity-100" : "opacity-0"
            )}
            aria-hidden="true"
          >
            <circle
              cx="9"
              cy="9"
              r={RING_RADIUS}
              className="fill-none stroke-current opacity-20"
              strokeWidth="2"
            />
            <circle
              ref={barRef}
              cx="9"
              cy="9"
              r={RING_RADIUS}
              className="fill-none stroke-current"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={RING_CIRCUMFERENCE}
            />
          </svg>

          {/* SVG 完成对勾逐笔绘出 */}
          <svg
            viewBox="0 0 18 18"
            className={cn(
              "col-start-1 row-start-1 size-4 fill-none stroke-current transition-opacity duration-150 motion-reduce:transition-none",
              state === "done" ? "opacity-100" : "opacity-0"
            )}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path
              d="M4 9.5l3.2 3.2L14 5.8"
              className="transition-[stroke-dashoffset] duration-260 ease-[var(--ease-out-snappy)] [stroke-dasharray:18] motion-reduce:transition-none"
              style={{ strokeDashoffset: state === "done" ? 0 : 18 }}
            />
          </svg>
        </span>
        <span>{activeLabel}</span>
      </span>
      <span className="sr-only" aria-live="polite">
        {activeLabel}
      </span>
    </button>
  );
}
