"use client";

import { MOTION_SPRINGS } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Clock, Flame, Heart, HelpCircle } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { useI18n } from "@/i18n/context";

export type FeedFilter = "latest" | "trending" | "following" | "solved" | "help";

interface FeedTabsProps {
    activeTab: FeedFilter;
    onTabChange: (tab: FeedFilter) => void;
}

export function FeedTabs({ activeTab, onTabChange }: FeedTabsProps) {
    const { t } = useI18n();
    const tFeed = t.feedTabs;
    const prefersReducedMotion = useReducedMotion();
    const groupId = useId();

    const tabs: { value: FeedFilter; label: string; icon: typeof Clock }[] = [
        { value: "latest", label: tFeed.latest, icon: Clock },
        { value: "trending", label: tFeed.trending, icon: Flame },
        { value: "following", label: tFeed.following, icon: Heart },
        { value: "solved", label: tFeed.solved, icon: CheckCircle2 },
        { value: "help", label: tFeed.help, icon: HelpCircle },
    ];

    const containerRef = useRef<HTMLDivElement>(null);

    // 移动端：自动将当前选中 Tab 滚入可视区域
    useEffect(() => {
        const activeElement = containerRef.current?.querySelector(
            `[data-tab="${activeTab}"]`
        ) as HTMLButtonElement | null;
        activeElement?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }, [activeTab]);

    return (
        <LayoutGroup id={groupId}>
            <div
                ref={containerRef}
                role="tablist"
                className="relative flex items-center gap-1 p-1 bg-white/60 dark:bg-zinc-900/50 backdrop-blur-2xl rounded-full border-0 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.85),0_8px_32px_-4px_rgba(0,0,0,0.04)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.1),0_8px_32px_-4px_rgba(0,0,0,0.3)] overflow-x-auto scrollbar-hidden"
            >
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.value;

                    return (
                        <button
                            key={tab.value}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            data-tab={tab.value}
                            onClick={() => onTabChange(tab.value)}
                            className={cn(
                                "relative z-10 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer outline-none",
                                "flex-1 min-w-fit select-none border-0",
                                "transition-[transform,color] duration-140 ease-[var(--ease-out-snappy)] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100",
                                isActive
                                    ? "text-zinc-950 dark:text-white"
                                    : "text-zinc-500 [@media(hover:hover)_and_(pointer:fine)]:hover:text-zinc-900 dark:text-zinc-400 dark:[@media(hover:hover)_and_(pointer:fine)]:hover:text-zinc-200"
                            )}
                        >
                            {isActive && (
                                <motion.span
                                    aria-hidden="true"
                                    layoutId={prefersReducedMotion ? undefined : `${groupId}-active-pill`}
                                    initial={false}
                                    transition={
                                        prefersReducedMotion
                                            ? { duration: 0.12 }
                                            : MOTION_SPRINGS.fluidPill
                                    }
                                    className="pointer-events-none absolute inset-0 -z-10 rounded-full border-0 bg-white/95 dark:bg-zinc-800/90 shadow-[0_2px_10px_-1px_rgba(0,0,0,0.1),inset_0_1px_0.5px_rgba(255,255,255,1)] dark:shadow-[0_2px_10px_-1px_rgba(0,0,0,0.4),inset_0_1px_0.5px_rgba(255,255,255,0.18)] backdrop-blur-md will-change-transform"
                                />
                            )}
                            <Icon
                                className={cn(
                                    "h-3.5 w-3.5 shrink-0 transition-colors duration-150",
                                    isActive ? "text-zinc-950 dark:text-white" : "text-zinc-400 dark:text-zinc-500"
                                )}
                                strokeWidth={1.75}
                            />
                            <span>{tab.label}</span>
                        </button>
                    );
                })}
            </div>
        </LayoutGroup>
    );
}
