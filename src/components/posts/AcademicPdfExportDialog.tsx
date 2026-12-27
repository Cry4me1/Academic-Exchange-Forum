"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DownloadRingButton, type DownloadRingState } from "@/components/ui/download-ring-button";
import { MathText } from "@/components/ui/math-text";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { MOTION_SPRINGS } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";
import {
    FileText,
    Columns2,
    Square,
    Printer,
    ExternalLink,
    Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { PostAcademicMeta } from "@/lib/academic-meta";

interface AcademicPdfExportDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    post: {
        id: string;
        title: string;
        created_at: string;
        author: {
            username: string;
            is_verified?: boolean;
            special_title?: string | null;
        };
        tags?: string[];
    };
    academicMeta?: PostAcademicMeta | null;
}

const LAYOUT_OPTIONS = [
    {
        value: "single" as const,
        id: "layout-single",
        title: "单栏排版 (Single Column)",
        description: "arXiv / Nature 现代预印本风，适合长公式推导与宽幅图表",
        icon: "single" as const,
    },
    {
        value: "double" as const,
        id: "layout-double",
        title: "双栏排版 (Two Column)",
        description: "IEEE / ACM 经典期刊会议风，紧凑严谨，信息密度高",
        icon: "double" as const,
    },
];

export function AcademicPdfExportDialog({
    open,
    onOpenChange,
    post,
    academicMeta,
}: AcademicPdfExportDialogProps) {
    const [layout, setLayout] = useState<"single" | "double">("single");
    const [includeSynopsis, setIncludeSynopsis] = useState(true);
    const [includeBibtex, setIncludeBibtex] = useState(true);
    const [exportState, setExportState] = useState<DownloadRingState>("idle");
    const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
    const prefersReducedMotion = useReducedMotion();
    const layoutGroupId = useId();

    useEffect(() => {
        return () => {
            for (const timer of timersRef.current) clearTimeout(timer);
            timersRef.current = [];
        };
    }, []);

    useEffect(() => {
        if (!open) {
            for (const timer of timersRef.current) clearTimeout(timer);
            timersRef.current = [];
            setExportState("idle");
        }
    }, [open]);

    const printUrl = `/posts/${post.id}/print?layout=${layout}&synopsis=${includeSynopsis}&bibtex=${includeBibtex}`;

    const handleCancelPrint = () => {
        for (const timer of timersRef.current) clearTimeout(timer);
        timersRef.current = [];
        setExportState("idle");
        toast.info("已取消本次导出");
    };

    const handlePrint = () => {
        for (const timer of timersRef.current) clearTimeout(timer);
        timersRef.current = [];
        setExportState("loading");
        toast.info("正在调起学术排版打印与 PDF 生成流...");

        const launchTimer = setTimeout(() => {
            const printWindow = window.open(printUrl, "_blank");
            if (printWindow) {
                printWindow.focus();
                setExportState("done");
                const closeTimer = setTimeout(() => {
                    setExportState("idle");
                    onOpenChange(false);
                }, 650);
                timersRef.current.push(closeTimer);
            } else {
                toast.error("弹窗被浏览器拦截，请允许弹窗后重试");
                setExportState("idle");
            }
        }, 280);
        timersRef.current.push(launchTimer);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-xl p-6 rounded-3xl border-0">
                <DialogHeader className="space-y-2">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2.5 rounded-2xl border-0 bg-sky-500/12 text-sky-600 dark:text-sky-400 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.85)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.14)]">
                            <FileText className="w-5 h-5" />
                        </div>
                        <div>
                            <DialogTitle className="text-lg font-medium text-foreground">
                                导出标准学术排版 PDF
                            </DialogTitle>
                            <DialogDescription className="text-xs text-muted-foreground">
                                自动排版学术页眉、论文标题、作者信息、KaTeX 矢量公式、高清图表与参考文献
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="space-y-5 py-2">
                    {/* 排版版式选择（UI Moments 方案卡片滑环 + 抵达轻压 settle） */}
                    <div className="space-y-2.5">
                        <Label className="text-xs font-medium text-foreground">
                            选择学术出版版式
                        </Label>
                        <LayoutGroup id={layoutGroupId}>
                            <RadioGroup
                                value={layout}
                                onValueChange={(val: "single" | "double") => setLayout(val)}
                                className="grid grid-cols-2 gap-3"
                            >
                                {LAYOUT_OPTIONS.map((opt) => {
                                    const isSelected = layout === opt.value;
                                    return (
                                        <Label
                                            key={opt.value}
                                            htmlFor={opt.id}
                                            className={cn(
                                                "relative flex flex-col items-start justify-between p-3.5 rounded-2xl border-0 cursor-pointer overflow-hidden select-none",
                                                "bg-zinc-900/[0.03] dark:bg-white/[0.04]",
                                                "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-zinc-900/[0.05] dark:[@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.07]",
                                                "transition-[transform,background-color] duration-150 ease-[var(--ease-out-snappy)] active:scale-[0.98]"
                                            )}
                                        >
                                            {isSelected && (
                                                <motion.span
                                                    aria-hidden="true"
                                                    layoutId={prefersReducedMotion ? undefined : `${layoutGroupId}-aura`}
                                                    initial={false}
                                                    transition={
                                                        prefersReducedMotion
                                                            ? { duration: 0.12 }
                                                            : MOTION_SPRINGS.panelPop
                                                    }
                                                    className={cn(
                                                        "pointer-events-none absolute inset-0 rounded-2xl border-0",
                                                        opt.value === "single"
                                                            ? "bg-white/95 dark:bg-zinc-800/88 shadow-[inset_0_1px_1px_rgba(255,255,255,1),0_8px_24px_-6px_rgba(14,165,233,0.22)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.22),0_10px_28px_-6px_rgba(14,165,233,0.26)]"
                                                            : "bg-white/95 dark:bg-zinc-800/88 shadow-[inset_0_1px_1px_rgba(255,255,255,1),0_8px_24px_-6px_rgba(139,92,246,0.22)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.22),0_10px_28px_-6px_rgba(139,92,246,0.26)]"
                                                    )}
                                                />
                                            )}
                                            <div className="relative z-10 flex items-center justify-between w-full mb-2 gap-1">
                                                <div className="flex items-center gap-1.5 font-medium text-xs text-foreground">
                                                    {opt.icon === "single" ? (
                                                        <Square className="w-4 h-4 text-sky-500 shrink-0" />
                                                    ) : (
                                                        <Columns2 className="w-4 h-4 text-violet-500 shrink-0" />
                                                    )}
                                                    <span className="truncate">{opt.title}</span>
                                                </div>
                                                <RadioGroupItem value={opt.value} id={opt.id} />
                                            </div>
                                            <p className="relative z-10 text-[11px] text-muted-foreground leading-relaxed font-normal">
                                                {opt.description}
                                            </p>
                                        </Label>
                                    );
                                })}
                            </RadioGroup>
                        </LayoutGroup>
                    </div>

                    {/* 要素勾选项 */}
                    <div className="space-y-2.5 p-3.5 rounded-2xl border-0 bg-zinc-900/[0.03] dark:bg-white/[0.04] text-xs shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.75)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.08)]">
                        <span className="font-medium text-foreground block">
                            学术要素选项
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <label className="flex items-center gap-2 cursor-pointer select-none">
                                <Checkbox
                                    checked={includeSynopsis}
                                    onCheckedChange={(checked) =>
                                        setIncludeSynopsis(Boolean(checked))
                                    }
                                />
                                <span className="text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground transition-colors">
                                    包含学术要素速览（定理/定义统计）
                                </span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer select-none">
                                <Checkbox
                                    checked={includeBibtex}
                                    onCheckedChange={(checked) =>
                                        setIncludeBibtex(Boolean(checked))
                                    }
                                />
                                <span className="text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground transition-colors">
                                    包含文末 BibTeX 引用代码块
                                </span>
                            </label>
                        </div>
                    </div>

                    {/* 帖子信息摘要卡片 */}
                    <div className="p-3.5 rounded-2xl border-0 bg-zinc-900/[0.03] dark:bg-white/[0.04] flex items-center justify-between text-xs shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.75)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.08)]">
                        <div className="truncate mr-3">
                            <p className="font-medium text-foreground truncate">
                                <MathText text={post.title} inlineOnly />
                            </p>
                            <p className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">
                                作者: {post.author.username} · 日期:{" "}
                                {new Date(post.created_at).toLocaleDateString("zh-CN")}
                            </p>
                        </div>
                        {academicMeta && academicMeta.totalAcademicCount > 0 && (
                            <Badge
                                variant="secondary"
                                className="shrink-0 rounded-full border-0 bg-sky-500/12 text-sky-700 dark:text-sky-300 text-[10px] font-medium"
                            >
                                <Sparkles className="w-3 h-3 mr-1" />
                                {academicMeta.totalAcademicCount} 个学术块
                            </Badge>
                        )}
                    </div>
                </div>

                {/* 渐变消融光缝 */}
                <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-zinc-200/80 dark:via-zinc-800/80 to-transparent" />

                <DialogFooter className="flex items-center justify-between sm:justify-between gap-2 pt-1">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(printUrl, "_blank")}
                        className="text-xs"
                    >
                        <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                        新标签页预览
                    </Button>

                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => onOpenChange(false)}
                            className="text-xs"
                        >
                            取消
                        </Button>
                        <DownloadRingButton
                            state={exportState}
                            idleLabel="生成并保存 PDF"
                            loadingLabel="正在生成..."
                            doneLabel="已打开打印"
                            idleIcon={<Printer className="size-4" strokeWidth={1.8} />}
                            onClick={handlePrint}
                            onCancel={handleCancelPrint}
                            variant="obsidian"
                        />
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default AcademicPdfExportDialog;
