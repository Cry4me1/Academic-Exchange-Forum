"use client";

import * as React from "react";
import { prefersReducedMotionNow } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export interface OdometerNumberProps {
  /** 待展示的数值 */
  value: number;
  /** 最少位数（不足左侧补零，例如 minDigits=2 时 1 -> "01"） */
  minDigits?: number;
  /** 前缀文字 */
  prefix?: string;
  /** 后缀文字 */
  suffix?: string;
  /** 自定义类名 */
  className?: string;
}

interface RollState {
  current: string;
  previous: string | null;
  direction: 1 | -1;
  seq: number;
}

function formatNumber(value: number, minDigits?: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const text = String(safe);
  if (!minDigits || minDigits <= 1) return text;
  if (safe < 0) return `-${String(Math.abs(safe)).padStart(minDigits, "0")}`;
  return text.padStart(minDigits, "0");
}

/**
 * UI Moments 滚轮数字计数器 (Odometer Number)
 * - 数值递增向上翻滚、递减向下翻滚（WAAPI 可打断，快速连击零重叠）
 * - 使用 Grid 同格叠层 + tabular-nums 锁宽，防止周围布局抖动
 */
export function OdometerNumber({
  value,
  minDigits,
  prefix = "",
  suffix = "",
  className,
}: OdometerNumberProps) {
  const formatted = `${prefix}${formatNumber(value, minDigits)}${suffix}`;
  const prevNumericRef = React.useRef<number>(value);
  const prevFormattedRef = React.useRef<string>(formatted);
  const incomingRef = React.useRef<HTMLSpanElement | null>(null);
  const outgoingRef = React.useRef<HTMLSpanElement | null>(null);
  const animsRef = React.useRef<Animation[]>([]);

  const [roll, setRoll] = React.useState<RollState>({
    current: formatted,
    previous: null,
    direction: 1,
    seq: 0,
  });

  React.useEffect(() => {
    if (formatted === prevFormattedRef.current) return;
    const direction: 1 | -1 = value >= prevNumericRef.current ? 1 : -1;
    const previous = prevFormattedRef.current;
    prevNumericRef.current = value;
    prevFormattedRef.current = formatted;

    if (prefersReducedMotionNow()) {
      setRoll((prev) => ({
        current: formatted,
        previous: null,
        direction,
        seq: prev.seq + 1,
      }));
      return;
    }

    setRoll((prev) => ({
      current: formatted,
      previous,
      direction,
      seq: prev.seq + 1,
    }));
  }, [value, formatted]);

  React.useLayoutEffect(() => {
    if (!roll.previous) return;
    for (const anim of animsRef.current) anim.cancel();
    animsRef.current = [];

    const incoming = incomingRef.current;
    const outgoing = outgoingRef.current;
    if (!incoming || typeof incoming.animate !== "function") {
      setRoll((prev) =>
        prev.seq === roll.seq ? { ...prev, previous: null } : prev
      );
      return;
    }

    const timing: KeyframeAnimationOptions = {
      duration: 260,
      easing: "cubic-bezier(0.2, 0.9, 0.3, 1.12)",
      fill: "forwards",
    };

    const inAnim = incoming.animate(
      [
        {
          transform: `translate3d(0, ${roll.direction > 0 ? "100%" : "-100%"}, 0)`,
          opacity: 0.25,
        },
        { transform: "translate3d(0, 0, 0)", opacity: 1 },
      ],
      timing
    );
    animsRef.current.push(inAnim);

    if (outgoing && typeof outgoing.animate === "function") {
      const outAnim = outgoing.animate(
        [
          { transform: "translate3d(0, 0, 0)", opacity: 1 },
          {
            transform: `translate3d(0, ${roll.direction > 0 ? "-100%" : "100%"}, 0)`,
            opacity: 0.2,
          },
        ],
        timing
      );
      animsRef.current.push(outAnim);
    }

    const activeSeq = roll.seq;
    inAnim.onfinish = () => {
      setRoll((prev) =>
        prev.seq === activeSeq ? { ...prev, previous: null } : prev
      );
    };

    return () => {
      for (const anim of animsRef.current) anim.cancel();
      animsRef.current = [];
    };
  }, [roll.seq, roll.previous, roll.direction]);

  const anchorText =
    roll.previous && roll.previous.length > roll.current.length
      ? roll.previous
      : roll.current;

  return (
    <span
      className={cn(
        "relative inline-grid overflow-hidden align-middle tabular-nums font-mono leading-[1.25]",
        className
      )}
    >
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 select-none">
        {anchorText}
      </span>
      {roll.previous && (
        <span
          ref={outgoingRef}
          aria-hidden="true"
          className="col-start-1 row-start-1 pointer-events-none select-none will-change-transform"
        >
          {roll.previous}
        </span>
      )}
      <span
        ref={incomingRef}
        className="col-start-1 row-start-1 will-change-transform"
      >
        {roll.current}
      </span>
    </span>
  );
}
