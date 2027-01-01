"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { LiquidLoader } from "@/components/ui/liquid-loader";
import { MOTION_EASINGS } from "@/lib/motion-tokens";
import { Sparkles, Square } from "lucide-react";

interface AcademicAiStreamCapsuleProps {
    isLoading: boolean;
    completion: string;
    onStop?: () => void;
    isThinkingMode?: boolean;
}

// 极速写作模式阶段
const FAST_STAGES = [
    { step: "01", label: "研读前文语境与命题主旨" },
    { step: "02", label: "梳理学术逻辑与行文脉络" },
    { step: "03", label: "组织凝练论据，润色成篇" },
];

// 深度推理思考模式阶段 (Lv4+ 专享特权)
const REASONING_STAGES = [
    { step: "01", label: "构造逻辑假定与命题约束" },
    { step: "02", label: "展开深度推理与长思维链求证" },
    { step: "03", label: "综合多维论据，收敛学术结论" },
];

export function AcademicAiStreamCapsule({
    isLoading,
    completion,
    onStop,
    isThinkingMode = false,
}: AcademicAiStreamCapsuleProps) {
    const [stageIndex, setStageIndex] = useState(0);
    const prefersReducedMotion = useReducedMotion();
    const hasCompletion = completion.length > 0;
    const stages = isThinkingMode ? REASONING_STAGES : FAST_STAGES;

    // 首字等待阶段的状态机轮播（每 1.8 秒推进一次）
    useEffect(() => {
        if (!isLoading || hasCompletion) {
            setStageIndex(0);
            return;
        }

        const interval = setInterval(() => {
            setStageIndex((prev) => (prev + 1) % stages.length);
        }, 1800);

        return () => clearInterval(interval);
    }, [isLoading, hasCompletion, stages.length]);

    return (
        <div className="relative w-full overflow-hidden bg-white/35 dark:bg-zinc-950/35 text-zinc-900 dark:text-zinc-100 select-none">
            {/* 顶端 1.5px 发丝级微流光天际线 (GPU transform 驱动) */}
            {isLoading && (
                <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-zinc-200/35 dark:bg-zinc-800/35 overflow-hidden z-20">
                    <motion.div
                        className={
                            isThinkingMode
                                ? "h-full w-2/5 bg-gradient-to-r from-transparent via-violet-500/75 dark:via-violet-400/80 to-transparent"
                                : "h-full w-2/5 bg-gradient-to-r from-transparent via-zinc-500/55 dark:via-zinc-300/75 to-transparent"
                        }
                        animate={
                            prefersReducedMotion
                                ? { opacity: 0.55 }
                                : { transform: ["translateX(-100%)", "translateX(250%)"] }
                        }
                        transition={
                            prefersReducedMotion
                                ? { duration: 0.2 }
                                : {
                                      repeat: Infinity,
                                      duration: isThinkingMode ? 2.4 : 1.9,
                                      ease: "easeInOut",
                                  }
                        }
                    />
                </div>
            )}

            {/* 阶段 1: TTFT 沉思等待态 (首字未出) */}
            {isLoading && !hasCompletion && (
                <div className="px-4 py-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <LiquidLoader
                                variant="paper-fold"
                                size={20}
                                className={
                                    isThinkingMode
                                        ? "text-violet-600 dark:text-violet-400"
                                        : "text-zinc-600 dark:text-zinc-300"
                                }
                                label={isThinkingMode ? "深度推演中" : "撰写中"}
                            />
                            <span className="text-[11px] font-mono tracking-wider text-zinc-600 dark:text-zinc-400 truncate">
                                {isThinkingMode ? "Deep Reasoning 深度推演中" : "Scholarly 极速撰写中"}
                            </span>
                        </div>

                        <LiquidLoader
                            variant="dot-field"
                            size={16}
                            className={
                                isThinkingMode
                                    ? "text-violet-500/80 dark:text-violet-400/80"
                                    : "text-zinc-500/75 dark:text-zinc-400/75"
                            }
                            label="思考中"
                        />
                    </div>

                    {/* 学者三段式沉思文字轮播 */}
                    <div className="min-h-6 flex items-center overflow-hidden">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={`${isThinkingMode ? "reasoning" : "fast"}-${stageIndex}`}
                                initial={
                                    prefersReducedMotion
                                        ? { opacity: 0 }
                                        : { opacity: 0, y: 6, filter: "blur(2px)" }
                                }
                                animate={
                                    prefersReducedMotion
                                        ? { opacity: 1 }
                                        : { opacity: 1, y: 0, filter: "blur(0px)" }
                                }
                                exit={
                                    prefersReducedMotion
                                        ? { opacity: 0 }
                                        : { opacity: 0, y: -6, filter: "blur(2px)" }
                                }
                                transition={{ duration: 0.3, ease: MOTION_EASINGS.appleSpringEase }}
                                className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 font-sans"
                            >
                                <span className="font-mono tabular-nums text-[10px] leading-none text-zinc-500 dark:text-zinc-400 px-1.5 py-1 rounded-full bg-zinc-200/70 dark:bg-zinc-800/70 shrink-0">
                                    {stages[stageIndex].step}
                                </span>
                                <span>{stages[stageIndex].label}</span>
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    {/* 雅致发丝骨架条 (GPU translate3d Shimmer) */}
                    <div className="space-y-2 pt-0.5">
                        <div className="h-2 w-11/12 rounded-full bg-zinc-200/75 dark:bg-zinc-800/70 liquid-skeleton-shimmer" />
                        <div className="h-2 w-10/12 rounded-full bg-zinc-200/65 dark:bg-zinc-800/60 liquid-skeleton-shimmer" />
                        <div className="h-2 w-7/12 rounded-full bg-zinc-200/50 dark:bg-zinc-800/45 liquid-skeleton-shimmer" />
                    </div>
                </div>
            )}

            {/* 阶段 2: 流式字迹涌出态 (Streaming Phase) */}
            {hasCompletion && (
                <div className="flex flex-col">
                    <ScrollArea className="max-h-[360px] px-4 py-3">
                        <div className="text-xs sm:text-[13px] leading-relaxed text-zinc-800 dark:text-zinc-200 font-sans whitespace-pre-wrap select-text selection:bg-zinc-200 dark:selection:bg-zinc-800">
                            {completion}
                            {/* 打字机极简游标 (Typographic Cursor) */}
                            {isLoading && (
                                <motion.span
                                    animate={
                                        prefersReducedMotion ? { opacity: 0.9 } : { opacity: [1, 0.15, 1] }
                                    }
                                    transition={
                                        prefersReducedMotion
                                            ? { duration: 0.1 }
                                            : { repeat: Infinity, duration: 0.75, ease: "linear" }
                                    }
                                    className="inline-block w-[1.5px] h-[1.15em] ml-0.5 align-text-bottom bg-zinc-900 dark:bg-zinc-100 rounded-full"
                                />
                            )}
                        </div>
                    </ScrollArea>

                    {/* 底部极简状态与打断操作栏 */}
                    <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-zinc-200/80 dark:via-zinc-800/80 to-transparent" />
                    <div className="flex items-center justify-between px-3.5 py-2 bg-zinc-100/40 dark:bg-zinc-900/35 text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
                        <div className="flex items-center gap-1.5">
                            {isLoading ? (
                                <>
                                    <motion.div
                                        animate={
                                            prefersReducedMotion
                                                ? { opacity: 0.9 }
                                                : {
                                                      scale: [1, 1.18, 1],
                                                      opacity: [0.65, 1, 0.65],
                                                  }
                                        }
                                        transition={
                                            prefersReducedMotion
                                                ? { duration: 0.1 }
                                                : {
                                                      repeat: Infinity,
                                                      duration: 1.6,
                                                      ease: "easeInOut",
                                                  }
                                        }
                                        className="shrink-0 flex items-center justify-center"
                                    >
                                        <Sparkles className="h-3 w-3 text-amber-500/80 dark:text-amber-400/80" />
                                    </motion.div>
                                    <span>
                                        {isThinkingMode ? "深度推理中" : "撰写中"} · {completion.length} 字
                                    </span>
                                </>
                            ) : (
                                <span>
                                    {isThinkingMode ? "深度推演完毕" : "生成完毕"} · {completion.length} 字
                                </span>
                            )}
                        </div>

                        {isLoading && onStop && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={onStop}
                                className="h-6 px-2.5 rounded-full text-[11px] font-sans font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60 transition-colors gap-1"
                            >
                                <Square className="h-2.5 w-2.5 fill-current" />
                                停止 [Esc]
                            </Button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
