"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Sparkles } from "lucide-react";

/** Lv4+ 学者「流光优解」所需的最低获赞数门槛 */
export const HIGHLIGHTED_ANSWER_MIN_LIKES = 3;

interface HighlightEligibilityParams {
    isAiComment: boolean;
    isNested: boolean;
    reviewStatus?: string;
    vipLevel?: number | null;
    isAccepted?: boolean;
    likeCount: number;
}

/**
 * 判断评论是否符合 Lv4+「流光优解」展示条件：
 * 非 AI 评论、顶级解答、已过审、作者等级 ≥ Lv4，且已被采纳或获赞 ≥ 3。
 */
export function isLv4HighlightedAnswerEligible({
    isAiComment,
    isNested,
    reviewStatus,
    vipLevel,
    isAccepted,
    likeCount,
}: HighlightEligibilityParams): boolean {
    if (isAiComment || isNested) return false;
    if (reviewStatus === "pending" || reviewStatus === "rejected") return false;
    if ((vipLevel || 1) < 4) return false;

    return Boolean(isAccepted) || likeCount >= HIGHLIGHTED_ANSWER_MIN_LIKES;
}

interface HighlightedAnswerBadgeProps {
    vipLevel: number;
    isAccepted?: boolean;
    likeCount: number;
}

/**
 * Lv4+ 优质解答「流光优解」水滴胶囊徽章（带 Apple Liquid Glass 悬停 Tooltip 说明）。
 */
export function HighlightedAnswerBadge({
    vipLevel,
    isAccepted,
    likeCount,
}: HighlightedAnswerBadgeProps) {
    const safeLevel = Math.min(Math.max(Number(vipLevel) || 4, 4), 6);

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <span
                    tabIndex={0}
                    className={cn(
                        "inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border-0 cursor-help select-none outline-none",
                        "text-sky-700 dark:text-sky-300",
                        "bg-gradient-to-r from-sky-500/14 via-cyan-500/10 to-sky-500/14 hover:from-sky-500/20 hover:via-cyan-500/16 hover:to-sky-500/20",
                        "dark:from-sky-400/18 dark:via-cyan-400/14 dark:to-sky-400/18 dark:hover:from-sky-400/24 dark:hover:to-cyan-400/22",
                        "shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.9),0_2px_10px_-2px_rgba(14,165,233,0.22)]",
                        "dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.18),0_2px_10px_-2px_rgba(14,165,233,0.28)]",
                        "transition-colors duration-150"
                    )}
                >
                    <Sparkles className="h-2.5 w-2.5 shrink-0 text-sky-500 dark:text-sky-400" />
                    <span>流光优解</span>
                </span>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={6} className="px-3.5 py-2.5 max-w-[240px]">
                <div className="space-y-1">
                    <div className="flex items-center justify-between gap-3">
                        <span className="font-medium text-sky-600 dark:text-sky-400 inline-flex items-center gap-1">
                            <Sparkles className="h-3 w-3 shrink-0" />
                            Lv.{safeLevel} · 流光优解
                        </span>
                        <span className="text-[10px] text-muted-foreground font-mono tabular-nums">
                            {isAccepted ? "已采纳" : `${likeCount} 赞`}
                        </span>
                    </div>
                    <p className="text-[11px] font-normal text-muted-foreground leading-relaxed">
                        Lv4+ 学者特权：顶级解答获帖主采纳或获赞 ≥ {HIGHLIGHTED_ANSWER_MIN_LIKES} 次时触发专属流光高亮。
                    </p>
                </div>
            </TooltipContent>
        </Tooltip>
    );
}

/**
 * 「流光优解」卡片内部三层无色/天青光学透射层（发丝顶光 + 柔和微光晕 + 光随鼠动漫反射）。
 */
export function HighlightedAnswerOpticalLayers() {
    return (
        <>
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/95 dark:via-sky-200/35 to-transparent"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-sky-400/12 dark:bg-sky-400/10 blur-2xl"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 group-hover/highlighted:opacity-100 transition-opacity duration-200"
                style={{
                    background:
                        "radial-gradient(220px circle at var(--mouse-x, 50%) var(--mouse-y, 0%), rgba(14,165,233,0.10), rgba(255,255,255,0.38) 45%, transparent 78%)",
                }}
            />
        </>
    );
}
