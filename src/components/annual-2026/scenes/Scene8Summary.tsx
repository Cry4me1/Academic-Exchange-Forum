"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Download, Home, RotateCcw, Share2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ARCHETYPE_CATALOG } from "@/lib/annual-2026/archetypes";
import { GlassStageCard } from "../ActShell";
import { MOTION_EASINGS } from "@/lib/motion-tokens";
import type { AnnualReportRecord } from "@/lib/annual-2026/types";

interface Scene8Props {
  report: AnnualReportRecord;
  onJumpTo: (sceneIndex: number) => void;
  onOpenPoster: () => void;
  onReplay: () => void;
}

function getBestQuarterLabel(
  heatmap: readonly { date: string; count: number }[],
): string {
  const qs = [0, 0, 0, 0];

  for (const item of heatmap) {
    const d = new Date(`${item.date}T00:00:00Z`);

    if (!Number.isNaN(d.getTime()))
      qs[Math.min(3, Math.floor(d.getUTCMonth() / 3))] += item.count;
  }

  const best = qs.indexOf(Math.max(...qs));

  return Math.max(...qs) > 0 ? `Q${best + 1} 最燃` : "2027 启程";
}

export function Scene8Summary({
  report,
  onJumpTo,
  onOpenPoster,
  onReplay,
}: Readonly<Scene8Props>) {
  const reduced = Boolean(useReducedMotion());
  const {
    profile,
    activity,
    posts_stats: posts,
    social,
    domains,
  } = report.report_data;
  const archetype = ARCHETYPE_CATALOG[report.archetype_key];
  const isCreator = report.tier === "creator";
  const enterY = reduced ? 0 : 14;
  const bestQuarter = getBestQuarterLabel(activity.heatmap);

  const bentoCards = [
    {
      scene: 0,
      label: "创世坐标",
      value: `第 ${profile.scholar_rank ?? 1} 位`,
      sub: `运行第 ${report.platform_stats.days_since_launch} 天`,
    },
    {
      scene: 1,
      label: "活跃天数",
      value: `${activity.active_days} 天`,
      sub: `${bestQuarter} · 连胜 ${activity.longest_streak} 天`,
    },
    {
      scene: 2,
      label: isCreator ? "学术发帖" : "点亮星光",
      value: isCreator ? `${posts.post_count} 篇` : `${social.likes_given} 次`,
      sub: isCreator
        ? `PQS 均分 ${posts.avg_pqs}`
        : `珍藏 ${social.bookmarks_given} 篇`,
    },
    {
      scene: 2,
      label: isCreator ? "LaTeX 公式" : "思辨评论",
      value: isCreator
        ? `${posts.formula_count} 道`
        : `${social.comments_written} 条`,
      sub: isCreator
        ? `累计 ${posts.total_words.toLocaleString("zh-CN")} 字`
        : `采纳 ${social.accepted_answers} 次`,
    },
    {
      scene: 5,
      label: "同行共振",
      value: `${social.total_likes_received} 赞`,
      sub: `${social.unique_peers_interacted} 位公开共鸣同行`,
    },
    {
      scene: 3,
      label: isCreator ? "累计阅读" : "代表发现",
      value: isCreator ? posts.total_views.toLocaleString("zh-CN") : "年度精选",
      sub: isCreator
        ? `被珍藏 ${posts.total_bookmarks} 次`
        : (report.report_data.favorite_post?.title ?? "点开重温").slice(0, 12),
    },
    {
      scene: 4,
      label: "年度主阵地",
      value:
        domains[0]?.label ?? report.platform_stats.top_tags[0] ?? "综合学术",
      sub: `涉猎 ${domains.length} 个标签领域`,
    },
    {
      scene: 6,
      label: "学者人格",
      value: `${archetype.symbol} ${report.archetype_name}`,
      sub: `${profile.vip_title || `Lv${profile.vip_level}`} · 超越 ${report.report_data.exp_percentile}%`,
    },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto px-5">
      <motion.div
        initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{ duration: 0.45, ease: MOTION_EASINGS.appleSpringEase }}
        className="text-center mb-5 flex flex-col items-center"
      >
        <p className="text-xs font-medium tracking-[0.16em] text-sky-200/80 uppercase">
          Chapter 08 · 2026 元年终章档案
        </p>
        <div className="mt-2 inline-flex items-center gap-2.5">
          <Avatar className="h-9 w-9 ring-2 ring-white/25">
            <AvatarImage
              src={profile.avatar_url || undefined}
              alt={profile.username}
            />
            <AvatarFallback className="bg-sky-500/25 text-white text-xs font-medium">
              {profile.username.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            {profile.username} 的年度纪念卡
          </h2>
        </div>
        <p className="mt-1 text-[11px] text-white/50">
          点击任意卡片可回看对应章节
        </p>
      </motion.div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-3.5">
        {bentoCards.map((card, idx) => (
          <motion.button
            key={card.label}
            type="button"
            onClick={() => onJumpTo(card.scene)}
            initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
            animate={{ opacity: 1, transform: "translateY(0px)" }}
            transition={{
              duration: 0.42,
              delay: reduced ? 0 : 0.05 + idx * 0.04,
              ease: MOTION_EASINGS.appleSpringEase,
            }}
            className="text-left border-0 bg-transparent cursor-pointer group"
          >
            <GlassStageCard
              auraColor="rgba(186, 230, 253, 0.24)"
              className="p-4 h-full transition-transform duration-200 group-hover:scale-[1.02] group-active:scale-[0.98]"
            >
              <p className="text-[11px] font-medium text-white/55">
                {card.label}
              </p>
              <p className="mt-2 text-lg sm:text-xl font-semibold text-white font-mono truncate">
                {card.value}
              </p>
              <p className="mt-1 text-[11px] text-sky-100/65 truncate">
                {card.sub}
              </p>
            </GlassStageCard>
          </motion.button>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{
          duration: 0.48,
          delay: 0.34,
          ease: MOTION_EASINGS.appleSpringEase,
        }}
        className="mt-3.5"
      >
        <GlassStageCard className="p-4 sm:p-5">
          <p className="text-xs sm:text-sm leading-relaxed text-white/85 text-center">
            “{report.ai_epitaph}”
          </p>
        </GlassStageCard>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{
          duration: 0.48,
          delay: 0.42,
          ease: MOTION_EASINGS.appleSpringEase,
        }}
        className="mt-5 flex flex-wrap items-center justify-center gap-3"
      >
        {report.is_owner_view ? (
          <>
            <button
              type="button"
              onClick={onOpenPoster}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border-0 bg-white/95 text-zinc-950 font-medium text-sm shadow-[0_8px_28px_-4px_rgba(255,255,255,0.38),inset_0_1px_1px_rgba(255,255,255,1)] cursor-pointer transition-transform duration-150 hover:scale-[1.02] active:scale-[0.97]"
            >
              <Download className="h-4 w-4" strokeWidth={1.75} />
              导出高清海报 / 分享
            </button>
            <button
              type="button"
              onClick={onOpenPoster}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border-0 bg-white/[0.1] text-white font-medium text-sm backdrop-blur-xl shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.22)] cursor-pointer transition-colors hover:bg-white/[0.16] active:scale-[0.97]"
            >
              <Share2 className="h-4 w-4" strokeWidth={1.75} />
              公开链接设置
            </button>
          </>
        ) : (
          <Link
            href="/annual-2026"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border-0 bg-white/95 text-zinc-950 font-medium text-sm shadow-[0_8px_28px_-4px_rgba(255,255,255,0.38),inset_0_1px_1px_rgba(255,255,255,1)] transition-transform duration-150 hover:scale-[1.02] active:scale-[0.97]"
          >
            开启我的 2026 年度报告
          </Link>
        )}

        <button
          type="button"
          onClick={onReplay}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border-0 bg-white/[0.07] text-white/85 font-medium text-sm backdrop-blur-xl shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.16)] cursor-pointer transition-colors hover:bg-white/[0.13] active:scale-[0.97]"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          重看剧场
        </button>

        <Link
          href={report.is_owner_view ? "/dashboard" : "/"}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border-0 bg-white/[0.07] text-white/85 font-medium text-sm backdrop-blur-xl shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.16)] transition-colors hover:bg-white/[0.13] active:scale-[0.97]"
        >
          <Home className="h-3.5 w-3.5" strokeWidth={1.75} />
          返回{report.is_owner_view ? "首页" : " Scholarly"}
        </Link>
      </motion.div>
    </div>
  );
}
