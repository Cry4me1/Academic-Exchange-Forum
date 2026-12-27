"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Edit3, Eye, Play, RotateCcw, Sigma, Sparkles, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { MathText } from "@/components/ui/math-text";
import { cn } from "@/lib/utils";
import { MOTION_SPRINGS, trackPointer120fps } from "@/lib/motion-tokens";
import type { LatexVerifyMode } from "./latex-verifier-utils";
import {
  DeepThinkingTogglePill,
  VerifierCacheBanner,
  VerifierCreditPill,
  VerifierHistoryBar,
} from "./LatexVerifierPanels";
import { LatexVerifierReportView } from "./LatexVerifierReportView";
import {
  MIN_VERIFY_CREDIT_COST,
  useLatexVerifierSession,
  VERIFY_MODE_OPTIONS,
} from "./use-latex-verifier";

const DIALOG_SWITCH_DELAY_MS = 120;

export interface LatexVerifierModalProps {
  defaultContext?: string;
  onConvertToAnnotation?: (summary: string, sourceLatex: string) => void;
  onInsertToEditor?: (latex: string) => void;
  onReplaceInEditor?: (latex: string) => void;
}

function normalizePreviewText(input: string): string {
  const trimmed = input.trim();

  if (!trimmed) return "";
  if (/\$|\\\[|\\\(/.test(trimmed)) return trimmed;

  return `$$${trimmed}$$`;
}

function VerifierHeader({
  creditBalance,
  showDeduction,
  deductedAmount,
  onClose,
}: Readonly<{
  creditBalance: number | null;
  showDeduction: boolean;
  deductedAmount: number;
  onClose: () => void;
}>) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3 select-none">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-full border-0 bg-sky-500/12 dark:bg-sky-400/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.85)]">
          <Sigma className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <DialogTitle className="text-sm sm:text-base font-semibold text-foreground flex items-center gap-2 truncate">
            <span>LaTeX 公式与推导验算台</span>
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-300 text-[10px] font-medium">
              <Sparkles className="w-2.5 h-2.5" />
              DeepSeek CoT
            </span>
          </DialogTitle>
          <DialogDescription className="text-[11px] text-muted-foreground truncate">
            检查上下步等价性、物理量纲与符号一致性，或展开补全省略步骤（≥{" "}
            {MIN_VERIFY_CREDIT_COST} 积分/次）
          </DialogDescription>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <VerifierCreditPill
          creditBalance={creditBalance}
          showDeduction={showDeduction}
          deductedAmount={deductedAmount}
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭验算台"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full border-0 bg-zinc-200/60 hover:bg-zinc-200/90 dark:bg-white/[0.08] dark:hover:bg-white/[0.15] text-zinc-600 dark:text-zinc-300 active:scale-[0.95] transition-all cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

function VerifierModeSelector({
  mode,
  onSelectMode,
}: Readonly<{
  mode: LatexVerifyMode;
  onSelectMode: (mode: LatexVerifyMode) => void;
}>) {
  return (
    <div className="flex flex-wrap items-center gap-1 p-1 rounded-full bg-zinc-200/55 dark:bg-zinc-800/65 shadow-[inset_0_1px_1px_rgba(0,0,0,0.05)] select-none">
      {VERIFY_MODE_OPTIONS.map((item) => {
        const active = mode === item.id;

        return (
          <button
            key={item.id}
            type="button"
            title={item.hint}
            onClick={() => onSelectMode(item.id)}
            className={cn(
              "relative z-10 flex-1 min-w-[78px] px-3 py-1.5 rounded-full text-[11px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap",
              active
                ? "text-zinc-950 dark:text-zinc-100"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <motion.div
                layoutId="latex-verifier-mode-pill"
                transition={MOTION_SPRINGS.fluidPill}
                className="absolute inset-0 -z-10 rounded-full bg-white/95 dark:bg-zinc-900/95 shadow-[0_2px_8px_rgba(0,0,0,0.08),inset_0_1px_0.5px_rgba(255,255,255,0.9)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.45),inset_0_1px_0.5px_rgba(255,255,255,0.14)]"
              />
            )}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

function VerifierInputToolbar({
  editing,
  isActive,
  hasReport,
  canRun,
  onToggleEdit,
  onRunVerify,
}: Readonly<{
  editing: boolean;
  isActive: boolean;
  hasReport: boolean;
  canRun: boolean;
  onToggleEdit: () => void;
  onRunVerify: () => void;
}>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-xs font-medium text-muted-foreground">
        待验算公式 / 推导选段
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleEdit}
          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full border-0 text-[11px] font-medium bg-white/80 dark:bg-zinc-800/75 text-zinc-700 dark:text-zinc-200 hover:bg-white dark:hover:bg-zinc-800 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.8)] active:scale-[0.96] transition-all cursor-pointer"
        >
          {editing ? (
            <Eye className="w-3 h-3" />
          ) : (
            <Edit3 className="w-3 h-3" />
          )}
          <span>{editing ? "渲染预览" : "编辑公式 / 补充语境"}</span>
        </button>
        <button
          type="button"
          disabled={isActive || !canRun}
          onClick={onRunVerify}
          className="inline-flex items-center gap-1.5 h-7 px-3.5 rounded-full border-0 text-[11px] font-medium bg-zinc-950/85 hover:bg-zinc-900/95 text-white dark:bg-white/90 dark:text-zinc-950 shadow-[0_4px_16px_-2px_rgba(0,0,0,0.28),inset_0_1px_1px_rgba(255,255,255,0.38)] disabled:opacity-50 active:scale-[0.96] transition-all cursor-pointer"
        >
          {hasReport ? (
            <RotateCcw className="w-3 h-3" />
          ) : (
            <Play className="w-3 h-3 fill-current" />
          )}
          <span>{hasReport ? "按当前模式重验" : "开始验算"}</span>
        </button>
      </div>
    </div>
  );
}

function VerifierEditFields({
  latex,
  context,
  onChangeLatex,
  onChangeContext,
}: Readonly<{
  latex: string;
  context: string;
  onChangeLatex: (v: string) => void;
  onChangeContext: (v: string) => void;
}>) {
  return (
    <div className="space-y-2">
      <textarea
        value={latex}
        onChange={(e) => onChangeLatex(e.target.value)}
        rows={4}
        placeholder="输入或修改待验算的 LaTeX 公式与推导步骤..."
        className="w-full rounded-2xl border-0 p-3 text-xs font-mono leading-relaxed bg-white/85 dark:bg-zinc-900/80 text-foreground focus:outline-none focus:ring-2 focus:ring-sky-500/30 resize-y"
      />
      <input
        type="text"
        value={context}
        onChange={(e) => onChangeContext(e.target.value)}
        placeholder="可选：补充物理量定义、假设条件或所在段落语境..."
        className="w-full h-8 px-3 rounded-full border-0 text-xs bg-white/85 dark:bg-zinc-900/80 text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
      />
    </div>
  );
}

function VerifierInputPanel({
  latex,
  context,
  isActive,
  hasReport,
  onChangeLatex,
  onChangeContext,
  onRunVerify,
}: Readonly<{
  latex: string;
  context: string;
  isActive: boolean;
  hasReport: boolean;
  onChangeLatex: (v: string) => void;
  onChangeContext: (v: string) => void;
  onRunVerify: () => void;
}>) {
  const [editing, setEditing] = useState(false);

  return (
    <div
      onMouseMove={trackPointer120fps}
      className="rounded-2xl border-0 p-3.5 bg-zinc-100/65 dark:bg-zinc-950/45 shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.05)] dark:shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.35)] space-y-2.5"
    >
      <VerifierInputToolbar
        editing={editing}
        isActive={isActive}
        hasReport={hasReport}
        canRun={Boolean(latex.trim())}
        onToggleEdit={() => setEditing((prev) => !prev)}
        onRunVerify={onRunVerify}
      />
      {editing ? (
        <VerifierEditFields
          latex={latex}
          context={context}
          onChangeLatex={onChangeLatex}
          onChangeContext={onChangeContext}
        />
      ) : (
        <div className="max-h-36 overflow-y-auto px-1 py-0.5 text-xs sm:text-sm leading-relaxed text-foreground">
          <MathText text={normalizePreviewText(latex)} />
        </div>
      )}
    </div>
  );
}

function wrapModalAction<A extends unknown[]>(
  onClose: () => void,
  fn?: (...args: A) => void,
) {
  if (!fn) return;

  return (...args: A) => {
    onClose();
    setTimeout(() => fn(...args), DIALOG_SWITCH_DELAY_MS);
  };
}

function buildAnnotationAction(
  closeModal: () => void,
  latex: string,
  onConvertToAnnotation?: (summary: string, sourceLatex: string) => void,
) {
  if (!onConvertToAnnotation) return;

  return wrapModalAction(closeModal, (sum: string) =>
    onConvertToAnnotation(sum, latex),
  );
}

function buildReportActions(
  closeModal: () => void,
  latex: string,
  props: Readonly<LatexVerifierModalProps>,
) {
  return {
    onConvertToAnnotation: buildAnnotationAction(
      closeModal,
      latex,
      props.onConvertToAnnotation,
    ),
    onInsertToEditor: wrapModalAction(closeModal, props.onInsertToEditor),
    onReplaceInEditor: wrapModalAction(closeModal, props.onReplaceInEditor),
  };
}

function resetResidualBodyPointerEvents(): void {
  if (typeof document === "undefined") return;
  if (document.body.style.pointerEvents === "none")
    document.body.style.pointerEvents = "";
}

function useResetResidualPointerEvents(open: boolean) {
  useEffect(() => {
    if (open) return resetResidualBodyPointerEvents;

    const timer = setTimeout(
      resetResidualBodyPointerEvents,
      DIALOG_SWITCH_DELAY_MS,
    );

    return () => {
      clearTimeout(timer);
      resetResidualBodyPointerEvents();
    };
  }, [open]);
}

function VerifierDialogBody({
  s,
  actions,
}: Readonly<{
  s: ReturnType<typeof useLatexVerifierSession>;
  actions: ReturnType<typeof buildReportActions>;
}>) {
  return (
    <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <VerifierModeSelector mode={s.mode} onSelectMode={s.setMode} />
        <DeepThinkingTogglePill
          enabled={s.deepThinking}
          disabled={s.isActive}
          onToggle={s.toggleDeepThinking}
        />
      </div>
      <VerifierInputPanel
        latex={s.latex}
        context={s.context}
        isActive={s.isActive}
        hasReport={Boolean(s.reportText)}
        onChangeLatex={s.setLatex}
        onChangeContext={s.setContext}
        onRunVerify={s.runVerify}
      />
      <div>
        <VerifierCacheBanner
          cacheSource={s.cacheMeta.source}
          firstVerifiedUserName={s.cacheMeta.firstVerifiedUserName}
          hitCount={s.cacheMeta.hitCount}
          isBusy={s.isActive}
          onForceRerun={s.forceRerun}
        />
        <LatexVerifierReportView
          reasoningText={s.reasoningText}
          reportText={s.reportText}
          isActive={s.isActive}
          hasResult={s.hasResult}
          onStop={s.stop}
          onConvertToAnnotation={actions.onConvertToAnnotation}
          onInsertToEditor={actions.onInsertToEditor}
          onReplaceInEditor={actions.onReplaceInEditor}
        />
      </div>
    </div>
  );
}

export function LatexVerifierModal(props: Readonly<LatexVerifierModalProps>) {
  const s = useLatexVerifierSession(props.defaultContext ?? "");
  const closeModal = () => s.handleOpenChange(false);
  const actions = buildReportActions(closeModal, s.latex, props);

  useResetResidualPointerEvents(s.open);

  return (
    <Dialog open={s.open} onOpenChange={s.handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-3xl p-0 gap-0 overflow-hidden max-h-[88vh] flex flex-col"
      >
        <VerifierHeader
          creditBalance={s.creditBalance}
          showDeduction={s.showDeduction}
          deductedAmount={s.deductedAmount}
          onClose={closeModal}
        />
        <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-zinc-200/80 dark:via-zinc-800/80 to-transparent" />
        <VerifierHistoryBar
          entries={s.recentHistory}
          activeKey={s.cacheMeta.activeKey}
          onSelect={s.loadHistoryEntry}
          onClear={s.clearHistory}
        />
        <VerifierDialogBody s={s} actions={actions} />
      </DialogContent>
    </Dialog>
  );
}
