"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Bookmark,
  Eye,
  Heart,
  MessageCircle,
  Star,
} from "lucide-react";
import { MathText } from "@/components/ui/math-text";
import { DissolvingDivider, GlassStageCard } from "../ActShell";
import { MOTION_EASINGS } from "@/lib/motion-tokens";
import type { AnnualReportRecord } from "@/lib/annual-2026/types";

interface SceneProps {
  report: AnnualReportRecord;
}

function formatDateCn(iso: string): string {
  const d = new Date(iso);

  if (Number.isNaN(d.getTime())) return "2026";

  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

function resolveMasterpieceHeading(
  isCreator: boolean,
  isSitePick?: boolean,
): string {
  if (isCreator) return "你本年度最具共鸣的代表作";
  if (isSitePick) return "为你呈递 2026 全站口碑之作";

  return "你曾在这一年驻足珍藏的精华";
}

export function Scene4Masterpiece({ report }: Readonly<SceneProps>) {
  const reduced = Boolean(useReducedMotion());
  const isCreator =
    report.tier === "creator" && Boolean(report.report_data.top_post);
  const article = isCreator
    ? report.report_data.top_post
    : report.report_data.favorite_post;
  const enterY = reduced ? 0 : 18;
  const heading = resolveMasterpieceHeading(isCreator, article?.is_site_pick);
  const totalResonance = article
    ? article.like_count + article.comment_count + article.bookmark_count
    : 0;
  const engagementRate =
    article && article.view_count > 0
      ? Math.min(100, Math.round((totalResonance / article.view_count) * 100))
      : 0;

  return (
    <div className="w-full max-w-3xl mx-auto px-5">
      <motion.div
        initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{ duration: 0.5, ease: MOTION_EASINGS.appleSpringEase }}
        className="text-center mb-5 sm:mb-7"
      >
        <p className="text-xs font-medium tracking-[0.16em] text-amber-200/80 uppercase">
          {isCreator ? "Chapter 04 · 年度代表作" : "Chapter 04 · 年度挚爱发现"}
        </p>
        <h2 className="mt-2 text-2xl sm:text-4xl font-semibold text-white tracking-tight">
          {heading}
        </h2>
      </motion.div>

      <motion.div
        initial={{
          opacity: 0,
          transform: reduced ? "scale(1)" : "scale(0.94) translateY(16px)",
        }}
        animate={{ opacity: 1, transform: "scale(1) translateY(0px)" }}
        transition={{
          duration: 0.64,
          delay: 0.1,
          ease: MOTION_EASINGS.appleSpringEase,
        }}
      >
        {article ? (
          <GlassStageCard
            enableTilt
            auraColor="rgba(251, 191, 36, 0.28)"
            className="p-6 sm:p-9"
          >
            {/* Journal issue ribbon */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-medium bg-white/10 text-amber-100/90 tracking-wider">
                  VOL.01 · 2026
                </span>
                {article.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full text-xs font-medium bg-amber-400/16 text-amber-200 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.22)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                {isCreator && typeof article.pqs_score === "number" && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-amber-300/20 text-amber-100">
                    <Star
                      className="h-3 w-3 text-amber-300"
                      strokeWidth={1.75}
                    />
                    PQS {article.pqs_score}
                  </span>
                )}
                <span className="text-xs text-white/55 font-mono">
                  {formatDateCn(article.created_at)}
                </span>
              </div>
            </div>

            <h3 className="text-xl sm:text-3xl font-semibold text-white leading-snug tracking-tight">
              <MathText text={article.title} inlineOnly />
            </h3>

            <div className="mt-5 rounded-2xl bg-white/[0.045] p-4 sm:p-5 relative overflow-hidden shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.14)]">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-300 via-amber-500/50 to-transparent" />
              <p className="text-sm sm:text-base leading-relaxed text-amber-50/88 pl-2 line-clamp-4">
                <MathText text={article.snippet} inlineOnly={false} />
              </p>
            </div>

            {/* Four frosted metric pills */}
            <div className="mt-5 grid grid-cols-4 gap-2.5">
              <div className="rounded-2xl bg-white/[0.05] py-2.5 px-2 text-center">
                <Heart
                  className="h-3.5 w-3.5 mx-auto text-rose-300"
                  strokeWidth={1.75}
                />
                <p className="mt-1 text-base font-semibold font-mono text-white">
                  {article.like_count}
                </p>
                <p className="text-[10px] text-white/50">赞同</p>
              </div>
              <div className="rounded-2xl bg-white/[0.05] py-2.5 px-2 text-center">
                <Bookmark
                  className="h-3.5 w-3.5 mx-auto text-amber-300"
                  strokeWidth={1.75}
                />
                <p className="mt-1 text-base font-semibold font-mono text-white">
                  {article.bookmark_count}
                </p>
                <p className="text-[10px] text-white/50">珍藏</p>
              </div>
              <div className="rounded-2xl bg-white/[0.05] py-2.5 px-2 text-center">
                <MessageCircle
                  className="h-3.5 w-3.5 mx-auto text-sky-300"
                  strokeWidth={1.75}
                />
                <p className="mt-1 text-base font-semibold font-mono text-white">
                  {article.comment_count}
                </p>
                <p className="text-[10px] text-white/50">讨论</p>
              </div>
              <div className="rounded-2xl bg-white/[0.05] py-2.5 px-2 text-center">
                <Eye
                  className="h-3.5 w-3.5 mx-auto text-white/70"
                  strokeWidth={1.75}
                />
                <p className="mt-1 text-base font-semibold font-mono text-white">
                  {article.view_count}
                </p>
                <p className="text-[10px] text-white/50">浏览</p>
              </div>
            </div>

            <DissolvingDivider className="my-5" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-amber-100/75">
                    共鸣转化率（赞藏评 / 浏览）
                  </span>
                  <span className="font-mono text-amber-200">
                    {engagementRate}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/[0.09] overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-100 origin-left"
                    initial={{ transform: "scaleX(0)" }}
                    animate={{
                      transform: `scaleX(${Math.max(0.06, engagementRate / 100)})`,
                    }}
                    transition={{
                      duration: reduced ? 0 : 0.85,
                      delay: reduced ? 0 : 0.3,
                      ease: MOTION_EASINGS.appleSpringEase,
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {!isCreator && article.author_username && (
                  <span className="text-xs text-white/60">
                    作者：{article.author_username}
                  </span>
                )}
                <Link
                  href={`/posts/${article.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium bg-white/95 text-zinc-950 hover:bg-white transition-transform duration-150 hover:scale-[1.03] active:scale-[0.97] shadow-[inset_0_1px_1px_rgba(255,255,255,1)]"
                >
                  重温原文
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            </div>
          </GlassStageCard>
        ) : (
          <GlassStageCard className="p-9 text-center">
            <p className="text-lg font-medium text-white">
              第一篇代表作正在酝酿之中
            </p>
            <p className="mt-2 text-sm text-white/65">
              2027 年，来 Scholarly 写下属于你的第一束公式与论证之光吧。
            </p>
          </GlassStageCard>
        )}
      </motion.div>
    </div>
  );
}
