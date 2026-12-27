"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Monitor, Moon, Sun } from "lucide-react";
import { MOTION_SPRINGS } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export type ThemeMode = "light" | "dark" | "system";

interface ThemeSwitcherProps {
  variant?: "icon" | "segmented";
  className?: string;
}

const THEME_OPTIONS: Array<{
  value: ThemeMode;
  label: string;
  icon: typeof Sun;
}> = [
  { value: "light", label: "浅色", icon: Sun },
  { value: "dark", label: "深色", icon: Moon },
  { value: "system", label: "跟随系统", icon: Monitor },
];

function applyThemeWithTransition(
  nextTheme: ThemeMode,
  setTheme: (value: string) => void,
  reducedMotion: boolean,
) {
  const doc = typeof document !== "undefined" ? (document as Document & {
    startViewTransition?: (cb: () => void) => unknown;
  }) : null;

  if (!reducedMotion && doc && typeof doc.startViewTransition === "function") {
    doc.startViewTransition(() => setTheme(nextTheme));
  } else {
    setTheme(nextTheme);
  }
}

export function ThemeSwitcher({
  variant = "icon",
  className,
}: ThemeSwitcherProps) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (variant === "segmented") {
    const activeMode: ThemeMode =
      mounted && (theme === "light" || theme === "dark" || theme === "system")
        ? theme
        : "system";

    return (
      <div
        role="radiogroup"
        aria-label="界面外观主题"
        className={cn(
          "inline-flex items-center gap-1 rounded-full border-0 p-1 select-none",
          "bg-zinc-200/50 dark:bg-white/[0.06] backdrop-blur-xl",
          "shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.85)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.1)]",
          className,
        )}
      >
        {THEME_OPTIONS.map((option) => {
          const Icon = option.icon;
          const isActive = mounted && activeMode === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isActive}
              onClick={() =>
                applyThemeWithTransition(
                  option.value,
                  setTheme,
                  prefersReducedMotion,
                )
              }
              className={cn(
                "relative inline-flex items-center justify-center gap-1.5 rounded-full border-0 px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors duration-150 whitespace-nowrap",
                isActive
                  ? "text-zinc-950 dark:text-zinc-50"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200",
              )}
            >
              {isActive && (
                <motion.span
                  aria-hidden="true"
                  layoutId="theme-segmented-pill"
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.12 }
                      : MOTION_SPRINGS.fluidPill
                  }
                  className="absolute inset-0 rounded-full border-0 bg-white/95 dark:bg-zinc-800/90 shadow-[inset_0_1px_0.5px_rgba(255,255,255,1),0_2px_10px_-2px_rgba(0,0,0,0.08)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.16),0_2px_10px_-2px_rgba(0,0,0,0.45)]"
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" />
              <span className="relative z-10">{option.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  // icon 变体：水滴胶囊单键（点击在浅色/深色间切换，固定尺寸防抖动）
  const isDark = mounted && resolvedTheme === "dark";
  const nextMode: ThemeMode = isDark ? "light" : "dark";
  const tooltipLabel = !mounted
    ? "切换外观主题"
    : isDark
      ? "切换至浅色模式"
      : "切换至深色模式";

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={tooltipLabel}
            onClick={() =>
              applyThemeWithTransition(
                nextMode,
                setTheme,
                prefersReducedMotion,
              )
            }
            className={cn(
              "inline-flex h-8.5 w-8.5 items-center justify-center rounded-full border-0 cursor-pointer select-none",
              "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100",
              "hover:bg-white/75 dark:hover:bg-zinc-800/55",
              "transition-[background-color,color,transform] duration-150 active:scale-[0.95]",
              className,
            )}
          >
            {mounted ? (
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={isDark ? "moon" : "sun"}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, rotate: -30, scale: 0.8 }
                  }
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, rotate: 30, scale: 0.8 }
                  }
                  transition={{ duration: 0.16 }}
                  className="inline-flex items-center justify-center"
                >
                  {isDark ? (
                    <Sun className="h-4 w-4 text-amber-300" strokeWidth={1.75} />
                  ) : (
                    <Moon className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </motion.span>
              </AnimatePresence>
            ) : (
              <span className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent
          side="bottom"
          sideOffset={8}
          className="text-xs border-0 rounded-2xl bg-white/90 dark:bg-zinc-900/90 text-zinc-800 dark:text-zinc-200 backdrop-blur-xl shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.85),0_8px_24px_-2px_rgba(0,0,0,0.12)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.12),0_8px_24px_-2px_rgba(0,0,0,0.4)] px-3 py-1.5 z-50 pointer-events-none"
        >
          {tooltipLabel}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
