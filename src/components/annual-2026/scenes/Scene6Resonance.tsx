"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Award, Heart, MessageCircle, Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AnimatedCounter } from "../AnimatedCounter";
import { DissolvingDivider, GlassStageCard } from "../ActShell";
import { MOTION_EASINGS } from "@/lib/motion-tokens";
import type { AnnualReportRecord } from "@/lib/annual-2026/types";

interface SceneProps {
  report: AnnualReportRecord;
}

const ORBIT_COORDS = [
  { x: 18, y: 26 },
  { x: 82, y: 28 },
  { x: 50, y: 80 },
] as const;

export function Scene6Resonance({ report }: Readonly<SceneProps>) {
  const reduced = Boolean(useReducedMotion());
  const { social, profile } = report.report_data;
  const soulmates = social.soulmates ?? [];
  const hasSoulmates = soulmates.length > 0;
  const enterY = reduced ? 0 : 18;
  const totalEnergy = Math.max(
    1,
    social.likes_given + social.total_likes_received,
  );
  const receivedRatio = Math.round(
    (social.total_likes_received / totalEnergy) * 100,
  );

  const stats = [
    {
      label: "累计获赞",
      value: social.total_likes_received,
      icon: Heart,
      color: "text-rose-300",
    },
    {
      label: "收获评论",
      value: social.comments_received,
      icon: MessageCircle,
      color: "text-pink-200",
    },
    {
      label: "采纳回答",
      value: social.accepted_answers,
      icon: Award,
      color: "text-amber-200",
    },
    {
      label: "共振同行",
      value: social.unique_peers_interacted,
      icon: Users,
      color: "text-sky-200",
    },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto px-5">
      <motion.div
        initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{ duration: 0.5, ease: MOTION_EASINGS.appleSpringEase }}
        className="text-center mb-5 sm:mb-7"
      >
        <p className="text-xs font-medium tracking-[0.16em] text-pink-200/80 uppercase">
          Chapter 06 · 同行共振
        </p>
        <h2 className="mt-2 text-2xl sm:text-4xl font-semibold text-white tracking-tight">
          {social.unique_peers_interacted > 0
            ? `这一年，你与 ${social.unique_peers_interacted} 位同行产生了公开共鸣`
            : "每一束思想，都在等待下一个同频的回音"}
        </h2>
      </motion.div>

      <GlassStageCard
        auraColor="rgba(244, 114, 182, 0.26)"
        className="p-6 sm:p-8"
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {stats.map((item, idx) => {
            const Icon = item.icon;

            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, transform: `translateY(${enterY}px)` }}
                animate={{ opacity: 1, transform: "translateY(0px)" }}
                transition={{
                  duration: 0.44,
                  delay: reduced ? 0 : 0.08 + idx * 0.06,
                  ease: MOTION_EASINGS.appleSpringEase,
                }}
                className="rounded-2xl bg-white/[0.055] p-4 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.18)] text-center"
              >
                <Icon
                  className={`h-4 w-4 mx-auto ${item.color}`}
                  strokeWidth={1.75}
                />
                <p className="mt-2 text-2xl sm:text-3xl font-semibold text-white font-mono">
                  <AnimatedCounter value={item.value} />
                </p>
                <p className="mt-0.5 text-[11px] text-white/60">{item.label}</p>
              </motion.div>
            );
          })}
        </div>

        <DissolvingDivider className="my-5" />

        {hasSoulmates ? (
          <div className="grid grid-cols-1 md:grid-cols-[1.05fr_1fr] gap-5 items-center">
            {/* Orbital affinity constellation */}
            <div className="relative h-56 rounded-2xl bg-white/[0.03] overflow-hidden shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.12)]">
              <svg
                viewBox="0 0 100 100"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                {soulmates.slice(0, 3).map((peer, idx) => {
                  const pt = ORBIT_COORDS[idx] ?? ORBIT_COORDS[0];

                  return (
                    <motion.line
                      key={peer.id}
                      x1="50"
                      y1="44"
                      x2={pt.x}
                      y2={pt.y}
                      stroke="rgba(249,168,212,0.45)"
                      strokeWidth="0.6"
                      strokeDasharray="2 2.5"
                      initial={{ opacity: reduced ? 1 : 0 }}
                      animate={{ opacity: 1 }}
                      transition={{
                        duration: 0.6,
                        delay: reduced ? 0 : 0.25 + idx * 0.1,
                      }}
                    />
                  );
                })}
                <motion.circle
                  cx="50"
                  cy="44"
                  r="18"
                  fill="none"
                  stroke="rgba(244,114,182,0.22)"
                  strokeWidth="0.4"
                  animate={
                    reduced
                      ? undefined
                      : {
                          scale: [0.95, 1.08, 0.95],
                          opacity: [0.35, 0.65, 0.35],
                        }
                  }
                  transition={{
                    duration: 3.4,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  style={{ transformOrigin: "50px 44px" }}
                />
              </svg>

              {/* Center user node */}
              <div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                <Avatar className="h-12 w-12 ring-2 ring-amber-200/70 shadow-[0_0_24px_rgba(244,114,182,0.5)]">
                  <AvatarImage
                    src={profile.avatar_url || undefined}
                    alt={profile.username}
                  />
                  <AvatarFallback className="bg-pink-500/30 text-white text-xs font-medium">
                    {profile.username.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="mt-1 text-[10px] font-medium text-amber-100/90">
                  你
                </span>
              </div>

              {/* Orbiting soulmates */}
              {soulmates.slice(0, 3).map((peer, idx) => {
                const pt = ORBIT_COORDS[idx] ?? ORBIT_COORDS[0];

                return (
                  <motion.div
                    key={peer.id}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                    style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                    initial={{
                      opacity: reduced ? 1 : 0,
                      transform: reduced ? "scale(1)" : "scale(0.86)",
                    }}
                    animate={{ opacity: 1, transform: "scale(1)" }}
                    transition={{
                      duration: 0.5,
                      delay: reduced ? 0 : 0.22 + idx * 0.1,
                    }}
                  >
                    <Avatar className="h-10 w-10 ring-2 ring-pink-300/45">
                      <AvatarImage
                        src={peer.avatar_url || undefined}
                        alt={peer.username}
                      />
                      <AvatarFallback className="bg-pink-500/20 text-pink-100 text-[10px] font-medium">
                        {peer.username.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="mt-1 px-2 py-0.5 rounded-full bg-black/45 text-[10px] text-white/90 whitespace-nowrap">
                      {peer.username}
                    </span>
                  </motion.div>
                );
              })}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-pink-100/85">
                  最常共振的学术知己
                </span>
                <span className="text-[10px] text-white/50">
                  仅公开互动 · 不含私信
                </span>
              </div>
              {soulmates.map((peer, idx) => (
                <motion.div
                  key={peer.id}
                  initial={{
                    opacity: reduced ? 1 : 0,
                    transform: reduced ? "none" : "translateX(12px)",
                  }}
                  animate={{ opacity: 1, transform: "translateX(0px)" }}
                  transition={{
                    duration: 0.42,
                    delay: reduced ? 0 : 0.2 + idx * 0.08,
                  }}
                  className="flex items-center gap-3 rounded-2xl bg-white/[0.055] p-3 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.18)]"
                >
                  <Avatar className="h-10 w-10 shrink-0 ring-1 ring-pink-300/40">
                    <AvatarImage
                      src={peer.avatar_url || undefined}
                      alt={peer.username}
                    />
                    <AvatarFallback className="bg-pink-500/20 text-pink-100 text-xs font-medium">
                      {peer.username.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-white truncate">
                      {peer.username}
                    </p>
                    <p className="text-[11px] text-pink-100/70 font-mono">
                      共鸣 {peer.interactions} 次 · Lv{peer.vip_level}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-pink-400/18 text-pink-100">
                    #{idx + 1}
                  </span>
                </motion.div>
              ))}

              {/* Give vs receive balance */}
              <div className="pt-2 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-white/65">
                  <span>送出 {social.likes_given} 赞</span>
                  <span>收获 {social.total_likes_received} 赞</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden flex">
                  <div
                    className="h-full bg-pink-300/70"
                    style={{ width: `${Math.max(8, 100 - receivedRatio)}%` }}
                  />
                  <div
                    className="h-full bg-amber-200"
                    style={{ width: `${Math.max(8, receivedRatio)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-3">
            <p className="text-sm text-pink-100/85">
              {report.is_owner_view
                ? `${profile.username}，你在 2026 年共送出 ${social.likes_given} 次赞同与 ${social.bookmarks_given} 次珍藏。`
                : "学者已选择隐去学术知己名单，尊重公开分享隐私。"}
            </p>
            <p className="mt-1.5 text-xs text-white/55">
              全站创世元年已积累 {report.platform_stats.total_comments_2026}{" "}
              条思辨回复与 {report.platform_stats.total_likes_2026} 次星光共振。
            </p>
          </div>
        )}
      </GlassStageCard>
    </div>
  );
}
