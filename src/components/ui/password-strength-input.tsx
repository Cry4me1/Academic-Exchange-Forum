"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { prefersReducedMotionNow } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export interface PasswordStrengthInputProps
  extends Omit<React.ComponentProps<typeof Input>, "type"> {
  /** 是否显示 4 段式密码强度条（注册/重置密码主栏开启，确认密码栏关闭） */
  showStrengthMeter?: boolean;
  /** 左侧图标 */
  leadingIcon?: React.ReactNode;
}

const STRENGTH_META = [
  { label: "", color: "bg-zinc-300 dark:bg-zinc-700", text: "text-zinc-400" },
  { label: "偏弱", color: "bg-rose-500/85", text: "text-rose-600 dark:text-rose-400" },
  { label: "一般", color: "bg-amber-500/85", text: "text-amber-600 dark:text-amber-400" },
  { label: "良好", color: "bg-sky-500/85", text: "text-sky-600 dark:text-sky-400" },
  { label: "强", color: "bg-emerald-500/85", text: "text-emerald-600 dark:text-emerald-400" },
] as const;

function computePasswordScore(raw: string): number {
  if (!raw) return 0;
  let score = 0;
  if (raw.length >= 6) score += 1;
  if (raw.length >= 10) score += 1;
  if (/[a-z]/.test(raw) && /[A-Z]/.test(raw) || /\d/.test(raw) && /[a-zA-Z]/.test(raw)) {
    score += 1;
  }
  if (/[^a-zA-Z0-9]/.test(raw)) score += 1;
  return Math.min(4, Math.max(1, score));
}

/**
 * UI Moments 密码强度条 × 眨眼显隐切换输入框
 * - 兼容 react-hook-form register() 与 FormControl 受控/非受控模式
 * - 4 段式 GPU scaleX 强度指示，每段错峰 50ms，零重排
 * - SVG 眼睛斜线 stroke-dashoffset 绘出 + 眨眼微动效
 */
const PasswordStrengthInput = React.forwardRef<
  HTMLInputElement,
  PasswordStrengthInputProps
>(
  (
    {
      className,
      showStrengthMeter = true,
      leadingIcon,
      value,
      defaultValue,
      onChange,
      disabled,
      ...props
    },
    ref
  ) => {
    const [visible, setVisible] = React.useState(false);
    const [innerValue, setInnerValue] = React.useState(() =>
      typeof defaultValue === "string" ? defaultValue : ""
    );
    const eyeRef = React.useRef<SVGSVGElement | null>(null);

    const currentValue = typeof value === "string" ? value : innerValue;
    const score = showStrengthMeter ? computePasswordScore(currentValue) : 0;
    const meta = STRENGTH_META[score];

    const handleToggleVisibility = () => {
      setVisible((prev) => !prev);
      const eye = eyeRef.current;
      if (eye && !prefersReducedMotionNow() && typeof eye.animate === "function") {
        eye.animate(
          [
            { transform: "scaleY(1)" },
            { transform: "scaleY(0.22)", offset: 0.45 },
            { transform: "scaleY(1)" },
          ],
          { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
        );
      }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (value === undefined) {
        setInnerValue(e.target.value);
      }
      onChange?.(e);
    };

    return (
      <div className="space-y-2">
        <div className="group/field relative">
          {leadingIcon && (
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 transition-colors group-focus-within/field:text-zinc-700 dark:group-focus-within/field:text-zinc-200">
              {leadingIcon}
            </span>
          )}
          <Input
            ref={ref}
            type={visible ? "text" : "password"}
            value={value}
            defaultValue={defaultValue}
            onChange={handleChange}
            disabled={disabled}
            className={cn(leadingIcon ? "pl-10" : "pl-3.5", "pr-10 h-11", className)}
            {...props}
          />
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            onClick={handleToggleVisibility}
            aria-label={visible ? "隐藏密码" : "显示密码"}
            aria-pressed={visible}
            className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full border-0 text-zinc-400 [@media(hover:hover)_and_(pointer:fine)]:hover:text-zinc-700 dark:[@media(hover:hover)_and_(pointer:fine)]:hover:text-zinc-200 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-zinc-200/50 dark:[@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.08] transition-[transform,color,background-color] duration-140 ease-[var(--ease-out-snappy)] active:scale-[0.9] cursor-pointer outline-none"
          >
            <svg
              ref={eyeRef}
              viewBox="0 0 24 24"
              className="h-4 w-4 fill-none stroke-current origin-center will-change-transform"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
              <circle cx="12" cy="12" r="2.75" />
              <path
                d="M4 4l16 16"
                className="transition-[stroke-dashoffset] duration-220 ease-[var(--ease-out-snappy)] [stroke-dasharray:24] motion-reduce:transition-none"
                style={{ strokeDashoffset: visible ? 24 : 0 }}
              />
            </svg>
          </button>
        </div>

        {showStrengthMeter && currentValue.length > 0 && (
          <div className="space-y-1 px-0.5">
            <div
              className="grid grid-cols-4 gap-1.5"
              role="meter"
              aria-label="密码强度"
              aria-valuemin={0}
              aria-valuemax={4}
              aria-valuenow={score}
            >
              {[0, 1, 2, 3].map((segmentIndex) => {
                const filled = segmentIndex < score;
                return (
                  <span
                    key={segmentIndex}
                    className="h-1.5 overflow-hidden rounded-full bg-zinc-200/75 dark:bg-white/[0.1]"
                  >
                    <span
                      className={cn(
                        "block h-full w-full origin-left rounded-full transition-transform duration-280 ease-[var(--ease-out-snappy)] motion-reduce:transition-none",
                        filled ? meta.color : "bg-transparent"
                      )}
                      style={{
                        transform: filled ? "scaleX(1)" : "scaleX(0)",
                        transitionDelay: `${segmentIndex * 50}ms`,
                      }}
                    />
                  </span>
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[11px] font-medium">
              <span className="text-zinc-400 dark:text-zinc-500">
                建议混合大小写、数字与符号
              </span>
              <span className={cn("tabular-nums", meta.text)}>{meta.label}</span>
            </div>
          </div>
        )}
      </div>
    );
  }
);
PasswordStrengthInput.displayName = "PasswordStrengthInput";

export { PasswordStrengthInput };
