"use client";

import { useId } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { ArrowUpDown, Clock, Flame } from "lucide-react";
import { MOTION_SPRINGS } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type CommentSortType = "hot" | "newest" | "oldest";

interface CommentSortTabsProps {
    activeSort: CommentSortType;
    onSortChange: (sort: CommentSortType) => void;
    commentCount: number;
}

const sortOptions = [
    { value: "hot" as const, label: "最热", icon: Flame },
    { value: "newest" as const, label: "最新", icon: Clock },
    { value: "oldest" as const, label: "最早", icon: ArrowUpDown },
];

export function CommentSortTabs({
    activeSort,
    onSortChange,
    commentCount,
}: CommentSortTabsProps) {
    const groupId = useId();
    const prefersReducedMotion = useReducedMotion();

    return (
        <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
                讨论
                <span className="inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium tabular-nums">
                    {commentCount}
                </span>
            </h2>
            <LayoutGroup id={groupId}>
                <div
                    className="flex items-center gap-1 bg-zinc-200/45 dark:bg-white/[0.06] backdrop-blur-xl shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.8)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.1)] rounded-full p-1 relative border-0"
                    role="tablist"
                    aria-label="评论排序"
                >
                    {sortOptions.map(({ value, label, icon: Icon }) => {
                        const isActive = activeSort === value;
                        return (
                            <button
                                key={value}
                                type="button"
                                onClick={() => onSortChange(value)}
                                role="tab"
                                aria-selected={isActive}
                                className={cn(
                                    "relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium z-10 border-0 cursor-pointer select-none outline-none",
                                    "transition-[transform,color] duration-140 ease-[var(--ease-out-snappy)] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100",
                                    isActive
                                        ? "text-foreground"
                                        : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                                )}
                            >
                                {isActive && (
                                    <motion.div
                                        aria-hidden="true"
                                        layoutId={
                                            prefersReducedMotion
                                                ? undefined
                                                : `${groupId}-indicator`
                                        }
                                        transition={
                                            prefersReducedMotion
                                                ? { duration: 0.12 }
                                                : MOTION_SPRINGS.fluidPill
                                        }
                                        className="absolute inset-0 bg-white/95 dark:bg-zinc-800/90 shadow-[inset_0_1px_0.5px_rgba(255,255,255,1),0_2px_8px_-1px_rgba(0,0,0,0.08)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.16),0_2px_8px_-1px_rgba(0,0,0,0.4)] rounded-full border-0 will-change-transform"
                                    />
                                )}
                                <span className="relative z-10 flex items-center gap-1.5">
                                    <Icon className="h-3.5 w-3.5" />
                                    {label}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </LayoutGroup>
        </div>
    );
}
