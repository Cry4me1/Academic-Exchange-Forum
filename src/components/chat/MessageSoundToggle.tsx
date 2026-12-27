"use client";

import { useMessageSound } from "@/hooks/useMessageSound";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface MessageSoundToggleProps {
    className?: string;
    variant?: "icon" | "pill";
}

/** UI Moments 斜线绘出静音图标（stroke-dashoffset 220ms 过渡） */
function SoundGlyph({ enabled, className }: { enabled: boolean; className?: string }) {
    return (
        <svg
            viewBox="0 0 24 24"
            className={cn("fill-none stroke-current shrink-0", className)}
            strokeWidth={1.85}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M11 5 6 9H2v6h4l5 4V5z" />
            <path
                d="M15.54 8.46a5 5 0 0 1 0 7.07"
                className="transition-opacity duration-180 motion-reduce:transition-none"
                style={{ opacity: enabled ? 1 : 0 }}
            />
            <path
                d="M19.07 4.93a10 10 0 0 1 0 14.14"
                className="transition-opacity duration-180 motion-reduce:transition-none"
                style={{ opacity: enabled ? 1 : 0 }}
            />
            <path
                d="M4 4l16 16"
                className="transition-[stroke-dashoffset] duration-220 ease-[var(--ease-out-snappy)] [stroke-dasharray:24] motion-reduce:transition-none"
                style={{ strokeDashoffset: enabled ? 24 : 0 }}
            />
        </svg>
    );
}

export function MessageSoundToggle({ className, variant = "icon" }: MessageSoundToggleProps) {
    const { soundEnabled, isLoaded, toggleSound } = useMessageSound();

    if (!isLoaded) {
        return (
            <div className={cn("h-8 w-8 rounded-full bg-zinc-100/50 dark:bg-zinc-800/40 liquid-skeleton-shimmer border-0", className)} />
        );
    }

    if (variant === "pill") {
        return (
            <button
                type="button"
                onClick={toggleSound}
                aria-pressed={soundEnabled}
                className={cn(
                    "inline-grid place-items-center px-3 py-1.5 rounded-full text-xs font-medium border-0 active:scale-95 select-none cursor-pointer",
                    "transition-[transform,background-color,color,box-shadow] duration-150 ease-[var(--ease-out-snappy)] motion-reduce:transition-none",
                    soundEnabled
                        ? "bg-white/80 dark:bg-zinc-800/80 text-zinc-800 dark:text-zinc-200 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(0,0,0,0.06)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.15),0_2px_8px_-2px_rgba(0,0,0,0.3)] backdrop-blur-md"
                        : "bg-zinc-100/70 dark:bg-zinc-900/60 text-zinc-400 dark:text-zinc-500 shadow-[inset_0_1px_0.5px_rgba(0,0,0,0.04)] backdrop-blur-md",
                    className
                )}
            >
                <span aria-hidden="true" className="invisible col-start-1 row-start-1 inline-flex items-center gap-1.5 pointer-events-none whitespace-nowrap">
                    <span className="h-3.5 w-3.5 shrink-0" />
                    <span>提示音已静音</span>
                </span>
                <span className="col-start-1 row-start-1 inline-flex items-center gap-1.5 whitespace-nowrap">
                    <SoundGlyph
                        enabled={soundEnabled}
                        className={cn(
                            "h-3.5 w-3.5",
                            soundEnabled ? "text-emerald-600 dark:text-emerald-400" : "text-zinc-400 dark:text-zinc-500"
                        )}
                    />
                    <span>{soundEnabled ? "提示音已开启" : "提示音已静音"}</span>
                </span>
            </button>
        );
    }

    return (
        <TooltipProvider delayDuration={200}>
            <Tooltip>
                <TooltipTrigger asChild>
                    <button
                        type="button"
                        onClick={toggleSound}
                        aria-pressed={soundEnabled}
                        aria-label={soundEnabled ? "静音私信提示音" : "开启私信提示音"}
                        className={cn(
                            "relative h-8 w-8 rounded-full flex items-center justify-center border-0 active:scale-95 select-none cursor-pointer",
                            "transition-[transform,background-color,color,box-shadow] duration-150 ease-[var(--ease-out-snappy)] motion-reduce:transition-none",
                            soundEnabled
                                ? "bg-white/80 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-200 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white dark:[@media(hover:hover)_and_(pointer:fine)]:hover:bg-zinc-800 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(0,0,0,0.06)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.15),0_2px_8px_-2px_rgba(0,0,0,0.3)] backdrop-blur-md"
                                : "bg-zinc-100/70 dark:bg-zinc-900/70 text-zinc-400 dark:text-zinc-500 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-zinc-200/60 dark:[@media(hover:hover)_and_(pointer:fine)]:hover:bg-zinc-800 shadow-[inset_0_1px_0.5px_rgba(0,0,0,0.04)] backdrop-blur-md",
                            className
                        )}
                    >
                        <SoundGlyph
                            enabled={soundEnabled}
                            className={cn(
                                "h-4 w-4 transition-colors duration-150",
                                soundEnabled ? "text-zinc-700 dark:text-zinc-200" : "text-zinc-400 dark:text-zinc-500"
                            )}
                        />
                        {soundEnabled && (
                            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.55)]" />
                        )}
                    </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs border-0 bg-zinc-900/90 dark:bg-zinc-100/90 text-white dark:text-zinc-900 backdrop-blur-md rounded-full px-3 py-1 shadow-lg">
                    {soundEnabled ? "私信提示音：开启（点击静音）" : "私信提示音：已静音（点击开启）"}
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}
