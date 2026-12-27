"use client";

import { List, MessageSquare, Quote, Share2 } from "lucide-react";
import { LikeBurstButton } from "@/components/ui/like-burst-button";

interface MobileArticleBottomBarProps {
    isLiked: boolean;
    likeCount: number;
    isBookmarked: boolean;
    commentCount: number;
    onLike: (e: React.MouseEvent) => void;
    onBookmark: (e: React.MouseEvent) => void;
    onOpenToc: () => void;
    onOpenCitations?: () => void;
    onShare: () => void;
    onCommentClick: () => void;
}

export function MobileArticleBottomBar({
    isLiked,
    likeCount,
    isBookmarked,
    onLike,
    onBookmark,
    onOpenToc,
    onOpenCitations,
    onShare,
    onCommentClick,
}: MobileArticleBottomBarProps) {
    return (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-0 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-2xl shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.85),0_-8px_32px_-4px_rgba(0,0,0,0.06)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.15),0_-8px_32px_-4px_rgba(0,0,0,0.5)] pb-safe select-none">
            <div className="flex items-center justify-between h-13 px-3.5 gap-2">
                {/* 快捷发表学术评论输入胶囊 */}
                <button
                    type="button"
                    onClick={onCommentClick}
                    className="flex-1 min-w-0 h-8.5 px-3.5 rounded-full border-0 bg-zinc-100/80 dark:bg-zinc-900/80 flex items-center gap-2 text-xs text-zinc-400 dark:text-zinc-500 shadow-[inset_0_1px_1px_rgba(0,0,0,0.04)] active:scale-[0.98] transition-transform duration-150 cursor-pointer"
                >
                    <MessageSquare className="h-3.5 w-3.5 text-zinc-400 shrink-0" strokeWidth={1.8} />
                    <span className="truncate">写下你的学术见解...</span>
                </button>

                {/* 互动胶囊组 */}
                <div className="flex items-center gap-0.5 shrink-0">
                    <LikeBurstButton
                        variant="like"
                        active={isLiked}
                        count={likeCount}
                        showZero
                        onClick={onLike}
                        className="h-8.5 px-2.5"
                    />

                    <LikeBurstButton
                        variant="bookmark"
                        active={isBookmarked}
                        onClick={onBookmark}
                        className="h-8.5 w-8.5 px-0"
                    />

                    {/* 学术引用抽屉 */}
                    {onOpenCitations && (
                        <button
                            type="button"
                            onClick={onOpenCitations}
                            className="flex items-center justify-center h-8.5 w-8.5 rounded-full text-zinc-600 dark:text-zinc-400 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-zinc-100 dark:[@media(hover:hover)_and_(pointer:fine)]:hover:bg-zinc-800/60 border-0 active:scale-90 transition-[transform,background-color] duration-150 cursor-pointer"
                            title="学术引用与文献"
                            aria-label="学术引用与文献"
                        >
                            <Quote className="h-4 w-4" strokeWidth={1.8} />
                        </button>
                    )}

                    {/* 目录 */}
                    <button
                        type="button"
                        onClick={onOpenToc}
                        className="flex items-center justify-center h-8.5 w-8.5 rounded-full text-zinc-600 dark:text-zinc-400 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-zinc-100 dark:[@media(hover:hover)_and_(pointer:fine)]:hover:bg-zinc-800/60 border-0 active:scale-90 transition-[transform,background-color] duration-150 cursor-pointer"
                        title="查看大纲目录"
                        aria-label="查看大纲目录"
                    >
                        <List className="h-4 w-4" strokeWidth={1.8} />
                    </button>

                    {/* 分享 */}
                    <button
                        type="button"
                        onClick={onShare}
                        className="flex items-center justify-center h-8.5 w-8.5 rounded-full text-zinc-600 dark:text-zinc-400 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-zinc-100 dark:[@media(hover:hover)_and_(pointer:fine)]:hover:bg-zinc-800/60 border-0 active:scale-90 transition-[transform,background-color] duration-150 cursor-pointer"
                        title="分享卡片"
                        aria-label="分享卡片"
                    >
                        <Share2 className="h-4 w-4" strokeWidth={1.8} />
                    </button>
                </div>
            </div>
        </div>
    );
}
