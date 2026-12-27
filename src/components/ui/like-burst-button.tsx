"use client";

import * as React from "react";
import { Bookmark, Heart } from "lucide-react";
import { OdometerNumber } from "@/components/ui/odometer-number";
import { prefersReducedMotionNow, vibrateOnTouch } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export interface LikeBurstButtonProps {
  /** 交互类型：like（玫瑰微光爱心）| bookmark（琥珀微光书签） */
  variant: "like" | "bookmark";
  /** 是否处于激活状态 */
  active: boolean;
  /** 可选计数值（内置 OdometerNumber 方向滚轮） */
  count?: number;
  /** 为 0 时是否仍显示数字 */
  showZero?: boolean;
  /** 可选文字标签（例如 "收藏"） */
  label?: string;
  /** 尺寸规格 */
  size?: "sm" | "md";
  /** 点击回调 */
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  /** 是否禁用 */
  disabled?: boolean;
  /** 自定义类名 */
  className?: string;
  /** 提示文案 */
  title?: string;
  /** 无障碍标签 */
  ariaLabel?: string;
}

const SPARK_SPECS = [
  { angle: 15, distance: 17, size: 3.5 },
  { angle: 75, distance: 21, size: 3 },
  { angle: 135, distance: 18, size: 3.5 },
  { angle: 195, distance: 21, size: 3 },
  { angle: 255, distance: 17, size: 3.5 },
  { angle: 315, distance: 21, size: 3 },
] as const;

/**
 * UI Moments 点赞爆发 × Apple Liquid Glass 无边框反馈胶囊
 * - 统一管理 PostCard、详情页顶栏/底栏与移动端底栏的点赞和收藏交互
 * - 确定性角度微光粒子 + 单圈漫射波纹 + 压扁回弹（WAAPI 原生可打断，零 Math.random）
 * - 支持 OdometerNumber 方向滚轮数字、触控轻震动与减弱动态模式降级
 */
export function LikeBurstButton({
  variant,
  active,
  count,
  showZero = false,
  label,
  size = "sm",
  onClick,
  disabled = false,
  className,
  title,
  ariaLabel,
}: LikeBurstButtonProps) {
  const iconRef = React.useRef<HTMLSpanElement | null>(null);
  const ringRef = React.useRef<HTMLSpanElement | null>(null);
  const sparkRefs = React.useRef<Array<HTMLSpanElement | null>>([]);
  const animsRef = React.useRef<Animation[]>([]);
  const prevActiveRef = React.useRef<boolean>(active);

  const isLike = variant === "like";

  React.useEffect(() => {
    const wasActive = prevActiveRef.current;
    prevActiveRef.current = active;
    if (wasActive === active) return;

    for (const anim of animsRef.current) anim.cancel();
    animsRef.current = [];

    if (prefersReducedMotionNow()) return;

    const icon = iconRef.current;
    if (icon && typeof icon.animate === "function") {
      animsRef.current.push(
        icon.animate(
          active
            ? [
                { transform: "scale(1)" },
                { transform: "scale(0.74)", offset: 0.22 },
                { transform: "scale(1.24)", offset: 0.56 },
                { transform: "scale(0.95)", offset: 0.8 },
                { transform: "scale(1)" },
              ]
            : [
                { transform: "scale(1)" },
                { transform: "scale(0.84)", offset: 0.45 },
                { transform: "scale(1)" },
              ],
          {
            duration: active ? 320 : 180,
            easing: "cubic-bezier(0.23, 1, 0.32, 1)",
          }
        )
      );
    }

    if (!active) return;

    const ring = ringRef.current;
    if (ring && typeof ring.animate === "function") {
      animsRef.current.push(
        ring.animate(
          [
            { transform: "scale(0.45)", opacity: 0.8 },
            { transform: "scale(1.6)", opacity: 0 },
          ],
          { duration: 380, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" }
        )
      );
    }

    sparkRefs.current.forEach((spark, index) => {
      if (!spark || typeof spark.animate !== "function") return;
      const spec = SPARK_SPECS[index];
      const rad = (spec.angle * Math.PI) / 180;
      const tx = Math.cos(rad) * spec.distance;
      const ty = Math.sin(rad) * spec.distance;
      animsRef.current.push(
        spark.animate(
          [
            { transform: "translate3d(0, 0, 0) scale(1)", opacity: 0.95 },
            {
              transform: `translate3d(${tx}px, ${ty}px, 0) scale(0.2)`,
              opacity: 0,
            },
          ],
          {
            duration: 420,
            delay: 40,
            easing: "cubic-bezier(0.15, 0.75, 0.3, 1)",
          }
        )
      );
    });
  }, [active]);

  React.useEffect(() => {
    return () => {
      for (const anim of animsRef.current) anim.cancel();
      animsRef.current = [];
    };
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    vibrateOnTouch(e.nativeEvent as unknown as PointerEvent);
    onClick?.(e);
  };

  const iconClass = size === "md" ? "h-4.5 w-4.5" : "h-3.5 w-3.5";
  const ringColor = isLike
    ? "bg-rose-500/35 dark:bg-rose-400/40"
    : "bg-amber-500/35 dark:bg-amber-400/40";
  const sparkColor = isLike
    ? "bg-rose-400/90 dark:bg-rose-300/90"
    : "bg-amber-400/90 dark:bg-amber-300/90";
  const activeClasses = isLike
    ? "text-rose-500 dark:text-rose-400 bg-rose-500/10 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.6),0_0_14px_rgba(244,63,94,0.16)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.14),0_0_14px_rgba(244,63,94,0.2)]"
    : "text-amber-600 dark:text-amber-400 bg-amber-500/12 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.6),0_0_14px_rgba(245,158,11,0.18)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.14),0_0_14px_rgba(245,158,11,0.22)]";

  const showCount = count !== undefined && (showZero || count > 0);
  const resolvedLabel = ariaLabel ?? title ?? (isLike ? "点赞" : "收藏");

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      title={title ?? resolvedLabel}
      aria-label={resolvedLabel}
      aria-pressed={active}
      className={cn(
        "relative inline-flex items-center justify-center rounded-full border-0 font-medium select-none cursor-pointer outline-none",
        "transition-[transform,background-color,color,box-shadow] duration-150 ease-[var(--ease-out-snappy)] motion-reduce:transition-none",
        "active:scale-[0.94] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-sky-500/35",
        size === "md" ? "h-9 px-3 gap-1.5 text-xs" : "h-7 px-2 gap-1.5 text-xs",
        active
          ? activeClasses
          : "text-zinc-500 dark:text-zinc-400 bg-transparent [@media(hover:hover)_and_(pointer:fine)]:hover:bg-zinc-200/50 dark:[@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.08] [@media(hover:hover)_and_(pointer:fine)]:hover:text-zinc-900 dark:[@media(hover:hover)_and_(pointer:fine)]:hover:text-zinc-100",
        disabled && "opacity-50 pointer-events-none",
        className
      )}
    >
      <span className="relative inline-flex items-center justify-center shrink-0">
        {/* 柔光波纹环 */}
        <span
          ref={ringRef}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -inset-1 rounded-full opacity-0",
            ringColor
          )}
        />
        {/* 确定性微光粒子层 */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
        >
          {SPARK_SPECS.map((spec, index) => (
            <span
              key={spec.angle}
              ref={(node) => {
                sparkRefs.current[index] = node;
              }}
              className={cn(
                "absolute rounded-full opacity-0",
                sparkColor
              )}
              style={{ width: spec.size, height: spec.size }}
            />
          ))}
        </span>
        {/* 图标本体 */}
        <span ref={iconRef} className="relative z-10 inline-flex will-change-transform">
          {isLike ? (
            <Heart
              className={cn(iconClass, active && "fill-current")}
              strokeWidth={active ? 2 : 1.75}
            />
          ) : (
            <Bookmark
              className={cn(iconClass, active && "fill-current")}
              strokeWidth={active ? 2 : 1.75}
            />
          )}
        </span>
      </span>

      {showCount && (
        <OdometerNumber
          value={count!}
          className={cn(size === "md" ? "text-xs" : "text-[11px]", "font-medium")}
        />
      )}
      {label && <span className="whitespace-nowrap">{label}</span>}
    </button>
  );
}
