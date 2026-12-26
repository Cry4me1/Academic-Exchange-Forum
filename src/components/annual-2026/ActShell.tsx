"use client";

import { useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { trackPointer120fps } from "@/lib/motion-tokens";

interface GlassStageCardProps {
  children: React.ReactNode;
  className?: string;
  enableTilt?: boolean;
  auraColor?: string;
}

export function GlassStageCard({
  children,
  className,
  enableTilt = false,
  auraColor = "rgba(255, 255, 255, 0.16)",
}: Readonly<GlassStageCardProps>) {
  const cardRef = useRef<HTMLDivElement>(null);
  const reducedMotion = Boolean(useReducedMotion());

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    trackPointer120fps(e);

    if (!enableTilt || reducedMotion || !cardRef.current) return;
    if (!globalThis.matchMedia("(hover: hover) and (pointer: fine)").matches)
      return;

    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    cardRef.current.style.transform = `perspective(1200px) rotateX(${(-py * 5.5).toFixed(2)}deg) rotateY(${(px * 5.5).toFixed(2)}deg)`;
  };

  const handleMouseLeave = () => {
    if (!enableTilt || !cardRef.current) return;

    cardRef.current.style.transform =
      "perspective(1200px) rotateX(0deg) rotateY(0deg)";
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn(
        "relative overflow-hidden rounded-3xl border-0 bg-white/[0.07] backdrop-blur-2xl",
        "shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.28),inset_0_-1px_1px_rgba(255,255,255,0.06),0_32px_84px_-18px_rgba(0,0,0,0.58)]",
        "transition-transform duration-300 ease-out",
        className,
      )}
    >
      {/* Top optical specular ribbon */}
      <div
        className="pointer-events-none absolute top-0 inset-x-10 h-[1px] bg-gradient-to-r from-transparent via-white/45 to-transparent"
        aria-hidden="true"
      />
      {/* 120fps pointer-tracking physical light reflex */}
      <div
        className="pointer-events-none absolute inset-0 opacity-90"
        style={{
          background: `radial-gradient(300px circle at var(--mouse-x, 50%) var(--mouse-y, 18%), ${auraColor}, transparent 74%)`,
        }}
        aria-hidden="true"
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function DissolvingDivider({
  className,
}: Readonly<{ className?: string }>) {
  return (
    <div
      className={cn(
        "h-[1px] w-full bg-gradient-to-r from-transparent via-white/22 to-transparent",
        className,
      )}
      aria-hidden="true"
    />
  );
}

const GLYPH_POSITIONS = [
  {
    char: "∑",
    className: "top-[16%] left-[7%] text-5xl sm:text-7xl",
    dy: -12,
    dur: 9,
  },
  {
    char: "∫",
    className: "bottom-[18%] right-[8%] text-6xl sm:text-8xl",
    dy: 14,
    dur: 11,
  },
  {
    char: "π",
    className: "top-[24%] right-[11%] text-4xl sm:text-6xl",
    dy: -10,
    dur: 8.5,
  },
  {
    char: "∞",
    className: "bottom-[24%] left-[10%] text-4xl sm:text-6xl",
    dy: 10,
    dur: 10,
  },
] as const;

export function FloatingAcademicGlyphs({
  symbols,
}: Readonly<{ symbols?: readonly string[] }>) {
  const reduced = Boolean(useReducedMotion());

  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      aria-hidden="true"
    >
      {GLYPH_POSITIONS.map((slot, idx) => {
        const glyph = symbols?.[idx] ?? slot.char;

        return (
          <motion.span
            key={`${slot.char}-${idx}`}
            className={cn(
              "absolute font-serif font-light text-white/[0.045]",
              slot.className,
            )}
            animate={
              reduced
                ? undefined
                : {
                    y: [0, slot.dy, 0],
                    opacity: [0.035, 0.075, 0.035],
                  }
            }
            transition={{
              duration: slot.dur,
              repeat: Infinity,
              ease: "easeInOut",
              delay: idx * 0.7,
            }}
          >
            {glyph}
          </motion.span>
        );
      })}
    </div>
  );
}
