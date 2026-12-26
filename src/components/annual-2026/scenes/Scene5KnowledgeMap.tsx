"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Compass } from "lucide-react";
import { AnimatedCounter } from "../AnimatedCounter";
import { DissolvingDivider, GlassStageCard } from "../ActShell";
import { MOTION_EASINGS } from "@/lib/motion-tokens";
import { toShortChineseDomain } from "@/components/profile/analytics/analytics-utils";
import type { AnnualReportRecord } from "@/lib/annual-2026/types";

interface SceneProps {
  report: AnnualReportRecord;
}

const DEFAULT_AXES = ["数学", "计算机", "人工智能", "物理", "工程", "哲学"];

function resolveDomainPersona(topShare: number, domainCount: number): string {
  if (domainCount <= 1) return "聚光灯探索者 · 专注单一核心航道";
  if (topShare >= 55) return "主峰深耕型 · 在核心领域筑起高墙";
  if (domainCount >= 4) return "博采众长型 · 自由穿梭多个学科星系";

  return "双核共振型 · 在交叉地带碰撞灵感";
}

function RadarPolygon({
  labels,
  ratios,
  activeIndex,
  reduced,
}: Readonly<{
  labels: readonly string[];
  ratios: readonly number[];
  activeIndex: number;
  reduced: boolean;
}>) {
  const cx = 150;
  const cy = 140;
  const maxR = 88;
  const count = labels.length;

  const pointAt = (idx: number, radiusRatio: number) => {
    const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;

    return {
      x: cx + Math.cos(angle) * maxR * radiusRatio,
      y: cy + Math.sin(angle) * maxR * radiusRatio,
    };
  };

  const dataPoints = ratios.map((r, i) => pointAt(i, Math.max(0.14, r)));
  const dataPath = `${dataPoints
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ")} Z`;

  return (
    <svg
      viewBox="0 0 300 280"
      className="w-full max-w-[290px] h-auto mx-auto overflow-visible"
    >
      {[0.33, 0.66, 1].map((lvl) => (
        <polygon
          key={lvl}
          points={labels
            .map((_, i) => {
              const p = pointAt(i, lvl);

              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(" ")}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1"
        />
      ))}
      {labels.map((_, i) => {
        const p = pointAt(i, 1);

        return (
          <line
            key={`axis-${i}`}
            x1={cx}
            y1={cy}
            x2={p.x}
            y2={p.y}
            stroke={
              i === activeIndex
                ? "rgba(94,234,212,0.5)"
                : "rgba(255,255,255,0.1)"
            }
            strokeWidth={i === activeIndex ? "1.4" : "1"}
          />
        );
      })}
      <motion.path
        d={dataPath}
        fill="rgba(45, 212, 191, 0.25)"
        stroke="#5eead4"
        strokeWidth="2"
        strokeLinejoin="round"
        style={{ transformOrigin: `${cx}px ${cy}px` }}
        initial={{
          opacity: reduced ? 1 : 0,
          transform: reduced ? "scale(1)" : "scale(0.32)",
        }}
        animate={{ opacity: 1, transform: "scale(1)" }}
        transition={{
          duration: 0.78,
          delay: reduced ? 0 : 0.14,
          ease: MOTION_EASINGS.appleSpringEase,
        }}
      />
      {dataPoints.map((p, i) => (
        <motion.circle
          key={`pt-${i}`}
          cx={p.x}
          cy={p.y}
          r={i === activeIndex ? 5 : 3.2}
          fill={i === activeIndex ? "#fde68a" : "#99f6e4"}
          initial={{ opacity: reduced ? 1 : 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: reduced ? 0 : 0.35 + i * 0.05 }}
        />
      ))}
      {labels.map((label, i) => {
        const p = pointAt(i, 1.24);

        return (
          <text
            key={`lbl-${label}-${i}`}
            x={p.x}
            y={p.y + 4}
            textAnchor="middle"
            fill={i === activeIndex ? "#fef3c7" : "rgba(204,251,241,0.88)"}
            fontSize="11.5"
            fontWeight="500"
          >
            {label}
          </text>
        );
      })}
    </svg>
  );
}

export function Scene5KnowledgeMap({ report }: Readonly<SceneProps>) {
  const reduced = Boolean(useReducedMotion());
  const { domains } = report.report_data;
  const platformTags = report.platform_stats.top_tags ?? [];
  const hasPersonalDomains = domains.length >= 2;
  const [activeIdx, setActiveIdx] = useState(0);
  const enterY = reduced ? 0 : 18;

  const radarItems = hasPersonalDomains
    ? domains.slice(0, 6)
    : platformTags.slice(0, 6).map((tag, idx) => ({
        tag,
        label: toShortChineseDomain(tag),
        posts_count: 0,
        comments_count: 0,
        likes_count: 0,
        score: Math.max(2, 6 - idx),
      }));

  const labels = radarItems.map((item) => item.label);
  const totalScore = Math.max(
    1,
    radarItems.reduce((s, i) => s + Number(i.score || 0), 0),
  );
  const maxScore = Math.max(1, ...radarItems.map((i) => Number(i.score || 0)));
  const ratios = radarItems.map((i) => Number(i.score || 0) / maxScore);
  const topShare = Math.round(
    (Number(radarItems[0]?.score ?? 0) / totalScore) * 100,
  );
  const focused = radarItems[activeIdx] ?? radarItems[0];

  while (labels.length < 6) {
    const fallback =
      DEFAULT_AXES.find((a) => !labels.includes(a)) ??
      `领域${labels.length + 1}`;
    labels.push(fallback);
    ratios.push(0.18);
  }

  return (
    <div className="w-full max-w-4xl mx-auto px-5">
      <motion.div
        initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{ duration: 0.5, ease: MOTION_EASINGS.appleSpringEase }}
        className="text-center mb-5 sm:mb-7"
      >
        <p className="text-xs font-medium tracking-[0.16em] text-teal-200/80 uppercase">
          Chapter 05 · 知识版图
        </p>
        <h2 className="mt-2 text-2xl sm:text-4xl font-semibold text-white tracking-tight">
          {hasPersonalDomains
            ? `你的探索航迹点亮了 ${domains.length} 个领域`
            : "为你展开 2026 全站热门学术星座"}
        </h2>
      </motion.div>

      <GlassStageCard
        auraColor="rgba(45, 212, 191, 0.24)"
        className="p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 md:grid-cols-[1fr_1.15fr] gap-6 items-center">
          <RadarPolygon
            labels={labels.slice(0, 6)}
            ratios={ratios.slice(0, 6)}
            activeIndex={activeIdx}
            reduced={reduced}
          />

          <div className="space-y-4">
            <div className="rounded-2xl bg-white/[0.045] p-4 sm:p-5 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.16)]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-teal-200/85 flex items-center gap-1.5">
                  <Compass
                    className="h-3.5 w-3.5 text-teal-300"
                    strokeWidth={1.75}
                  />
                  {hasPersonalDomains ? "点击标签查看构成" : "全站年度热点"}
                </p>
                <span className="text-[11px] text-white/50">
                  占比 {topShare}% 榜首
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {radarItems.map((d, idx) => {
                  const selected = idx === activeIdx;

                  return (
                    <motion.button
                      key={`${d.tag}-${idx}`}
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      onMouseEnter={() => setActiveIdx(idx)}
                      initial={{
                        opacity: reduced ? 1 : 0,
                        transform: reduced ? "scale(1)" : "scale(0.92)",
                      }}
                      animate={{ opacity: 1, transform: "scale(1)" }}
                      transition={{
                        duration: 0.32,
                        delay: reduced ? 0 : 0.16 + idx * 0.05,
                      }}
                      className={`px-3.5 py-1.5 rounded-full font-medium text-xs border-0 cursor-pointer transition-colors ${
                        selected
                          ? "bg-teal-300/25 text-amber-100 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.34)]"
                          : "bg-white/[0.07] text-white/80 hover:bg-white/[0.12]"
                      }`}
                    >
                      #{d.label}
                    </motion.button>
                  );
                })}
              </div>

              {hasPersonalDomains && focused && (
                <>
                  <DissolvingDivider className="my-3.5" />
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-base font-semibold font-mono text-white">
                        {focused.posts_count}
                      </p>
                      <p className="text-[10px] text-white/55">发帖</p>
                    </div>
                    <div>
                      <p className="text-base font-semibold font-mono text-teal-200">
                        {focused.comments_count}
                      </p>
                      <p className="text-[10px] text-white/55">评论</p>
                    </div>
                    <div>
                      <p className="text-base font-semibold font-mono text-amber-200">
                        {focused.likes_count}
                      </p>
                      <p className="text-[10px] text-white/55">点赞</p>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="rounded-2xl bg-white/[0.045] p-4 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.12)]">
                <p className="text-[11px] text-white/60">跨学科广度</p>
                <p className="mt-1 text-2xl font-semibold text-white font-mono">
                  <AnimatedCounter value={domains.length} suffix=" 域" />
                </p>
              </div>
              <div className="rounded-2xl bg-white/[0.045] p-4 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.12)]">
                <p className="text-[11px] text-white/60">学科气质</p>
                <p className="mt-1.5 text-xs font-medium text-teal-200 leading-snug">
                  {resolveDomainPersona(topShare, domains.length)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </GlassStageCard>
    </div>
  );
}
