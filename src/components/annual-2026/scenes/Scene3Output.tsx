"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  Bookmark,
  FileText,
  Heart,
  MessageSquare,
  Sigma,
  Sparkles,
} from "lucide-react";
import { AnimatedCounter } from "../AnimatedCounter";
import { DissolvingDivider, GlassStageCard } from "../ActShell";
import { MOTION_EASINGS } from "@/lib/motion-tokens";
import type { AnnualReportRecord } from "@/lib/annual-2026/types";

interface SceneProps {
  report: AnnualReportRecord;
}

export function Scene3Output({ report }: Readonly<SceneProps>) {
  const reduced = Boolean(useReducedMotion());
  const { posts_stats: posts, social, domains } = report.report_data;
  const isCreator = report.tier === "creator";
  const enterY = reduced ? 0 : 18;
  const readMins = Math.max(1, Math.round(posts.total_words / 400));
  const avgFormulas =
    posts.post_count > 0
      ? (posts.formula_count / posts.post_count).toFixed(1)
      : "0";
  const avgViewsPerPost =
    posts.post_count > 0 ? Math.round(posts.total_views / posts.post_count) : 0;

  const creatorCards = [
    {
      label: "有效学术发帖",
      value: posts.post_count,
      suffix: " 篇",
      sub: `篇均吸引 ${avgViewsPerPost} 次阅读`,
      icon: FileText,
    },
    {
      label: "累计书写字数",
      value: posts.total_words,
      suffix: " 字",
      sub: `≈ ${posts.essay_equivalents} 篇短论 · 精读约 ${readMins} 分钟`,
      icon: Sparkles,
    },
    {
      label: "写下 LaTeX 公式",
      value: posts.formula_count,
      suffix: " 个",
      sub:
        posts.total_theorems > 0
          ? `篇均 ${avgFormulas} 道 · 含 ${posts.total_theorems} 个定理块`
          : `篇均 ${avgFormulas} 道优雅符号推导`,
      icon: Sigma,
    },
  ];

  const explorerCards = [
    {
      label: "点亮的赞同星光",
      value: social.likes_given,
      suffix: " 次",
      sub: "每一次肯定都在滋养社区",
      icon: Heart,
    },
    {
      label: "珍藏的精华文章",
      value: social.bookmarks_given,
      suffix: " 篇",
      sub: "悄悄构筑专属知识库",
      icon: Bookmark,
    },
    {
      label: "留下的思辨评论",
      value: social.comments_written,
      suffix: " 条",
      sub: `触及 ${domains.length} 个学术领域标签`,
      icon: MessageSquare,
    },
  ];

  const cards = isCreator ? creatorCards : explorerCards;
  const pqsRatio = Math.max(0, Math.min(100, Number(posts.avg_pqs || 0)));

  return (
    <div className="w-full max-w-4xl mx-auto px-5">
      <motion.div
        initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{ duration: 0.5, ease: MOTION_EASINGS.appleSpringEase }}
        className="text-center mb-5 sm:mb-7"
      >
        <p className="text-xs font-medium tracking-[0.16em] text-amber-200/80 uppercase">
          {isCreator ? "Chapter 03 · 学术产出" : "Chapter 03 · 探索足迹"}
        </p>
        <h2 className="mt-2 text-2xl sm:text-4xl font-semibold text-white tracking-tight">
          {isCreator
            ? "每一次落笔，都在扩展知识的边界"
            : "静水流深，每一次阅读与珍藏都在蓄力"}
        </h2>
      </motion.div>

      <GlassStageCard
        auraColor="rgba(245, 158, 11, 0.25)"
        className="p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
          {cards.map((card, idx) => {
            const Icon = card.icon;

            return (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
                animate={{ opacity: 1, transform: "translateY(0px)" }}
                transition={{
                  duration: 0.5,
                  delay: reduced ? 0 : 0.08 + idx * 0.09,
                  ease: MOTION_EASINGS.appleSpringEase,
                }}
                className="rounded-2xl bg-white/[0.055] p-5 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.2)] flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-amber-100/80">
                    {card.label}
                  </span>
                  <span className="h-8.5 w-8.5 rounded-full bg-amber-400/18 flex items-center justify-center text-amber-200 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.28)]">
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                </div>
                <p className="mt-4 text-3xl sm:text-4xl font-semibold text-white font-mono">
                  <AnimatedCounter value={card.value} suffix={card.suffix} />
                </p>
                <p className="mt-2 text-xs text-white/62">{card.sub}</p>
              </motion.div>
            );
          })}
        </div>

        <DissolvingDivider className="my-6" />

        {isCreator ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <span className="font-medium text-amber-100/90">
                  PQS 帖子质量均分
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-400/18 text-amber-200">
                  超越全站 {report.report_data.post_percentile}% 学者
                </span>
              </div>
              <span className="font-mono font-medium text-amber-300">
                <AnimatedCounter
                  value={posts.avg_pqs}
                  decimals={1}
                  suffix=" / 100"
                />
              </span>
            </div>
            <div className="relative h-3 w-full rounded-full bg-white/[0.09] overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-amber-600/85 via-amber-300 to-yellow-100 origin-left shadow-[0_0_20px_rgba(251,191,36,0.5)]"
                initial={{ transform: "scaleX(0)" }}
                animate={{ transform: `scaleX(${pqsRatio / 100})` }}
                transition={{
                  duration: reduced ? 0 : 0.95,
                  delay: reduced ? 0 : 0.25,
                  ease: MOTION_EASINGS.appleSpringEase,
                }}
              />
            </div>
            <div className="grid grid-cols-3 gap-3 text-center pt-1">
              <div className="rounded-2xl bg-white/[0.04] py-2.5 px-2">
                <p className="text-base sm:text-lg font-semibold font-mono text-white">
                  <AnimatedCounter value={posts.total_views} />
                </p>
                <p className="text-[10px] text-white/55">累计阅读</p>
              </div>
              <div className="rounded-2xl bg-white/[0.04] py-2.5 px-2">
                <p className="text-base sm:text-lg font-semibold font-mono text-amber-200">
                  <AnimatedCounter value={posts.total_bookmarks} />
                </p>
                <p className="text-[10px] text-white/55">被同行珍藏</p>
              </div>
              <div className="rounded-2xl bg-white/[0.04] py-2.5 px-2">
                <p className="text-base sm:text-lg font-semibold font-mono text-sky-200">
                  <AnimatedCounter value={posts.total_comments} />
                </p>
                <p className="text-[10px] text-white/55">引发讨论</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-amber-100/80">
            <span>
              创世元年全站共诞生{" "}
              <span className="font-mono text-amber-200 font-medium">
                {report.platform_stats.total_posts_2026}
              </span>{" "}
              篇学术论述，感谢你的每一次驻足与见证。
            </span>
            <span className="text-xs text-white/55">
              2027 年，期待你的第一篇灵感手记
            </span>
          </div>
        )}
      </GlassStageCard>
    </div>
  );
}
