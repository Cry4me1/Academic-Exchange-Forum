"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";

/**
 * 更新日志时间轴滚动流光脊线（纯合成层 scaleY 填充，仅用于 /updates 展示页）
 */
export function UpdatesScrollSpine() {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleY = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  if (prefersReducedMotion) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-3 bottom-3 w-[1.5px] bg-gradient-to-b from-sky-500/60 via-zinc-300/40 dark:via-zinc-700/40 to-transparent"
      />
    );
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-3 bottom-3 w-[1.5px] bg-gradient-to-b from-zinc-300/50 via-zinc-200/35 dark:from-zinc-700/50 dark:via-zinc-800/30 to-transparent"
      />
      <motion.div
        aria-hidden="true"
        style={{ scaleY }}
        className="pointer-events-none absolute left-0 top-3 bottom-3 w-[2px] origin-top rounded-full bg-gradient-to-b from-sky-400 via-sky-500/80 to-amber-400/75 shadow-[0_0_10px_rgba(14,165,233,0.35)]"
      />
    </>
  );
}
