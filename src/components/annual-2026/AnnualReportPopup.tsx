"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Sparkles, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { MOTION_EASINGS } from "@/lib/motion-tokens";

interface AnnualReportPopupProps {
  currentUserId: string;
}

export function AnnualReportPopup({
  currentUserId,
}: Readonly<AnnualReportPopupProps>) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const reducedMotion = Boolean(useReducedMotion());

  useEffect(() => {
    if (!currentUserId) return;

    const key = `scholarly_annual_2026_popup_seen_${currentUserId}`;

    try {
      if (localStorage.getItem(key)) return;

      const timer = globalThis.setTimeout(() => {
        localStorage.setItem(key, "true");
        setOpen(true);
      }, 900);

      return () => globalThis.clearTimeout(timer);
    } catch {
      // ignore storage failure
    }
  }, [currentUserId]);

  const handleEnter = () => {
    setOpen(false);
    router.push("/annual-2026");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="sm:max-w-[420px] p-0 overflow-hidden border-0 rounded-3xl bg-transparent shadow-none"
      >
        <DialogTitle className="sr-only">
          2026 Scholarly 年度报告已启封
        </DialogTitle>

        <motion.div
          initial={{
            opacity: 0,
            transform: reducedMotion
              ? "scale(1)"
              : "scale(0.94) translateY(10px)",
          }}
          animate={{ opacity: 1, transform: "scale(1) translateY(0px)" }}
          transition={{ duration: 0.42, ease: MOTION_EASINGS.appleSpringEase }}
          className="relative overflow-hidden rounded-3xl p-7 text-center text-white border-0 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.68),inset_0_1px_1.5px_rgba(255,255,255,0.3)]"
          style={{
            background:
              "radial-gradient(circle at 80% 18%, rgba(56,189,248,0.32) 0%, transparent 48%), radial-gradient(circle at 18% 85%, rgba(245,158,11,0.28) 0%, transparent 46%), linear-gradient(155deg, #070d1f 0%, #0f172a 55%, #1d1433 100%)",
          }}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="稍后查看"
            className="absolute top-4 right-4 h-8 w-8 rounded-full border-0 bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/75 hover:text-white cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.28)] mb-5">
            <Sparkles
              className="h-3.5 w-3.5 text-amber-300"
              strokeWidth={1.75}
            />
            <span className="text-[11px] font-medium tracking-[0.14em] text-amber-100 uppercase">
              创世元年特辑
            </span>
          </div>

          <p className="text-6xl font-semibold tracking-tight font-mono bg-gradient-to-b from-white via-sky-100 to-amber-200/80 bg-clip-text text-transparent select-none">
            2026
          </p>

          <h3 className="mt-3 text-xl font-medium tracking-tight text-white">
            你的年度学术报告已启封
          </h3>

          <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-sky-100/75">
            8
            幕逐幕变色沉浸剧场，为你定格这一年的创世坐标、热力节律、代表作、知识版图与专属
            AI 年度判词。
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleEnter}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-full border-0 bg-white/95 text-zinc-950 font-medium text-sm shadow-[0_8px_28px_-4px_rgba(255,255,255,0.38),inset_0_1px_1px_rgba(255,255,255,1)] cursor-pointer transition-transform duration-150 hover:scale-[1.02] active:scale-[0.97]"
            >
              立即开启我的星轨
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-full py-2 rounded-full border-0 bg-transparent text-xs font-medium text-white/60 hover:text-white/90 cursor-pointer transition-colors"
            >
              稍后再看
            </button>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}
