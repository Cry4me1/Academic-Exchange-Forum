"use client";

import { useEffect, useRef } from "react";
import confetti from "canvas-confetti";
import { motion, useReducedMotion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { ARCHETYPE_CATALOG } from "@/lib/annual-2026/archetypes";
import { AnimatedCounter } from "../AnimatedCounter";
import { DissolvingDivider, GlassStageCard } from "../ActShell";
import { MOTION_EASINGS } from "@/lib/motion-tokens";
import type { AnnualReportRecord } from "@/lib/annual-2026/types";

interface SceneProps {
  report: AnnualReportRecord;
}

const LEVEL_THRESHOLDS = [0, 100, 400, 1200, 3000, 8000] as const;

export function Scene7Archetype({ report }: Readonly<SceneProps>) {
  const reduced = Boolean(useReducedMotion());
  const firedRef = useRef(false);
  const archetype = ARCHETYPE_CATALOG[report.archetype_key];
  const { profile, exp_percentile: expPercentile } = report.report_data;
  const enterY = reduced ? 0 : 18;

  const currentExp = profile.scholar_exp ?? 0;
  const curLv = Math.max(1, Math.min(6, profile.vip_level || 1));
  const nextGoal = curLv < 6 ? LEVEL_THRESHOLDS[curLv] : 8000;
  const prevGoal = LEVEL_THRESHOLDS[curLv - 1] ?? 0;
  const lvProgress =
    curLv >= 6
      ? 1
      : Math.max(
          0.08,
          Math.min(
            1,
            (currentExp - prevGoal) / Math.max(1, nextGoal - prevGoal),
          ),
        );

  const sentences = report.ai_epitaph
    .match(/[^。！？；]+[。！？；]?/g)
    ?.map((s) => s.trim())
    .filter(Boolean) ?? [report.ai_epitaph];

  useEffect(() => {
    if (firedRef.current) return;

    firedRef.current = true;

    if (!reduced && report.is_owner_view) {
      void confetti({
        particleCount: 54,
        spread: 76,
        origin: { y: 0.4 },
        colors: ["#fde68a", "#c4b5fd", "#7dd3fc", "#f9a8d4"],
        scalar: 0.9,
        disableForReducedMotion: true,
      });
    }
  }, [reduced, report.is_owner_view]);

  return (
    <div className="w-full max-w-3xl mx-auto px-5 text-center">
      <motion.div
        initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{ duration: 0.5, ease: MOTION_EASINGS.appleSpringEase }}
        className="mb-5"
      >
        <p className="text-xs font-medium tracking-[0.16em] text-violet-200/80 uppercase">
          Chapter 07 · 年度学者人格与跃迁
        </p>
      </motion.div>

      <motion.div
        initial={{
          opacity: 0,
          transform: reduced
            ? "scale(1)"
            : "perspective(1200px) rotateY(-12deg) scale(0.92)",
        }}
        animate={{
          opacity: 1,
          transform: "perspective(1200px) rotateY(0deg) scale(1)",
        }}
        transition={{
          duration: 0.78,
          delay: 0.08,
          ease: MOTION_EASINGS.appleSpringEase,
        }}
      >
        <GlassStageCard
          enableTilt
          auraColor={archetype.auraColor}
          className="p-7 sm:p-10"
        >
          {/* Floating emblem with rotating dashed starlight halo */}
          <div className="relative mx-auto w-28 h-28 flex items-center justify-center">
            <motion.svg
              viewBox="0 0 120 120"
              className="absolute inset-0 w-full h-full pointer-events-none"
              animate={reduced ? undefined : { rotate: 360 }}
              transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
            >
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="rgba(221,214,254,0.34)"
                strokeWidth="1"
                strokeDasharray="4 8"
              />
              <circle cx="60" cy="8" r="2.5" fill="#fde68a" />
              <circle cx="60" cy="112" r="2" fill="#7dd3fc" />
            </motion.svg>

            <motion.div
              initial={{
                opacity: 0,
                transform: reduced ? "scale(1)" : "scale(0.86)",
              }}
              animate={{ opacity: 1, transform: "scale(1)" }}
              transition={{
                duration: 0.65,
                delay: 0.16,
                ease: MOTION_EASINGS.appleSpringEase,
              }}
              className="relative h-20 w-20 sm:h-22 sm:w-22 rounded-3xl bg-white/[0.1] backdrop-blur-xl flex items-center justify-center shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.45),0_16px_52px_-8px_rgba(139,92,246,0.5)]"
            >
              <span
                className={`text-4xl sm:text-5xl font-serif select-none ${archetype.accentClass}`}
              >
                {archetype.symbol}
              </span>
            </motion.div>
          </div>

          <motion.h2
            initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
            animate={{ opacity: 1, transform: "translateY(0px)" }}
            transition={{
              duration: 0.5,
              delay: 0.24,
              ease: MOTION_EASINGS.appleSpringEase,
            }}
            className="mt-4 text-3xl sm:text-5xl font-semibold text-white tracking-tight"
          >
            {report.archetype_name}
          </motion.h2>

          <p className="mt-2 text-xs sm:text-sm text-violet-100/75">
            {archetype.tagline}
          </p>

          <DissolvingDivider className="my-5" />

          <div className="max-w-xl mx-auto">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-violet-200/80 mb-2.5">
              <Sparkles className="h-3 w-3 text-amber-200" strokeWidth={1.75} />
              {report.ai_epitaph_source === "ai"
                ? "AI 定制年度判词"
                : "2026 元年专属寄语"}
            </div>
            <p className="text-sm sm:text-base leading-[1.78] text-violet-50/92 font-normal">
              “
              {sentences.map((seg, idx) => (
                <motion.span
                  key={idx}
                  initial={{ opacity: reduced ? 1 : 0 }}
                  animate={{ opacity: 1 }}
                  transition={{
                    duration: 0.55,
                    delay: reduced ? 0 : 0.36 + idx * 0.26,
                    ease: MOTION_EASINGS.snappy,
                  }}
                >
                  {seg}
                </motion.span>
              ))}
              ”
            </p>
          </div>

          <DissolvingDivider className="my-5" />

          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-[11px] text-white/55">当前学者等级</p>
                <p className="mt-1 text-xl sm:text-2xl font-semibold text-white font-mono">
                  {profile.vip_title || `Lv${curLv}`}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-white/55">综合学术经验</p>
                <p className="mt-1 text-xl sm:text-2xl font-semibold text-violet-200 font-mono">
                  <AnimatedCounter value={currentExp} />
                </p>
              </div>
              <div>
                <p className="text-[11px] text-white/55">全站成长超越</p>
                <p className="mt-1 text-xl sm:text-2xl font-semibold text-amber-200 font-mono">
                  <AnimatedCounter value={expPercentile} suffix="%" />
                </p>
              </div>
            </div>

            <div className="space-y-1.5 pt-1 max-w-md mx-auto">
              <div className="flex items-center justify-between text-[10px] text-violet-100/65 font-mono">
                <span>Lv{curLv}</span>
                <span>
                  {curLv >= 6
                    ? "已登顶学术至尊荣誉"
                    : `距 Lv${curLv + 1} · ${currentExp}/${nextGoal} EXP`}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/[0.09] overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-violet-400 via-fuchsia-300 to-amber-200 origin-left shadow-[0_0_16px_rgba(196,181,253,0.45)]"
                  initial={{ transform: "scaleX(0)" }}
                  animate={{ transform: `scaleX(${lvProgress})` }}
                  transition={{
                    duration: reduced ? 0 : 0.95,
                    delay: reduced ? 0 : 0.45,
                    ease: MOTION_EASINGS.appleSpringEase,
                  }}
                />
              </div>
            </div>
          </div>
        </GlassStageCard>
      </motion.div>
    </div>
  );
}
