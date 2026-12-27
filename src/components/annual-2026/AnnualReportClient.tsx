"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, ChevronUp, VolumeX, X } from "lucide-react";
import { FloatingAcademicGlyphs } from "@/components/annual-2026/ActShell";
import { StarlightCanvas } from "@/components/annual-2026/StarlightCanvas";
import { MistWindowBackdrop } from "@/components/motion/MistWindowBackdrop";
import { PosterExportDialog } from "@/components/annual-2026/PosterExportDialog";
import { Scene1Prologue } from "@/components/annual-2026/scenes/Scene1Prologue";
import { Scene2TimeHeatmap } from "@/components/annual-2026/scenes/Scene2TimeHeatmap";
import { Scene3Output } from "@/components/annual-2026/scenes/Scene3Output";
import { Scene4Masterpiece } from "@/components/annual-2026/scenes/Scene4Masterpiece";
import { Scene5KnowledgeMap } from "@/components/annual-2026/scenes/Scene5KnowledgeMap";
import { Scene6Resonance } from "@/components/annual-2026/scenes/Scene6Resonance";
import { Scene7Archetype } from "@/components/annual-2026/scenes/Scene7Archetype";
import { Scene8Summary } from "@/components/annual-2026/scenes/Scene8Summary";
import {
  ANNUAL_BGM_CREDIT,
  ANNUAL_BGM_SRC,
  fadeInBgm,
  fadeOutBgm,
  stopBgmImmediate,
} from "@/lib/annual-2026/annual-sound";
import { SCENE_MOODS, type AnnualReportRecord } from "@/lib/annual-2026/types";
import { MOTION_EASINGS, shouldDismissByVelocity } from "@/lib/motion-tokens";

const SOUND_PREF_KEY = "scholarly_annual_2026_sound_enabled";
const TOTAL_SCENES = SCENE_MOODS.length;

interface AnnualReportClientProps {
  initialReport: AnnualReportRecord;
}

export function AnnualReportClient({
  initialReport,
}: Readonly<AnnualReportClientProps>) {
  const reducedMotion = Boolean(useReducedMotion());
  const [report, setReport] = useState<AnnualReportRecord>(initialReport);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [direction, setDirection] = useState<-1 | 1>(1);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);
  const lockUntilRef = useRef(0);
  const wheelAccumRef = useRef(0);
  const touchStartRef = useRef<{ y: number; time: number } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SOUND_PREF_KEY) === "true";

      if (saved && audioRef.current) {
        setSoundEnabled(true);
        fadeInBgm(audioRef.current, () => setSoundEnabled(false));
      }
    } catch {
      // ignore storage failure
    }

    return () => {
      stopBgmImmediate();
    };
  }, []);

  const toggleSound = () => {
    const audio = audioRef.current;
    setSoundEnabled((prev) => {
      const next = !prev;

      if (audio) {
        if (next) {
          fadeInBgm(audio);
        } else {
          fadeOutBgm(audio);
        }
      }

      try {
        localStorage.setItem(SOUND_PREF_KEY, String(next));
      } catch {
        // ignore
      }

      return next;
    });
  };

  const goToScene = useCallback(
    (target: number) => {
      const clamped = Math.max(0, Math.min(TOTAL_SCENES - 1, target));

      if (clamped === sceneIndex) return;

      setDirection(clamped > sceneIndex ? 1 : -1);
      setSceneIndex(clamped);
    },
    [sceneIndex],
  );

  const handleStep = useCallback(
    (delta: -1 | 1) => {
      const now = Date.now();

      if (now < lockUntilRef.current) return;

      lockUntilRef.current = now + 540;
      goToScene(sceneIndex + delta);
    },
    [goToScene, sceneIndex],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (posterOpen) return;
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        handleStep(1);
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        handleStep(-1);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (posterOpen) return;

      wheelAccumRef.current += e.deltaY;

      if (Math.abs(wheelAccumRef.current) >= 48) {
        const dir: -1 | 1 = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        handleStep(dir);
      }
    };

    globalThis.addEventListener("keydown", onKeyDown);
    window.addEventListener("wheel", onWheel, { passive: true });

    return () => {
      globalThis.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("wheel", onWheel);
    };
  }, [handleStep, posterOpen]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (posterOpen) return;

    const touch = e.touches[0];

    if (!touch) return;

    touchStartRef.current = { y: touch.clientY, time: Date.now() };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (posterOpen || !touchStartRef.current) return;

    const touch = e.changedTouches[0];

    if (!touch) return;

    const dy = touchStartRef.current.y - touch.clientY;
    const elapsed = Date.now() - touchStartRef.current.time;
    touchStartRef.current = null;

    if (shouldDismissByVelocity(dy, elapsed, 48, 0.25))
      handleStep(dy > 0 ? 1 : -1);
  };

  const renderActiveScene = () => {
    switch (sceneIndex) {
      case 0: {
        return <Scene1Prologue report={report} onNext={() => handleStep(1)} />;
      }

      case 1: {
        return <Scene2TimeHeatmap report={report} />;
      }

      case 2: {
        return <Scene3Output report={report} />;
      }

      case 3: {
        return <Scene4Masterpiece report={report} />;
      }

      case 4: {
        return <Scene5KnowledgeMap report={report} />;
      }

      case 5: {
        return <Scene6Resonance report={report} />;
      }

      case 6: {
        return <Scene7Archetype report={report} />;
      }

      default: {
        return (
          <Scene8Summary
            report={report}
            onJumpTo={goToScene}
            onOpenPoster={() => setPosterOpen(true)}
            onReplay={() => goToScene(0)}
          />
        );
      }
    }
  };

  const enterOffset = reducedMotion ? 0 : direction * 28;
  const exitOffset = reducedMotion ? 0 : direction * -24;

  return (
    <div
      className="fixed inset-0 z-[45] overflow-hidden text-white select-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <StarlightCanvas sceneIndex={sceneIndex} reducedMotion={reducedMotion} />
      <MistWindowBackdrop
        variant="annual"
        mode="overlay"
        showDroplets={false}
      />
      <FloatingAcademicGlyphs />
      <audio ref={audioRef} src={ANNUAL_BGM_SRC} loop preload="metadata" />

      {/* Top story progress bars */}
      <div className="fixed top-0 left-0 right-0 z-30 px-4 sm:px-8 pt-3.5 sm:pt-4 pointer-events-none">
        <div className="max-w-5xl mx-auto grid grid-cols-8 gap-1.5">
          {SCENE_MOODS.map((mood, idx) => (
            <button
              key={mood.id}
              type="button"
              aria-label={`跳转到第 ${idx + 1} 幕：${mood.title}`}
              onClick={() => goToScene(idx)}
              className="pointer-events-auto h-1 rounded-full bg-white/15 overflow-hidden border-0 cursor-pointer"
            >
              <span
                className="block h-full w-full rounded-full bg-white/90 origin-left transition-transform duration-300 ease-out"
                style={{
                  transform: idx <= sceneIndex ? "scaleX(1)" : "scaleX(0)",
                }}
              />
            </button>
          ))}
        </div>

        {/* Top bar controls */}
        <div className="max-w-5xl mx-auto mt-3 flex items-center justify-between pointer-events-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.08] backdrop-blur-xl shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.2)]">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
            <span className="text-[11px] font-medium text-white/85">
              {sceneIndex + 1} / {TOTAL_SCENES} ·{" "}
              {SCENE_MOODS[sceneIndex]?.title}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSound}
              title={ANNUAL_BGM_CREDIT}
              aria-label={soundEnabled ? "静音背景音乐" : "开启背景音乐"}
              className="h-8.5 px-3.5 rounded-full border-0 bg-white/[0.09] hover:bg-white/[0.16] backdrop-blur-xl inline-flex items-center gap-2 text-white/90 cursor-pointer transition-colors shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.25)]"
            >
              {soundEnabled ? (
                <span
                  className="inline-flex items-end gap-[2px] h-3"
                  aria-hidden="true"
                >
                  <motion.span
                    className="w-[2px] h-full rounded-full bg-amber-200 origin-bottom"
                    animate={
                      reducedMotion
                        ? undefined
                        : { scaleY: [0.35, 1, 0.5, 0.9, 0.35] }
                    }
                    transition={{
                      duration: 1.1,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                  <motion.span
                    className="w-[2px] h-full rounded-full bg-amber-200 origin-bottom"
                    animate={
                      reducedMotion
                        ? undefined
                        : { scaleY: [0.85, 0.3, 1, 0.4, 0.85] }
                    }
                    transition={{
                      duration: 0.95,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                  <motion.span
                    className="w-[2px] h-full rounded-full bg-amber-200 origin-bottom"
                    animate={
                      reducedMotion
                        ? undefined
                        : { scaleY: [0.45, 0.95, 0.35, 1, 0.45] }
                    }
                    transition={{
                      duration: 1.25,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                </span>
              ) : (
                <VolumeX
                  className="h-3.5 w-3.5 text-white/60"
                  strokeWidth={1.75}
                />
              )}
              <span className="text-[11px] font-medium">
                {soundEnabled ? "静音" : "配乐"}
              </span>
            </button>

            <Link
              href={report.is_owner_view ? "/dashboard" : "/"}
              aria-label="退出年度报告"
              className="h-8.5 w-8.5 rounded-full border-0 bg-white/[0.08] hover:bg-white/[0.15] backdrop-blur-xl flex items-center justify-center text-white/85 transition-colors shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.2)]"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>
        </div>
      </div>

      {/* Main theater viewport */}
      <main className="h-full w-full flex items-center justify-center overflow-y-auto py-20 sm:py-24">
        <AnimatePresence mode="wait">
          <motion.div
            key={sceneIndex}
            initial={{ opacity: 0, transform: `translateY(${enterOffset}px)` }}
            animate={{ opacity: 1, transform: "translateY(0px)" }}
            exit={{ opacity: 0, transform: `translateY(${exitOffset}px)` }}
            transition={{ duration: 0.36, ease: MOTION_EASINGS.snappy }}
            className="w-full"
          >
            {renderActiveScene()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Right-side floating dot navigator with hover chapter pills (desktop) */}
      <div className="hidden md:flex fixed right-6 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-2.5">
        {SCENE_MOODS.map((mood, idx) => {
          const active = idx === sceneIndex;

          return (
            <button
              key={mood.id}
              type="button"
              onClick={() => goToScene(idx)}
              aria-label={`切换到 ${mood.title}`}
              className="group flex items-center gap-2.5 border-0 bg-transparent cursor-pointer"
            >
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-white/10 backdrop-blur-xl text-white/85 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-[opacity,transform] duration-200 pointer-events-none">
                {mood.title}
              </span>
              <span
                className="h-2.5 w-2.5 rounded-full block transition-transform duration-200"
                style={{
                  background: active ? "#ffffff" : "rgba(255,255,255,0.26)",
                  transform: active ? "scale(1.38)" : "scale(1)",
                  boxShadow: active ? `0 0 12px ${mood.accentHex}` : "none",
                }}
              />
            </button>
          );
        })}
      </div>

      {/* Bottom prev / next capsule navigation */}
      <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-2 py-1.5 rounded-full bg-white/[0.08] backdrop-blur-2xl shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.22),0_12px_32px_-6px_rgba(0,0,0,0.4)]">
        <button
          type="button"
          onClick={() => handleStep(-1)}
          disabled={sceneIndex === 0}
          aria-label="上一幕"
          className="h-8 w-8 rounded-full border-0 flex items-center justify-center text-white disabled:opacity-30 hover:bg-white/15 cursor-pointer transition-colors"
        >
          <ChevronUp className="h-4 w-4" strokeWidth={1.75} />
        </button>

        <span className="text-[11px] font-medium text-white/70 px-1.5">
          {sceneIndex < TOTAL_SCENES - 1 ? "滑动 / 点击切换" : "已至终章"}
        </span>

        <button
          type="button"
          onClick={() => handleStep(1)}
          disabled={sceneIndex === TOTAL_SCENES - 1}
          aria-label="下一幕"
          className="h-8 w-8 rounded-full border-0 flex items-center justify-center text-white disabled:opacity-30 hover:bg-white/15 cursor-pointer transition-colors"
        >
          <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {soundEnabled && (
        <p className="hidden lg:block fixed bottom-6 right-6 z-20 text-[10px] text-white/35 pointer-events-none">
          ♪ Heartwarming · Kevin MacLeod (CC BY 4.0)
        </p>
      )}

      {report.is_owner_view && (
        <PosterExportDialog
          open={posterOpen}
          onOpenChange={setPosterOpen}
          report={report}
          onShareStateChange={(next) =>
            setReport((prev) => ({
              ...prev,
              ...next,
            }))
          }
        />
      )}
    </div>
  );
}
