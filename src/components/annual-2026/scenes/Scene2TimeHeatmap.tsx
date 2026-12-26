"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CalendarDays, Clock, Flame } from "lucide-react";
import { AnimatedCounter } from "../AnimatedCounter";
import { DissolvingDivider, GlassStageCard } from "../ActShell";
import { MOTION_EASINGS } from "@/lib/motion-tokens";
import type { AnnualReportRecord } from "@/lib/annual-2026/types";

interface SceneProps {
  report: AnnualReportRecord;
}

const HEAT_LEVEL_CLASSES = [
  "bg-white/[0.06]",
  "bg-cyan-400/30",
  "bg-cyan-400/55",
  "bg-cyan-300/75",
  "bg-sky-200",
] as const;

function computeQuarterlyAndWeekend(
  heatmap: readonly { date: string; count: number }[],
) {
  const quarters = [0, 0, 0, 0];
  let weekendEvents = 0;
  let totalEvents = 0;

  for (const item of heatmap) {
    const d = new Date(`${item.date}T00:00:00Z`);

    if (Number.isNaN(d.getTime())) continue;

    const qIdx = Math.min(3, Math.floor(d.getUTCMonth() / 3));
    quarters[qIdx] += item.count;
    totalEvents += item.count;
    const dow = d.getUTCDay();

    if (dow === 0 || dow === 6) weekendEvents += item.count;
  }

  let bestQuarter = 0;

  for (let i = 1; i < 4; i += 1) {
    if (quarters[i] > quarters[bestQuarter]) bestQuarter = i;
  }

  const weekendShare =
    totalEvents > 0 ? Math.round((weekendEvents / totalEvents) * 100) : 0;
  const rhythmNote =
    totalEvents === 0
      ? "等待你的第一道时间刻痕"
      : weekendShare >= 42
        ? `周末沉浸占比 ${weekendShare}%`
        : `工作日稳步推进 ${100 - weekendShare}%`;

  return {
    quarters,
    bestQuarter,
    maxQuarter: Math.max(1, ...quarters),
    rhythmNote,
    totalEvents,
  };
}

function RadialClock({
  hourly,
  peakHour,
  reduced,
}: Readonly<{
  hourly: readonly number[];
  peakHour: number | null;
  reduced: boolean;
}>) {
  const maxVal = Math.max(1, ...hourly);
  const cx = 110;
  const cy = 110;
  const innerR = 54;

  return (
    <div className="relative flex items-center justify-center">
      <svg
        viewBox="0 0 220 220"
        className="w-48 h-48 sm:w-56 sm:h-56 overflow-visible"
      >
        <circle
          cx={cx}
          cy={cy}
          r={innerR - 4}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1"
        />
        {/* Slowly sweeping celestial clock ring */}
        <motion.circle
          cx={cx}
          cy={cy}
          r={innerR + 48}
          fill="none"
          stroke="rgba(103, 232, 249, 0.22)"
          strokeWidth="1"
          strokeDasharray="6 14"
          style={{ transformOrigin: `${cx}px ${cy}px` }}
          animate={reduced ? undefined : { rotate: 360 }}
          transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
        />
        {hourly.map((val, hour) => {
          const angle = ((hour - 6) / 24) * Math.PI * 2;
          const barLen = 8 + (val / maxVal) * 35;
          const x1 = cx + Math.cos(angle) * innerR;
          const y1 = cy + Math.sin(angle) * innerR;
          const x2 = cx + Math.cos(angle) * (innerR + barLen);
          const y2 = cy + Math.sin(angle) * (innerR + barLen);
          const isPeak = peakHour === hour && val > 0;
          const intensity = val === 0 ? 0.16 : 0.35 + (val / maxVal) * 0.65;

          return (
            <g key={hour}>
              <motion.line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={
                  isPeak
                    ? "#fde68a"
                    : `rgba(103, 232, 249, ${intensity.toFixed(2)})`
                }
                strokeWidth={isPeak ? 6 : 3.5}
                strokeLinecap="round"
                initial={{ opacity: reduced ? 1 : 0 }}
                animate={{ opacity: 1 }}
                transition={{
                  duration: 0.36,
                  delay: reduced ? 0 : 0.08 + hour * 0.022,
                  ease: MOTION_EASINGS.snappy,
                }}
              />
              {isPeak && <circle cx={x2} cy={y2} r="3.5" fill="#fef3c7" />}
            </g>
          );
        })}
        <text
          x={cx}
          y={cy - 92}
          textAnchor="middle"
          fill="rgba(255,255,255,0.45)"
          fontSize="9.5"
        >
          00
        </text>
        <text
          x={cx + 96}
          y={cy + 3}
          textAnchor="middle"
          fill="rgba(255,255,255,0.45)"
          fontSize="9.5"
        >
          06
        </text>
        <text
          x={cx}
          y={cy + 100}
          textAnchor="middle"
          fill="rgba(255,255,255,0.45)"
          fontSize="9.5"
        >
          12
        </text>
        <text
          x={cx - 96}
          y={cy + 3}
          textAnchor="middle"
          fill="rgba(255,255,255,0.45)"
          fontSize="9.5"
        >
          18
        </text>
        <text
          x={cx}
          y={cy - 3}
          textAnchor="middle"
          fill="rgba(224,242,254,0.95)"
          fontSize="13"
          fontWeight="600"
        >
          {peakHour === null
            ? "24h"
            : `${String(peakHour).padStart(2, "0")}:00`}
        </text>
        <text
          x={cx}
          y={cy + 12}
          textAnchor="middle"
          fill="rgba(186,230,253,0.65)"
          fontSize="9.5"
        >
          {peakHour === null ? "等待开启" : "灵感峰值"}
        </text>
      </svg>
    </div>
  );
}

function MiniHeatmapStrip({
  heatmap,
  reduced,
}: Readonly<{
  heatmap: readonly { date: string; count: number }[];
  reduced: boolean;
}>) {
  const byDate = new Map(heatmap.map((h) => [h.date, h.count]));
  const start = new Date("2026-01-01T00:00:00Z");
  const cells = Array.from({ length: 120 }, (_, i) => {
    const d = new Date(start.getTime() + i * 3 * 86_400_000);
    let bucketSum = 0;

    for (let offset = 0; offset < 3; offset += 1) {
      const sub = new Date(d.getTime() + offset * 86_400_000);
      bucketSum += byDate.get(sub.toISOString().slice(0, 10)) ?? 0;
    }

    return bucketSum;
  });

  const maxBucket = Math.max(1, ...cells);

  return (
    <div className="grid grid-cols-[repeat(20,minmax(0,1fr))] sm:grid-cols-[repeat(30,minmax(0,1fr))] gap-1">
      {cells.map((sum, idx) => {
        const level =
          sum === 0 ? 0 : Math.min(4, Math.ceil((sum / maxBucket) * 4));

        return (
          <motion.span
            key={idx}
            initial={{ opacity: reduced ? 1 : 0 }}
            animate={{ opacity: 1 }}
            transition={{
              duration: 0.25,
              delay: reduced ? 0 : (idx % 30) * 0.015,
            }}
            className={`h-2.5 rounded-[3px] ${HEAT_LEVEL_CLASSES[level]}`}
          />
        );
      })}
    </div>
  );
}

export function Scene2TimeHeatmap({ report }: Readonly<SceneProps>) {
  const reduced = Boolean(useReducedMotion());
  const { activity } = report.report_data;
  const hasActivity = activity.active_days > 0;
  const enterY = reduced ? 0 : 18;
  const seasonal = computeQuarterlyAndWeekend(activity.heatmap);

  return (
    <div className="w-full max-w-4xl mx-auto px-5">
      <motion.div
        initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{ duration: 0.5, ease: MOTION_EASINGS.appleSpringEase }}
        className="text-center mb-5 sm:mb-7"
      >
        <p className="text-xs font-medium tracking-[0.16em] text-cyan-200/80 uppercase">
          Chapter 02 · 时间与热力
        </p>
        <h2 className="mt-2 text-2xl sm:text-4xl font-semibold text-white tracking-tight">
          {hasActivity
            ? `2026 年，你有 ${activity.active_days} 天在这里发光`
            : "星夜已启，你的时间坐标正等待落笔"}
        </h2>
      </motion.div>

      <GlassStageCard
        auraColor="rgba(34, 211, 238, 0.22)"
        className="p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-6 items-center">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3.5">
              <div className="rounded-2xl bg-white/[0.055] p-4 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.18)]">
                <p className="text-xs font-medium text-cyan-100/75 flex items-center gap-1.5">
                  <Flame
                    className="h-3.5 w-3.5 text-amber-300"
                    strokeWidth={1.75}
                  />
                  最长连续活跃
                </p>
                <p className="mt-2 text-3xl font-semibold text-white font-mono">
                  <AnimatedCounter
                    value={activity.longest_streak}
                    suffix=" 天"
                  />
                </p>
                <p className="mt-1 text-[11px] text-white/55 truncate">
                  {activity.longest_streak_range ?? "2027 年静候开启"}
                </p>
              </div>

              <div className="rounded-2xl bg-white/[0.055] p-4 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.18)]">
                <p className="text-xs font-medium text-cyan-100/75 flex items-center gap-1.5">
                  <Clock
                    className="h-3.5 w-3.5 text-cyan-300"
                    strokeWidth={1.75}
                  />
                  累计互动频次
                </p>
                <p className="mt-2 text-3xl font-semibold text-white font-mono">
                  <AnimatedCounter value={activity.total_events} suffix=" 次" />
                </p>
                <p className="mt-1 text-[11px] text-white/55 truncate">
                  {activity.peak_day
                    ? `最燃日 ${activity.peak_day.date.slice(5)} (${activity.peak_day.count} 次)`
                    : "每次驻足都值得记录"}
                </p>
              </div>
            </div>

            {/* Quarterly energy bar breakdown */}
            <div className="rounded-2xl bg-white/[0.045] p-4 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.14)]">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-medium text-cyan-100/80 flex items-center gap-1.5">
                  <CalendarDays
                    className="h-3.5 w-3.5 text-cyan-300"
                    strokeWidth={1.75}
                  />
                  四季活跃分布
                </span>
                <span className="text-[11px] text-amber-200/85 font-medium">
                  {seasonal.rhythmNote}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-3 items-end h-16">
                {seasonal.quarters.map((val, idx) => {
                  const ratio = Math.max(0.12, val / seasonal.maxQuarter);
                  const isBest = idx === seasonal.bestQuarter && val > 0;

                  return (
                    <div
                      key={idx}
                      className="flex flex-col items-center gap-1.5 h-full justify-end"
                    >
                      <motion.div
                        className={`w-full rounded-full origin-bottom ${
                          isBest
                            ? "bg-gradient-to-t from-cyan-400/70 to-amber-200"
                            : "bg-cyan-300/35"
                        }`}
                        style={{ height: "42px" }}
                        initial={{ transform: "scaleY(0.12)" }}
                        animate={{
                          transform: `scaleY(${val === 0 ? 0.12 : ratio})`,
                        }}
                        transition={{
                          duration: reduced ? 0 : 0.72,
                          delay: reduced ? 0 : 0.2 + idx * 0.08,
                          ease: MOTION_EASINGS.appleSpringEase,
                        }}
                      />
                      <span className="text-[10px] font-mono text-white/60">
                        Q{idx + 1} · {val}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 px-1 text-xs text-cyan-100/78">
              <span>
                最常驻留：
                <span className="text-white font-medium">
                  {activity.peak_period_label}
                </span>
              </span>
              {hasActivity && seasonal.totalEvents > 0 && (
                <span className="font-mono text-amber-200/90 shrink-0">
                  Q{seasonal.bestQuarter + 1} 最燃
                </span>
              )}
            </div>
          </div>

          <RadialClock
            hourly={activity.hourly}
            peakHour={activity.peak_hour}
            reduced={reduced}
          />
        </div>

        <DissolvingDivider className="my-5" />

        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] text-white/55">
            <span>2026 年度活跃光带</span>
            <span>每格代表约 3 日</span>
          </div>
          <MiniHeatmapStrip heatmap={activity.heatmap} reduced={reduced} />
        </div>
      </GlassStageCard>
    </div>
  );
}
