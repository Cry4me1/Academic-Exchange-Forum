"use client";

import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Brain,
  BrainCircuit,
  CloudCheck,
  Coins,
  DatabaseZap,
  History,
  RotateCcw,
  Square,
  Trash2,
} from "lucide-react";
import { cn, formatCredits } from "@/lib/utils";
import {
  fetchSafeCreditBalance,
  MIN_VERIFY_CREDIT_COST,
  type CachedLatexVerificationEntry,
  type VerifyCacheSource,
} from "./latex-verifier-storage";
import type { LatexVerifyMode } from "./latex-verifier-utils";

const DEDUCTION_BADGE_MS = 2200;

export function useVerifierCredits() {
  const [creditBalance, setCreditBalance] = useState<number | null>(null);
  const [showDeduction, setShowDeduction] = useState(false);
  const [deductedAmount, setDeductedAmount] = useState(0);
  const prevBalanceRef = useRef<number | null>(null);

  const refreshCredits = useCallback(async () => {
    const next = await fetchSafeCreditBalance(prevBalanceRef.current === null);

    if (next === null) return;
    if (prevBalanceRef.current !== null && next < prevBalanceRef.current) {
      setDeductedAmount(prevBalanceRef.current - next);
      setShowDeduction(true);
      setTimeout(() => setShowDeduction(false), DEDUCTION_BADGE_MS);
    }

    prevBalanceRef.current = next;
    setCreditBalance(next);
  }, []);

  return { creditBalance, showDeduction, deductedAmount, refreshCredits };
}

const MAX_HISTORY_PREVIEW_CHARS = 22;
const MAX_VISIBLE_HISTORY_PILLS = 8;
const PULSE_SCALE_PEAK = 1.07;
const PULSE_OPACITY_DIM = 0.75;
const PULSE_DURATION_SECONDS = 1.8;

const MODE_LABELS: Record<LatexVerifyMode, string> = {
  comprehensive: "综合验算",
  equivalence: "等价性核查",
  dimensions: "量纲与符号",
  expand_steps: "补全跳步",
};

const MODE_SHORT_BADGES: Record<LatexVerifyMode, string> = {
  comprehensive: "综合",
  equivalence: "等价",
  dimensions: "量纲",
  expand_steps: "补步",
};

const PILL_SURFACE_STYLE =
  "border-0 bg-white/75 text-zinc-700 backdrop-blur-xl shadow-[0_2px_10px_-2px_rgba(0,0,0,0.06),inset_0_1px_0.5px_rgba(255,255,255,0.9)] transition-all hover:bg-white/95 dark:bg-zinc-900/65 dark:text-zinc-200 dark:shadow-[0_2px_10px_-2px_rgba(0,0,0,0.28),inset_0_1px_0.5px_rgba(255,255,255,0.12)] dark:hover:bg-zinc-800/85";

function formatSnippetPreview(latex: string): string {
  const clean = latex.replaceAll(/\s+/g, " ").trim();

  if (clean.length <= MAX_HISTORY_PREVIEW_CHARS) return clean;

  return `${clean.slice(0, MAX_HISTORY_PREVIEW_CHARS)}…`;
}

export function DeepThinkingTogglePill({
  enabled,
  disabled,
  onToggle,
}: Readonly<{
  enabled: boolean;
  disabled: boolean;
  onToggle: () => void;
}>) {
  const activeClass = enabled
    ? "border-0 bg-sky-500/15 text-sky-800 shadow-[0_4px_14px_-4px_rgba(14,165,233,0.28),inset_0_1px_0.5px_rgba(255,255,255,0.85)] dark:bg-sky-400/20 dark:text-sky-200 dark:shadow-[0_4px_14px_-4px_rgba(56,189,248,0.25),inset_0_1px_0.5px_rgba(255,255,255,0.2)]"
    : PILL_SURFACE_STYLE;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      title={
        enabled
          ? "已开启深度思维链（推导更细致，但耗时较长）"
          : "已关闭深度思考，默认开启极速流式响应（首字秒出）"
      }
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium whitespace-nowrap active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${activeClass}`}
    >
      <BrainCircuit className="h-3.5 w-3.5 shrink-0" />
      <span>深度 CoT：{enabled ? "开启" : "极速直出"}</span>
    </button>
  );
}

export function VerifierCacheBanner({
  cacheSource,
  firstVerifiedUserName,
  hitCount,
  isBusy,
  onForceRerun,
}: Readonly<{
  cacheSource: VerifyCacheSource;
  firstVerifiedUserName?: string;
  hitCount?: number;
  isBusy: boolean;
  onForceRerun: () => void;
}>) {
  if (!cacheSource) return null;

  const isCloud = cacheSource === "cloud_latex" || cacheSource === "cloud_code";
  const authorName = firstVerifiedUserName || "学术同行";
  const countText =
    hitCount && hitCount > 1 ? ` · 累计复用 ${hitCount} 次` : "";
  const description = isCloud
    ? `命中云端验算库（由 ${authorName} 首次生成${countText}）· 本次免扣积分`
    : "命中本地持久化缓存 · 秒开回放免扣积分";

  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-0 bg-sky-50/75 px-3.5 py-2.5 text-xs text-sky-900 backdrop-blur-xl shadow-[0_6px_20px_-6px_rgba(14,165,233,0.16),inset_0_1px_0.5px_rgba(255,255,255,0.9)] dark:bg-sky-950/35 dark:text-sky-100 dark:shadow-[0_6px_20px_-6px_rgba(0,0,0,0.35),inset_0_1px_0.5px_rgba(255,255,255,0.12)]">
      <div className="flex items-center gap-2 font-medium">
        {isCloud ? (
          <CloudCheck className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-300" />
        ) : (
          <DatabaseZap className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
        )}
        <span>{description}</span>
      </div>
      <button
        type="button"
        disabled={isBusy}
        onClick={onForceRerun}
        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium active:scale-[0.97] disabled:opacity-50 ${PILL_SURFACE_STYLE}`}
      >
        <RotateCcw className="h-3 w-3 shrink-0" />
        <span>强制 AI 重验</span>
      </button>
    </div>
  );
}

function VerifierHistoryPill({
  entry,
  isCurrent,
  onSelect,
}: Readonly<{
  entry: CachedLatexVerificationEntry;
  isCurrent: boolean;
  onSelect: (entry: CachedLatexVerificationEntry) => void;
}>) {
  const itemClass = isCurrent
    ? "border-0 bg-zinc-900/90 text-white shadow-[0_4px_12px_-4px_rgba(0,0,0,0.28),inset_0_1px_0.5px_rgba(255,255,255,0.28)] dark:bg-white/90 dark:text-zinc-950"
    : PILL_SURFACE_STYLE;

  return (
    <button
      type="button"
      onClick={() => onSelect(entry)}
      title={`${MODE_LABELS[entry.mode]}：${entry.latex}`}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap active:scale-[0.97] ${itemClass}`}
    >
      <span className="opacity-70">{MODE_SHORT_BADGES[entry.mode]}</span>
      <span className="font-mono">{formatSnippetPreview(entry.latex)}</span>
    </button>
  );
}

export function VerifierHistoryBar({
  entries,
  activeKey,
  onSelect,
  onClear,
}: Readonly<{
  entries: CachedLatexVerificationEntry[];
  activeKey: string | null;
  onSelect: (entry: CachedLatexVerificationEntry) => void;
  onClear: () => void;
}>) {
  if (entries.length === 0) return null;

  const visibleEntries = entries.slice(0, MAX_VISIBLE_HISTORY_PILLS);

  return (
    <div className="border-0 bg-zinc-50/55 px-5 py-2 backdrop-blur-md dark:bg-zinc-900/35">
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none]">
        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          <History className="h-3.5 w-3.5 shrink-0" />
          最近验算 ({entries.length})
        </span>
        {visibleEntries.map((entry) => (
          <VerifierHistoryPill
            key={entry.key}
            entry={entry}
            isCurrent={entry.key === activeKey}
            onSelect={onSelect}
          />
        ))}
        <button
          type="button"
          onClick={onClear}
          title="清空本地验算历史记录"
          className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full border-0 bg-transparent px-2 py-1 text-[11px] font-medium text-zinc-400 transition-colors hover:bg-zinc-200/50 hover:text-zinc-700 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-200"
        >
          <Trash2 className="h-3 w-3 shrink-0" />
          <span>清空</span>
        </button>
      </div>
    </div>
  );
}

export function VerifierWaitingState({
  onStop,
}: Readonly<{ onStop?: () => void }>) {
  return (
    <div className="py-8 px-4 flex flex-col items-center gap-3.5 text-center select-none">
      <motion.div
        animate={{
          scale: [1, PULSE_SCALE_PEAK, 1],
          opacity: [PULSE_OPACITY_DIM, 1, PULSE_OPACITY_DIM],
        }}
        transition={{
          duration: PULSE_DURATION_SECONDS,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="w-12 h-12 rounded-full border-0 bg-sky-500/12 dark:bg-sky-400/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shadow-[0_0_24px_rgba(14,165,233,0.18),inset_0_1px_0.5px_rgba(255,255,255,0.75)]"
      >
        <Brain className="w-6 h-6" strokeWidth={1.75} />
      </motion.div>
      <div className="space-y-1">
        <p className="text-xs sm:text-sm font-medium text-foreground">
          正在逐行推演等价性、量纲与省略步骤...
        </p>
        <p className="text-[11px] text-muted-foreground">
          正在检索云端验算库并建立实时流式推导，可随时中断
        </p>
      </div>
      {onStop && (
        <button
          type="button"
          onClick={onStop}
          className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full border-0 text-[11px] font-medium bg-zinc-200/70 dark:bg-white/[0.08] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/[0.14] active:scale-[0.96] transition-all cursor-pointer"
        >
          <Square className="w-2.5 h-2.5 fill-current" />
          <span>中断推演</span>
        </button>
      )}
    </div>
  );
}

export function StreamingReportFooter({
  onStop,
}: Readonly<{ onStop?: () => void }>) {
  return (
    <div className="mt-3 pt-2.5 flex items-center justify-between text-[11px] text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
        <span>正在流式输出验算报告...</span>
      </span>
      {onStop && (
        <button
          type="button"
          onClick={onStop}
          className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full border-0 bg-zinc-200/70 dark:bg-white/[0.08] text-foreground hover:bg-zinc-200 active:scale-[0.96] transition-all cursor-pointer"
        >
          <Square className="w-2.5 h-2.5 fill-current" />
          <span>停止</span>
        </button>
      )}
    </div>
  );
}

export function VerifierCreditPill({
  creditBalance,
  showDeduction,
  deductedAmount,
}: Readonly<{
  creditBalance: number | null;
  showDeduction: boolean;
  deductedAmount: number;
}>) {
  const isLow =
    creditBalance !== null && creditBalance < MIN_VERIFY_CREDIT_COST;

  return (
    <button
      type="button"
      onClick={() =>
        globalThis.dispatchEvent(new CustomEvent("open-recharge-dialog"))
      }
      title="点击查看或充值研讨积分"
      className="relative inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border-0 bg-zinc-200/50 hover:bg-zinc-200/80 dark:bg-white/[0.07] dark:hover:bg-white/[0.12] transition-colors cursor-pointer"
    >
      <Coins className="w-3 h-3 text-amber-500 shrink-0" />
      <span
        className={cn(
          "text-xs font-medium font-mono tabular-nums",
          isLow ? "text-red-500" : "text-amber-600 dark:text-amber-400",
        )}
      >
        {creditBalance === null ? "..." : formatCredits(creditBalance)}
      </span>
      <AnimatePresence>
        {showDeduction && (
          <motion.span
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 0, y: -16 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4, ease: "easeOut" }}
            className="absolute -top-2 right-1 text-[10px] font-bold font-mono text-red-500 pointer-events-none"
          >
            -{deductedAmount}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
