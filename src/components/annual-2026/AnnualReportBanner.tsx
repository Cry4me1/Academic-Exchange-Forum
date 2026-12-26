"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Sparkles, X } from "lucide-react";
import { MOTION_EASINGS } from "@/lib/motion-tokens";

const DISMISSED_KEY = "scholarly_annual_2026_banner_dismissed_v1";

export function AnnualReportBanner() {
  const [visible, setVisible] = useState(false);
  const reducedMotion = Boolean(useReducedMotion());

  useEffect(() => {
    try {
      if (localStorage.getItem(DISMISSED_KEY) === "true") return;

      setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  const handleDismiss = () => {
    setVisible(false);

    try {
      localStorage.setItem(DISMISSED_KEY, "true");
    } catch {
      // ignore
    }
  };

  if (!visible) return null;

  return (
    <motion.div
      initial={{
        opacity: 0,
        transform: reducedMotion ? "none" : "translateY(-6px)",
      }}
      animate={{ opacity: 1, transform: "translateY(0px)" }}
      transition={{ duration: 0.35, ease: MOTION_EASINGS.snappy }}
      className="relative overflow-hidden rounded-2xl border-0 p-3.5 sm:p-4 mb-4 text-white shadow-[0_12px_36px_-10px_rgba(15,23,42,0.45),inset_0_1px_1px_rgba(255,255,255,0.22)]"
      style={{
        background:
          "radial-gradient(circle at 86% 20%, rgba(56,189,248,0.28) 0%, transparent 45%), radial-gradient(circle at 12% 90%, rgba(245,158,11,0.24) 0%, transparent 44%), linear-gradient(125deg, #0b132b 0%, #15213e 55%, #1f1735 100%)",
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="h-8.5 w-8.5 rounded-full bg-white/12 flex items-center justify-center shrink-0 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.3)]">
            <Sparkles className="h-4 w-4 text-amber-300" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-medium text-white tracking-tight">
                Scholarly 2026 年度学术报告已启封
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-amber-400/20 text-amber-200">
                创世元年特辑
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-sky-100/75 mt-0.5">
              回顾你的 2026 热力节律、代表作、知识版图与专属 AI
              判词，支持导出高清海报。
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          <Link
            href="/annual-2026"
            prefetch={false}
            className="inline-flex items-center gap-1 h-7.5 px-3.5 rounded-full border-0 bg-white/95 text-zinc-950 font-medium text-xs shadow-[inset_0_1px_1px_rgba(255,255,255,1)] transition-transform duration-150 hover:scale-[1.02] active:scale-[0.97]"
          >
            立即开启
            <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
          </Link>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="关闭活动横幅"
            className="h-7.5 w-7.5 rounded-full border-0 hover:bg-white/15 text-white/60 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
