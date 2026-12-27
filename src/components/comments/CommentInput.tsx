"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import { StarterKit, Placeholder, Mathematics } from "novel";
import { Button } from "@/components/ui/button";
import { LiquidLoader } from "@/components/ui/liquid-loader";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Bold, AtSign, Sparkles } from "lucide-react";
import { Mention, preloadMentionCandidates } from "@/components/editor/extensions/mention";
import { prefersReducedMotionNow } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

interface CommentInputProps {
    currentUser?: {
        id: string;
        username: string;
        avatar_url?: string;
    } | null;
    parentId?: string | null;
    onSubmit: (content: object, parentId?: string | null) => Promise<void>;
    onCancel?: () => void;
    placeholder?: string;
    autoFocus?: boolean;
}

export function CommentInput({
    currentUser,
    parentId = null,
    onSubmit,
    onCancel,
    placeholder = "写下你的评论...",
    autoFocus = false,
}: CommentInputProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [justSent, setJustSent] = useState(false);
    const [isEditorReady, setIsEditorReady] = useState(false);
    const [hasContent, setHasContent] = useState(false);
    const [hasAiMention, setHasAiMention] = useState(false);
    const planeRef = useRef<SVGSVGElement | null>(null);
    const sentTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Build extensions for comment input
    const extensions = useMemo(() => [
        StarterKit.configure({
            codeBlock: false,
            horizontalRule: false,
            gapcursor: false,
        }),
        Placeholder.configure({
            placeholder: placeholder,
        }),
        Mathematics.configure({
            katexOptions: {
                strict: "ignore",
                throwOnError: false,
            },
        }),
        Mention,
    ] as any, [placeholder]);

    const editor = useEditor({
        extensions,
        content: "",
        autofocus: autoFocus,
        immediatelyRender: false,
        editorProps: {
            attributes: {
                class: "prose prose-sm dark:prose-invert max-w-none focus:outline-none min-h-[60px] p-3",
            },
        },
        onUpdate: ({ editor }) => {
            setHasContent(!editor.isEmpty);
            const json = editor.getJSON();
            const jsonStr = JSON.stringify(json);
            setHasAiMention(jsonStr.includes("Scholarly AI") || jsonStr.includes("00000000-0000-0000-0000-0000000000a1"));
        },
        onCreate: () => {
            setIsEditorReady(true);
        },
    });

    // 预热 @ 候选人列表（零延迟秒出）
    useEffect(() => {
        preloadMentionCandidates();
        return () => {
            if (sentTimerRef.current) clearTimeout(sentTimerRef.current);
        };
    }, []);

    // 确保编辑器状态同步
    useEffect(() => {
        if (editor) {
            setIsEditorReady(true);
            setHasContent(!editor.isEmpty);
            const json = editor.getJSON();
            const jsonStr = JSON.stringify(json);
            setHasAiMention(jsonStr.includes("Scholarly AI") || jsonStr.includes("00000000-0000-0000-0000-0000000000a1"));
        }
    }, [editor]);

    /** UI Moments 纸飞机蓄力起飞与柔和归位 */
    const playPaperPlaneTakeoff = () => {
        const plane = planeRef.current;
        if (!plane || prefersReducedMotionNow() || typeof plane.animate !== "function") return;
        plane.animate(
            [
                { transform: "translate3d(0, 0, 0) rotate(0deg) scale(1)", opacity: 1 },
                { transform: "translate3d(-3px, 2px, 0) rotate(6deg) scale(0.96)", opacity: 1, offset: 0.2 },
                { transform: "translate3d(38px, -24px, 0) rotate(-14deg) scale(0.55)", opacity: 0 },
            ],
            { duration: 440, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "forwards" }
        );
    };

    const playPaperPlaneReturn = () => {
        const plane = planeRef.current;
        if (!plane || prefersReducedMotionNow() || typeof plane.animate !== "function") return;
        plane.animate(
            [
                { transform: "translate3d(-26px, 12px, 0) rotate(10deg) scale(0.6)", opacity: 0 },
                { transform: "translate3d(0, 0, 0) rotate(0deg) scale(1)", opacity: 1 },
            ],
            { duration: 400, easing: "cubic-bezier(0.2, 0.8, 0.3, 1.15)", fill: "forwards" }
        );
    };

    const handleSubmit = async () => {
        if (!editor || editor.isEmpty) return;

        setIsSubmitting(true);
        try {
            const content = JSON.parse(JSON.stringify(editor.getJSON()));
            await onSubmit(content, parentId);
            editor.commands.clearContent();
            setHasContent(false);
            setHasAiMention(false);
            setJustSent(true);
            playPaperPlaneTakeoff();
            if (sentTimerRef.current) clearTimeout(sentTimerRef.current);
            sentTimerRef.current = setTimeout(() => {
                setJustSent(false);
                playPaperPlaneReturn();
            }, 1100);
        } catch (error) {
            console.error("Failed to submit comment:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const toggleBold = () => {
        (editor?.chain().focus() as any).toggleBold?.().run();
    };

    const triggerMention = () => {
        editor?.chain().focus().insertContent("@").run();
    };

    const userInitials = currentUser?.username?.slice(0, 2).toUpperCase() || "?";

    if (!currentUser) {
        return (
            <div className="rounded-2xl border-0 bg-zinc-900/[0.04] dark:bg-white/[0.05] p-4 text-center shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.7)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.08)]">
                <p className="text-sm text-muted-foreground font-medium">
                    请先登录后发表评论
                </p>
            </div>
        );
    }

    const activeLabel = isSubmitting ? "发送中" : justSent ? "已发表" : "发表";

    return (
        <div className="rounded-2xl border-0 overflow-hidden bg-white/75 dark:bg-zinc-900/60 backdrop-blur-xl shadow-[0_8px_32px_-4px_rgba(0,0,0,0.06),inset_0_1px_0.5px_rgba(255,255,255,0.85)] dark:shadow-[0_8px_32px_-4px_rgba(0,0,0,0.4),inset_0_1px_0.5px_rgba(255,255,255,0.12)]">
            <div className="flex gap-3 p-3">
                <Avatar className="h-8 w-8 flex-shrink-0 border-0 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.85)]">
                    <AvatarImage src={currentUser.avatar_url} alt={currentUser.username} />
                    <AvatarFallback className="bg-zinc-200/70 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 text-xs font-medium">
                        {userInitials}
                    </AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                    {!isEditorReady ? (
                        <div className="rounded-xl border-0 bg-zinc-100/70 dark:bg-white/[0.04] h-[84px] flex items-center justify-center">
                            <LiquidLoader variant="tide-ring" size={16} className="text-muted-foreground" label="编辑器加载中" />
                        </div>
                    ) : (
                        <EditorContent
                            editor={editor}
                            className="rounded-xl border-0 bg-zinc-100/65 dark:bg-white/[0.04] shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)] focus-within:bg-white/90 dark:focus-within:bg-white/[0.07] focus-within:shadow-[0_0_0_2px_rgba(14,165,233,0.22),inset_0_1px_1px_rgba(255,255,255,0.85)] transition-[background-color,box-shadow] duration-150"
                        />
                    )}
                </div>
            </div>

            {/* 工具栏和提交按钮 */}
            <div className="flex items-center justify-between px-3 pb-3 gap-2 flex-wrap sm:flex-nowrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full"
                        onClick={toggleBold}
                        title="加粗"
                        disabled={!isEditorReady}
                    >
                        <Bold className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full text-primary [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary/10"
                        onClick={triggerMention}
                        title="提及学者或呼出 AI (@)"
                        disabled={!isEditorReady}
                    >
                        <AtSign className="h-4 w-4" />
                    </Button>
                    <span className="text-xs text-muted-foreground hidden md:inline">
                        支持 <code className="bg-zinc-200/60 dark:bg-white/[0.08] px-1.5 py-0.5 rounded-full text-[11px]">$公式$</code> 与 <code className="bg-zinc-200/60 dark:bg-white/[0.08] px-1.5 py-0.5 rounded-full text-[11px]">@用户</code>
                    </span>
                    {hasAiMention && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-600 dark:text-violet-300 bg-violet-500/10 border-0 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.65)] px-2.5 py-0.5 rounded-full animate-in fade-in duration-150">
                            <Sparkles className="h-3 w-3 text-violet-500" />
                            <span>呼出 Scholarly AI（8+ 积分）</span>
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    {onCancel && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={onCancel}
                            disabled={isSubmitting}
                        >
                            取消
                        </Button>
                    )}
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={isSubmitting || !isEditorReady || !hasContent}
                        className={cn(
                            "relative inline-grid place-items-center overflow-hidden rounded-full border-0 h-8 px-4 text-xs font-medium select-none cursor-pointer outline-none",
                            "transition-[transform,background-color,color,box-shadow,opacity] duration-150 ease-[var(--ease-out-snappy)] active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50",
                            justSent
                                ? "bg-emerald-500/18 text-emerald-700 dark:text-emerald-300 shadow-[0_0_14px_rgba(16,185,129,0.22),inset_0_1px_0.5px_rgba(255,255,255,0.7)] !opacity-100"
                                : "bg-zinc-950/85 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-zinc-900/95 text-white shadow-[0_4px_16px_-2px_rgba(0,0,0,0.28),inset_0_1px_1px_rgba(255,255,255,0.38)] dark:bg-white/92 dark:[@media(hover:hover)_and_(pointer:fine)]:hover:bg-white dark:text-zinc-950"
                        )}
                    >
                        {/* 锁死胶囊宽度：零布局跳动 */}
                        <span
                            aria-hidden="true"
                            className="invisible col-start-1 row-start-1 inline-flex items-center gap-1.5 pointer-events-none whitespace-nowrap"
                        >
                            <span className="h-3.5 w-3.5 shrink-0" />
                            <span>已发表</span>
                        </span>
                        <span className="col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
                            {isSubmitting ? (
                                <LiquidLoader variant="tide-ring" size={14} className="text-current" label="发送中" />
                            ) : (
                                <svg
                                    ref={planeRef}
                                    viewBox="0 0 20 20"
                                    className={cn(
                                        "h-3.5 w-3.5 shrink-0 fill-none stroke-current will-change-transform transition-opacity duration-150",
                                        justSent && "opacity-0"
                                    )}
                                    strokeWidth={1.8}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="M17.5 2.5 9 11M17.5 2.5l-5 15-3.5-6.5L2.5 7.5l15-5Z" />
                                </svg>
                            )}
                            <span>{activeLabel}</span>
                        </span>
                        <span className="sr-only" aria-live="polite">
                            {activeLabel}
                        </span>
                    </button>
                </div>
            </div>
        </div>
    );
}

export default CommentInput;
