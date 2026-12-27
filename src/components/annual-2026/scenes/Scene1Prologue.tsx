"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, BadgeCheck, Sparkles } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AnimatedCounter } from "../AnimatedCounter";
import { DissolvingDivider, GlassStageCard } from "../ActShell";
import { MOTION_EASINGS, prefersReducedMotionNow } from "@/lib/motion-tokens";
import type { AnnualReportRecord } from "@/lib/annual-2026/types";

interface SceneProps {
  report: AnnualReportRecord;
  onNext: () => void;
}

const LAUNCH_MS = new Date("2026-01-02T00:00:00+08:00").getTime();

function formatJoinDate(iso?: string): string {
  if (!iso) return "2026 年";

  const d = new Date(iso);

  if (Number.isNaN(d.getTime())) return "2026 年";

  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
}

function getGenesisTag(iso?: string): string {
  if (!iso) return "创世元年同行者";

  const diffDays = Math.floor(
    (new Date(iso).getTime() - LAUNCH_MS) / 86_400_000,
  );

  if (diffDays <= 0) return "早于正式上线抵达 · 先行者";
  if (diffDays <= 7) return `启航第 ${diffDays} 天加入 · 首周元老`;

  return `启航第 ${diffDays} 天加入星海`;
}

export function Scene1Prologue({ report, onNext }: Readonly<SceneProps>) {
  const reduced = Boolean(useReducedMotion());
  const { profile } = report.report_data;
  const platform = report.platform_stats;
  const enterY = reduced ? 0 : 20;
  const joinPercent =
    platform.total_users > 1
      ? Math.max(
          1,
          Math.round(
            ((platform.total_users - (profile.scholar_rank ?? 1)) /
              platform.total_users) *
              100,
          ),
        )
      : 100;

  return (
    <div className="w-full max-w-3xl mx-auto px-5 text-center flex flex-col items-center relative">
      {/* Monumental soft year glow halo */}
      <div
        className="pointer-events-none absolute -top-12 w-72 h-72 sm:w-96 sm:h-96 rounded-full blur-3xl opacity-35"
        style={{
          background:
            "radial-gradient(circle, rgba(56,189,248,0.5) 0%, rgba(99,102,241,0.18) 50%, transparent 75%)",
        }}
        aria-hidden="true"
      />

      <motion.div
        initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{ duration: 0.52, ease: MOTION_EASINGS.appleSpringEase }}
        className="relative inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.09] backdrop-blur-xl shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.3)] mb-6"
      >
        <Sparkles className="h-3.5 w-3.5 text-amber-300" strokeWidth={1.75} />
        <span className="text-[11px] font-medium tracking-[0.16em] text-sky-100 uppercase">
          Scholarly · 创世元年特辑
        </span>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, transform: reduced ? "scale(1)" : "scale(0.9)" }}
        animate={{ opacity: 1, transform: "scale(1)" }}
        transition={{
          duration: 0.78,
          delay: 0.06,
          ease: MOTION_EASINGS.appleSpringEase,
        }}
        className="relative select-none"
      >
        <h1 className="text-[82px] sm:text-[126px] leading-none font-semibold tracking-tight bg-gradient-to-b from-white via-sky-100 to-sky-400/55 bg-clip-text text-transparent font-mono drop-shadow-[0_12px_40px_rgba(56,189,248,0.32)]">
          2026
        </h1>
      </motion.div>

      {/* Personalized avatar greeting pill */}
      <motion.div
        initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{
          duration: 0.52,
          delay: 0.16,
          ease: MOTION_EASINGS.appleSpringEase,
        }}
        className="mt-4 inline-flex items-center gap-2.5 pl-1.5 pr-4 py-1 rounded-full bg-white/[0.08] backdrop-blur-xl shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.22)]"
      >
        <Avatar className="h-7 w-7 ring-1 ring-sky-200/40">
          <AvatarImage
            src={profile.avatar_url || undefined}
            alt={profile.username}
          />
          <AvatarFallback className="bg-sky-500/25 text-sky-100 text-[10px] font-medium">
            {profile.username.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <span className="text-sm sm:text-base font-medium text-white">
          {profile.username}
        </span>
        {profile.is_verified && (
          <BadgeCheck className="h-3.5 w-3.5 text-sky-300" strokeWidth={1.9} />
        )}
        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-sky-400/20 text-sky-100">
          {profile.vip_title || `Lv${profile.vip_level}`}
        </span>
      </motion.div>

      <motion.p
        initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{
          duration: 0.52,
          delay: 0.24,
          ease: MOTION_EASINGS.appleSpringEase,
        }}
        className="mt-3.5 text-sm sm:text-base text-sky-100/78 max-w-xl leading-relaxed"
      >
        自 2026 年 1 月 2 日启航至今，这座理性殿堂已运行{" "}
        <span className="text-amber-200 font-medium font-mono">
          {platform.days_since_launch}
        </span>{" "}
        天。你的创世元年星轨，此刻正式启封。
      </motion.p>

      <motion.div
        initial={{
          opacity: 0,
          transform: `translateY(${enterY}px) scale(0.96)`,
        }}
        animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
        transition={{
          duration: 0.65,
          delay: 0.32,
          ease: MOTION_EASINGS.appleSpringEase,
        }}
        className="w-full max-w-2xl mt-7"
      >
        <GlassStageCard
          enableTilt
          auraColor="rgba(56, 189, 248, 0.25)"
          className="p-6 sm:p-7"
        >
          <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="text-center sm:text-left space-y-1">
              <p className="text-[11px] font-medium text-sky-200/80 tracking-wide">
                创世学者编号 · {getGenesisTag(profile.created_at)}
              </p>
              <p className="text-3xl sm:text-4xl font-semibold text-white">
                第{" "}
                <AnimatedCounter
                  value={profile.scholar_rank ?? 1}
                  className="text-sky-300 font-mono"
                />{" "}
                位
              </p>
              <p className="text-xs text-white/60">
                于 {formatJoinDate(profile.created_at)} 踏入星海 · 早于全站{" "}
                <span className="text-sky-200 font-mono">{joinPercent}%</span>{" "}
                同行
              </p>
            </div>

            <div className="hidden sm:block w-[1px] h-16 bg-gradient-to-b from-transparent via-white/25 to-transparent" />
            <DissolvingDivider className="sm:hidden" />

            <div className="grid grid-cols-3 gap-5 text-center">
              <div>
                <p className="text-xl sm:text-2xl font-semibold text-white font-mono">
                  <AnimatedCounter value={platform.total_users} />
                </p>
                <p className="text-[11px] text-white/60 mt-0.5">同行学者</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-semibold text-white font-mono">
                  <AnimatedCounter value={platform.total_posts_2026} />
                </p>
                <p className="text-[11px] text-white/60 mt-0.5">年度论述</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-semibold text-white font-mono">
                  <AnimatedCounter value={platform.total_likes_2026} />
                </p>
                <p className="text-[11px] text-white/60 mt-0.5">星光点赞</p>
              </div>
            </div>
          </div>

          {platform.top_tags.length > 0 && (
            <>
              <DissolvingDivider className="my-4" />
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <span className="text-[10px] text-white/45 mr-1">元年热议</span>
                {platform.top_tags.slice(0, 5).map((tag, idx) => (
                  <motion.span
                    key={tag}
                    initial={{
                      opacity: reduced ? 1 : 0,
                      transform: reduced ? "none" : "translateY(6px)",
                    }}
                    animate={{ opacity: 1, transform: "translateY(0px)" }}
                    transition={{
                      duration: 0.35,
                      delay: reduced ? 0 : 0.48 + idx * 0.05,
                    }}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/[0.07] text-sky-100/80"
                  >
                    #{tag}
                  </motion.span>
                ))}
              </div>
            </>
          )}
        </GlassStageCard>
      </motion.div>

      <motion.button
        type="button"
        onPointerDown={(e) => {
          if (prefersReducedMotionNow()) return;
          const btn = e.currentTarget;
          const rect = btn.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          const size = Math.max(rect.width, rect.height) * 1.4;
          const ring = document.createElement("span");
          ring.setAttribute("aria-hidden", "true");
          ring.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${size}px;height:${size}px;margin-left:${-size / 2}px;margin-top:${-size / 2}px;border-radius:9999px;pointer-events:none;background:radial-gradient(circle,rgba(56,189,248,0.42) 0%,rgba(255,255,255,0.28) 45%,transparent 72%);opacity:0.85;transform:scale(0);`;
          btn.appendChild(ring);
          const anim = ring.animate?.(
            [
              { transform: "scale(0.08)", opacity: 0.78 },
              { transform: "scale(1.15)", opacity: 0 },
            ],
            { duration: 500, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
          );
          if (anim) {
            anim.onfinish = () => ring.remove();
            anim.oncancel = () => ring.remove();
          } else {
            ring.remove();
          }
        }}
        onClick={onNext}
        initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{
          duration: 0.5,
          delay: 0.5,
          ease: MOTION_EASINGS.appleSpringEase,
        }}
        whileHover={reduced ? undefined : { scale: 1.03 }}
        whileTap={{ scale: 0.96 }}
        className="relative overflow-hidden mt-7 inline-flex items-center gap-2 px-6 py-2.5 rounded-full border-0 bg-white/95 text-zinc-950 font-medium text-sm shadow-[0_8px_32px_-4px_rgba(125,211,252,0.5),inset_0_1px_1px_rgba(255,255,255,1)] cursor-pointer transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white"
      >
        <span className="relative z-10">开启我的 2026 回顾</span>
        <motion.span
          className="relative z-10"
          animate={reduced ? undefined : { y: [0, 2.5, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        >
          <ArrowDown className="h-4 w-4" strokeWidth={1.75} />
        </motion.span>
      </motion.button>
    </div>
  );
}
