"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Brain,
  Check,
  ChevronDown,
  ChevronRight,
  MessageSquarePlus,
  Replace,
  Sparkles,
  TextQuote,
} from "lucide-react";
import { CopyMorphButton } from "@/components/ui/copy-morph-button";
import { cn } from "@/lib/utils";
import { MOTION_EASINGS } from "@/lib/motion-tokens";
import {
  buildAnnotationSummary,
  extractLatestLatexBlock,
  renderMarkdownWithKatex,
} from "./latex-verifier-utils";
import {
  StreamingReportFooter,
  VerifierWaitingState,
} from "./LatexVerifierPanels";

type EditorActionKind = "insert" | "replace";
type AppliedActionState = EditorActionKind | null;

const COLLAPSE_DURATION_SECONDS = 0.2;
const RENDER_THROTTLE_MS = 180;

function useThrottledValue(value: string, active: boolean): string {
  const [throttled, setThrottled] = useState(value);
  const lastSyncRef = useRef(0);

  useEffect(() => {
    if (!active) {
      setThrottled(value);
      lastSyncRef.current = Date.now();

      return;
    }

    const elapsed = Date.now() - lastSyncRef.current;
    const delay = Math.max(0, RENDER_THROTTLE_MS - elapsed);
    const timer = setTimeout(() => {
      lastSyncRef.current = Date.now();
      setThrottled(value);
    }, delay);

    return () => clearTimeout(timer);
  }, [value, active]);

  return active ? throttled : value;
}

interface LatexVerifierReportViewProps {
  reasoningText: string;
  reportText: string;
  isActive: boolean;
  hasResult: boolean;
  onStop?: () => void;
  onConvertToAnnotation?: (summary: string) => void;
  onInsertToEditor?: (latex: string) => void;
  onReplaceInEditor?: (latex: string) => void;
}

function ReasoningCollapseContent({
  expanded,
  reasoningText,
}: Readonly<{
  expanded: boolean;
  reasoningText: string;
}>) {
  return (
    <AnimatePresence initial={false}>
      {expanded && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{
            duration: COLLAPSE_DURATION_SECONDS,
            ease: MOTION_EASINGS.snappy,
          }}
          className="overflow-hidden"
        >
          <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-violet-300/50 dark:via-violet-700/40 to-transparent" />
          <pre className="max-h-48 overflow-y-auto px-3.5 py-2.5 text-[11px] font-mono text-muted-foreground whitespace-pre-wrap leading-relaxed break-words">
            {reasoningText}
          </pre>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ReasoningCollapsePanel({
  reasoningText,
  isStreamingThinking,
}: Readonly<{
  reasoningText: string;
  isStreamingThinking: boolean;
}>) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (isStreamingThinking) setExpanded(true);
  }, [isStreamingThinking]);

  if (!reasoningText) return null;

  return (
    <div className="rounded-2xl border-0 bg-violet-500/[0.06] dark:bg-violet-500/[0.09] overflow-hidden shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.6)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.08)]">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
      >
        <Brain
          className={cn(
            "w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0",
            isStreamingThinking && "animate-pulse",
          )}
        />
        <span>
          {isStreamingThinking
            ? "深度推演思考链进行中"
            : "查看形式化推演过程 (CoT)"}
        </span>
        <span className="text-[11px] font-mono text-violet-600/80 dark:text-violet-400/80 tabular-nums">
          ({reasoningText.length} 字)
        </span>
        {expanded ? (
          <ChevronDown className="w-3.5 h-3.5 ml-auto shrink-0" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 ml-auto shrink-0" />
        )}
      </button>
      <ReasoningCollapseContent
        expanded={expanded}
        reasoningText={reasoningText}
      />
    </div>
  );
}

function EditorActionChip({
  isApplied,
  label,
  idleIcon,
  className,
  onClick,
}: Readonly<{
  isApplied: boolean;
  label: string;
  idleIcon: React.ReactNode;
  className: string;
  onClick: () => void;
}>) {
  return (
    <button type="button" onClick={onClick} className={className}>
      {isApplied ? <Check className="w-3 h-3" /> : idleIcon}
      <span>{label}</span>
    </button>
  );
}

function EditorApplyButtons({
  primaryLatex,
  appliedAction,
  onApply,
  onInsertToEditor,
  onReplaceInEditor,
}: Readonly<{
  primaryLatex: string;
  appliedAction: AppliedActionState;
  onApply: (action: EditorActionKind) => void;
  onInsertToEditor?: (latex: string) => void;
  onReplaceInEditor?: (latex: string) => void;
}>) {
  if (!primaryLatex) return null;

  return (
    <>
      {onInsertToEditor && (
        <EditorActionChip
          isApplied={appliedAction === "insert"}
          label="插入补全推导"
          idleIcon={<TextQuote className="w-3 h-3" />}
          onClick={() => {
            onInsertToEditor(primaryLatex);
            onApply("insert");
          }}
          className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full border-0 text-[11px] font-medium bg-sky-500/15 hover:bg-sky-500/22 text-sky-700 dark:text-sky-300 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.75)] active:scale-[0.96] transition-all cursor-pointer"
        />
      )}
      {onReplaceInEditor && (
        <EditorActionChip
          isApplied={appliedAction === "replace"}
          label="替换选中公式"
          idleIcon={<Replace className="w-3 h-3" />}
          onClick={() => {
            onReplaceInEditor(primaryLatex);
            onApply("replace");
          }}
          className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full border-0 text-[11px] font-medium bg-zinc-950/85 hover:bg-zinc-900/95 text-white dark:bg-white/90 dark:text-zinc-950 shadow-[0_4px_14px_-2px_rgba(0,0,0,0.24),inset_0_1px_1px_rgba(255,255,255,0.38)] active:scale-[0.96] transition-all cursor-pointer"
        />
      )}
    </>
  );
}

function ConvertAnnotationButton({
  reportText,
  onConvertToAnnotation,
}: Readonly<{
  reportText: string;
  onConvertToAnnotation?: (summary: string) => void;
}>) {
  if (!onConvertToAnnotation) return null;

  return (
    <button
      type="button"
      onClick={() => onConvertToAnnotation(buildAnnotationSummary(reportText))}
      className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full border-0 text-[11px] font-medium bg-amber-500/15 hover:bg-amber-500/22 text-amber-800 dark:text-amber-300 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.75)] active:scale-[0.96] transition-all cursor-pointer"
    >
      <MessageSquarePlus className="w-3 h-3" />
      <span>转为行间批注</span>
    </button>
  );
}

function VerifierActionButtons({
  primaryLatex,
  reportText,
  appliedAction,
  onApply,
  onConvertToAnnotation,
  onInsertToEditor,
  onReplaceInEditor,
}: Readonly<{
  primaryLatex: string;
  reportText: string;
  appliedAction: AppliedActionState;
  onApply: (action: EditorActionKind) => void;
  onConvertToAnnotation?: (summary: string) => void;
  onInsertToEditor?: (latex: string) => void;
  onReplaceInEditor?: (latex: string) => void;
}>) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {primaryLatex && (
        <CopyMorphButton
          valueToCopy={primaryLatex}
          surface="glass"
          auraTone="amber"
          showLabel
          idleLabel="复制补全 TeX"
          copiedLabel="已复制 TeX"
          iconClassName="w-3 h-3"
        />
      )}
      <ConvertAnnotationButton
        reportText={reportText}
        onConvertToAnnotation={onConvertToAnnotation}
      />
      <EditorApplyButtons
        primaryLatex={primaryLatex}
        appliedAction={appliedAction}
        onApply={onApply}
        onInsertToEditor={onInsertToEditor}
        onReplaceInEditor={onReplaceInEditor}
      />
    </div>
  );
}

function VerifierActionCard({
  primaryLatex,
  reportText,
  onConvertToAnnotation,
  onInsertToEditor,
  onReplaceInEditor,
}: Readonly<{
  primaryLatex: string;
  reportText: string;
  onConvertToAnnotation?: (summary: string) => void;
  onInsertToEditor?: (latex: string) => void;
  onReplaceInEditor?: (latex: string) => void;
}>) {
  const [appliedAction, setAppliedAction] = useState<AppliedActionState>(null);

  if (!primaryLatex && !onConvertToAnnotation) return null;

  return (
    <div className="rounded-2xl border-0 p-3.5 bg-white/75 dark:bg-zinc-900/65 backdrop-blur-xl shadow-[0_8px_24px_-6px_rgba(0,0,0,0.06),inset_0_1px_0.5px_rgba(255,255,255,0.85)] dark:shadow-[0_8px_24px_-6px_rgba(0,0,0,0.45),inset_0_1px_0.5px_rgba(255,255,255,0.12)] space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
          <Sparkles className="w-3.5 h-3.5 text-sky-500 shrink-0" />
          <span>
            {primaryLatex
              ? "补全与修正后的 LaTeX 推导代码"
              : "验算报告快捷应用"}
          </span>
        </div>
        <VerifierActionButtons
          primaryLatex={primaryLatex}
          reportText={reportText}
          appliedAction={appliedAction}
          onApply={setAppliedAction}
          onConvertToAnnotation={onConvertToAnnotation}
          onInsertToEditor={onInsertToEditor}
          onReplaceInEditor={onReplaceInEditor}
        />
      </div>
      {primaryLatex && (
        <pre className="max-h-32 overflow-auto rounded-xl bg-zinc-950/90 dark:bg-black/60 text-zinc-100 p-3 text-[11px] font-mono leading-relaxed select-all">
          {primaryLatex}
        </pre>
      )}
    </div>
  );
}

export function LatexVerifierReportView({
  reasoningText,
  reportText,
  isActive,
  hasResult,
  onStop,
  onConvertToAnnotation,
  onInsertToEditor,
  onReplaceInEditor,
}: Readonly<LatexVerifierReportViewProps>) {
  const displayReportText = useThrottledValue(reportText, isActive);
  const renderedHtml = useMemo(
    () => renderMarkdownWithKatex(displayReportText),
    [displayReportText],
  );
  const primaryLatex = useMemo(
    () => extractLatestLatexBlock(reportText),
    [reportText],
  );

  if (isActive && !reportText && !reasoningText)
    return <VerifierWaitingState onStop={onStop} />;

  return (
    <div className="space-y-3">
      <ReasoningCollapsePanel
        reasoningText={reasoningText}
        isStreamingThinking={isActive && !reportText}
      />
      {reportText && (
        <div className="rounded-2xl border-0 p-4 sm:p-5 bg-white/65 dark:bg-zinc-900/55 backdrop-blur-xl shadow-[0_8px_28px_-6px_rgba(0,0,0,0.05),inset_0_1px_0.5px_rgba(255,255,255,0.85)] dark:shadow-[0_8px_28px_-6px_rgba(0,0,0,0.4),inset_0_1px_0.5px_rgba(255,255,255,0.1)]">
          <div
            className="prose prose-sm dark:prose-invert max-w-none prose-headings:text-sm prose-headings:font-semibold prose-headings:mt-4 prose-headings:mb-2 prose-p:leading-relaxed prose-table:text-xs prose-th:bg-zinc-100/70 dark:prose-th:bg-zinc-800/70 prose-th:px-2.5 prose-th:py-1.5 prose-td:px-2.5 prose-td:py-1.5 prose-pre:rounded-xl prose-pre:bg-zinc-950/90 prose-pre:text-zinc-100 prose-pre:text-xs"
            dangerouslySetInnerHTML={{ __html: renderedHtml }}
          />
          {isActive && <StreamingReportFooter onStop={onStop} />}
        </div>
      )}
      {hasResult && (
        <VerifierActionCard
          primaryLatex={primaryLatex}
          reportText={reportText}
          onConvertToAnnotation={onConvertToAnnotation}
          onInsertToEditor={onInsertToEditor}
          onReplaceInEditor={onReplaceInEditor}
        />
      )}
    </div>
  );
}
