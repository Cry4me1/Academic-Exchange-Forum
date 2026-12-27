"use client";

import { useRef, type ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { MOTION_EASINGS } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

/**
 * 视口顶部 2px 极细液态流光阅读进度条（仅限展示型路由使用）
 * 纯合成层 scaleX 驱动，prefers-reduced-motion 下自动隐藏
 */
export function ShowcaseProgressHairline({
  className,
}: {
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  if (prefersReducedMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left",
        "bg-gradient-to-r from-amber-400/60 via-amber-500/90 to-sky-400/75",
        "shadow-[0_0_10px_rgba(245,158,11,0.35)]",
        className,
      )}
    />
  );
}

/**
 * 轻盈合成层视差容器（位移克制在 -offset ~ +offset px）
 * 严格遵循 prefers-reduced-motion 降级归零
 */
export function ShowcaseParallaxLayer({
  children,
  offset = 20,
  className,
}: {
  children: ReactNode;
  offset?: number;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <div ref={containerRef} className={className}>
      <motion.div
        style={prefersReducedMotion ? undefined : { y }}
        className="relative h-full w-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * 滚动入场显现容器（采用 MOTION_EASINGS.snappy，支持交错延迟）
 * prefers-reduced-motion 下直接呈现实体状态
 */
export function ShowcaseReveal({
  children,
  delay = 0,
  y = 18,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.58,
        delay,
        ease: MOTION_EASINGS.snappy,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
