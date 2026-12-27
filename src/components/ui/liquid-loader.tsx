import * as React from "react";
import { cn } from "@/lib/utils";

export type LiquidLoaderVariant =
  | "tide-ring"
  | "paper-fold"
  | "dot-field"
  | "orbit-pair"
  | "signal-return";

export interface LiquidLoaderProps {
  /** 加载器造型变体：默认 tide-ring（潮环），AI/论文审稿推荐 paper-fold（折纸） */
  variant?: LiquidLoaderVariant;
  /** 逻辑像素尺寸（宽高 1:1） */
  size?: number;
  /** 单周期时长（秒） */
  period?: number;
  /** 自定义类名（颜色直接继承 currentColor） */
  className?: string;
  /** 无障碍播报标签 */
  label?: string;
}

const DEFAULT_PERIODS: Record<LiquidLoaderVariant, number> = {
  "tide-ring": 1.5,
  "paper-fold": 2.2,
  "dot-field": 1.35,
  "orbit-pair": 1.4,
  "signal-return": 2.5,
};

const VARIANT_CLASSES: Record<LiquidLoaderVariant, string> = {
  "tide-ring": "um-tide-ring",
  "paper-fold": "um-paper-fold",
  "dot-field": "um-dot-field",
  "orbit-pair": "um-orbit-pair",
  "signal-return": "um-signal-return",
};

function renderLoaderParts(variant: LiquidLoaderVariant): React.ReactNode {
  switch (variant) {
    case "paper-fold":
      return (
        <>
          <span className="um-leaf um-leaf-back" aria-hidden="true" />
          <span className="um-leaf um-leaf-middle" aria-hidden="true" />
          <span className="um-leaf um-leaf-front" aria-hidden="true" />
        </>
      );
    case "dot-field":
      return Array.from({ length: 9 }, (_, index) => (
        <span
          key={index}
          className={`um-cell um-cell-${(index % 3) + Math.floor(index / 3)}`}
          aria-hidden="true"
        />
      ));
    case "orbit-pair":
      return (
        <>
          <span className="um-path" aria-hidden="true" />
          <span className="um-star um-star-a" aria-hidden="true" />
          <span className="um-star um-star-b" aria-hidden="true" />
        </>
      );
    case "signal-return":
      return (
        <>
          <span className="um-route um-route-out" aria-hidden="true" />
          <span className="um-route um-route-back" aria-hidden="true" />
          <span className="um-terminal um-terminal-start" aria-hidden="true" />
          <span className="um-terminal um-terminal-end" aria-hidden="true" />
          <span className="um-signal" aria-hidden="true" />
        </>
      );
    case "tide-ring":
    default:
      return (
        <>
          <span className="um-track" aria-hidden="true" />
          <span className="um-arc" aria-hidden="true" />
        </>
      );
  }
}

/**
 * UI Moments 原创零 JS 纯 CSS 加载器集合
 * - 自动继承 currentColor，无缝适配浅色/深色主题
 * - 内置 @media (prefers-reduced-motion: reduce) 静态降级
 */
export function LiquidLoader({
  variant = "tide-ring",
  size = 18,
  period,
  className,
  label = "加载中",
}: LiquidLoaderProps) {
  const resolvedPeriod = period ?? DEFAULT_PERIODS[variant];
  const style = {
    "--um-size": `${size}px`,
    "--um-period": `${resolvedPeriod}s`,
  } as React.CSSProperties;

  return (
    <span
      role="status"
      aria-label={label}
      className={cn("um-loader-base shrink-0", VARIANT_CLASSES[variant], className)}
      style={style}
    >
      {renderLoaderParts(variant)}
      <span className="sr-only">{label}</span>
    </span>
  );
}
