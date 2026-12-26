"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

interface AnimatedCounterProps {
  value: number;
  durationMs?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  localeFormat?: boolean;
}

function formatNumber(
  num: number,
  decimals: number,
  localeFormat: boolean
): string {
  const fixed = decimals > 0 ? num.toFixed(decimals) : String(Math.round(num));
  if (!localeFormat) {
    return fixed;
  }
  const [intPart, decPart] = fixed.split(".");
  const withCommas = Number(intPart).toLocaleString("zh-CN");
  return decPart ? `${withCommas}.${decPart}` : withCommas;
}

export function AnimatedCounter({
  value,
  durationMs = 1050,
  decimals = 0,
  prefix = "",
  suffix = "",
  className,
  localeFormat = true,
}: Readonly<AnimatedCounterProps>) {
  const spanRef = useRef<HTMLSpanElement>(null);
  const reducedMotion = Boolean(useReducedMotion());

  useEffect(() => {
    const el = spanRef.current;
    if (!el) {
      return;
    }

    if (reducedMotion || value === 0) {
      el.textContent = `${prefix}${formatNumber(value, decimals, localeFormat)}${suffix}`;
      return;
    }

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 4);
      const current = value * eased;
      el.textContent = `${prefix}${formatNumber(current, decimals, localeFormat)}${suffix}`;
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [value, durationMs, decimals, prefix, suffix, localeFormat, reducedMotion]);

  return (
    <span ref={spanRef} className={`tabular-nums ${className ?? ""}`}>
      {prefix}
      {formatNumber(reducedMotion ? value : 0, decimals, localeFormat)}
      {suffix}
    </span>
  );
}
