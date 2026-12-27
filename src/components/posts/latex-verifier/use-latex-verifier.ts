"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { toast } from "sonner";
import {
  buildLocalVerifyKey,
  clearLocalVerificationHistory,
  createVerifierFormControls,
  EMPTY_CACHE_META,
  extractAssistantParts,
  getRecentVerifications,
  INITIAL_CACHE_STATE,
  notifyVerifierError,
  resolveVerifiedReportFromCaches,
  saveLocalCachedVerification,
  type CachedLatexVerificationEntry,
  type VerifierCacheState,
  type VerifierFormState,
} from "./latex-verifier-storage";
import {
  OPEN_LATEX_VERIFIER_EVENT,
  type LatexVerifierTriggerDetail,
  type LatexVerifyMode,
} from "./latex-verifier-utils";
import { useVerifierCredits } from "./LatexVerifierPanels";

interface ActiveVerifyJob {
  latex: string;
  mode: LatexVerifyMode;
  context: string;
  deepThinking: boolean;
}

type SetForm = Dispatch<SetStateAction<VerifierFormState>>;
type SetCache = Dispatch<SetStateAction<VerifierCacheState>>;
type VerifierChat = ReturnType<typeof useVerifierChat>;

function useVerifierChat(refreshCredits: () => Promise<void>) {
  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/ai/latex-verify" }),
    [],
  );
  const { messages, sendMessage, status, setMessages, stop } = useChat({
    id: "latex-verifier",
    transport,
    onFinish: () => {
      void refreshCredits();
    },
    onError: notifyVerifierError,
  });

  return {
    messages,
    sendMessage,
    status,
    resetMessages: useCallback(() => setMessages([]), [setMessages]),
    stopStream: useCallback(() => void stop(), [stop]),
  };
}

interface BridgeOpts {
  defaultContext: string;
  open: boolean;
  setOpen: (v: boolean) => void;
  setForm: SetForm;
  resetAllOutput: () => void;
  refreshCredits: () => Promise<void>;
  executeVerify: (l: string, m: LatexVerifyMode, c: string) => Promise<void>;
}

function useVerifierEventBridge(params: BridgeOpts) {
  const pendingRef = useRef<Omit<ActiveVerifyJob, "deepThinking"> | null>(null);
  const ref = useRef(params);
  ref.current = params;

  useEffect(() => {
    const onTrigger = (e: Event) => {
      const { detail } = e as CustomEvent<
        LatexVerifierTriggerDetail | undefined
      >;

      if (!detail?.latex) return;

      const cur = ref.current;
      const mode = detail.mode ?? "comprehensive";
      const context = detail.context ?? cur.defaultContext;

      cur.setForm((p) => ({ ...p, latex: detail.latex, context, mode }));
      cur.resetAllOutput();
      pendingRef.current = { latex: detail.latex, mode, context };
      cur.setOpen(true);
      void cur.refreshCredits();
    };

    globalThis.addEventListener(OPEN_LATEX_VERIFIER_EVENT, onTrigger);

    return () =>
      globalThis.removeEventListener(OPEN_LATEX_VERIFIER_EVENT, onTrigger);
  }, []);

  const { open, executeVerify } = params;

  useEffect(() => {
    if (!open || !pendingRef.current) return;

    const job = pendingRef.current;
    pendingRef.current = null;
    void executeVerify(job.latex, job.mode, job.context);
  }, [open, executeVerify]);
}

function useVerifierSyncEffects(
  open: boolean,
  status: string,
  live: { reportText: string; reasoningText: string },
  activeJobRef: RefObject<ActiveVerifyJob | null>,
  setCache: SetCache,
) {
  useEffect(() => {
    if (open) setCache((p) => ({ ...p, history: getRecentVerifications() }));
  }, [open, setCache]);

  useEffect(() => {
    if (status !== "ready" || !activeJobRef.current || !live.reportText.trim())
      return;

    const job = activeJobRef.current;
    activeJobRef.current = null;
    const history = saveLocalCachedVerification({
      mode: job.mode,
      latex: job.latex,
      context: job.context || undefined,
      reportText: live.reportText,
      reasoningText: live.reasoningText,
      deepThinking: job.deepThinking,
      source: "local",
    });

    setCache((p) => ({
      ...p,
      history,
      meta: {
        source: "local",
        activeKey: buildLocalVerifyKey(job.latex, job.mode),
      },
    }));
  }, [activeJobRef, live.reasoningText, live.reportText, setCache, status]);
}

async function tryApplyCacheHit(
  job: ActiveVerifyJob,
  controller: AbortController,
  chat: VerifierChat,
  setCache: SetCache,
): Promise<boolean> {
  setCache((p) => ({ ...p, isChecking: true }));
  const res = await resolveVerifiedReportFromCaches(
    job.latex,
    job.mode,
    job.context,
    controller.signal,
  );

  if (controller.signal.aborted) return true;

  setCache((p) => ({
    ...p,
    isChecking: false,
    output: res.hit && res.output ? res.output : p.output,
    meta: res.hit && res.meta ? res.meta : p.meta,
    history: res.historyList ?? p.history,
  }));

  if (res.hit && res.output && res.meta) {
    chat.resetMessages();

    return true;
  }

  return false;
}

async function runVerifyPipeline(opts: {
  job: ActiveVerifyJob;
  forceRerun?: boolean;
  abortCacheRef: RefObject<AbortController | null>;
  cancelCache: () => void;
  chat: VerifierChat;
  setCache: SetCache;
  activeJobRef: RefObject<ActiveVerifyJob | null>;
}): Promise<void> {
  const {
    job,
    forceRerun,
    abortCacheRef,
    cancelCache,
    chat,
    setCache,
    activeJobRef,
  } = opts;

  cancelCache();
  chat.stopStream();
  activeJobRef.current = null;

  if (!forceRerun) {
    const controller = new AbortController();
    abortCacheRef.current = controller;

    if (await tryApplyCacheHit(job, controller, chat, setCache)) return;
  }

  setCache((p) => ({ ...p, output: null, meta: EMPTY_CACHE_META }));
  chat.resetMessages();
  activeJobRef.current = job;
  await chat.sendMessage(
    { text: "请验算该数学推导" },
    { body: { ...job, context: job.context || undefined } },
  );
}

function useVerifyController(
  deepThinking: boolean,
  chat: VerifierChat,
  setCache: SetCache,
  activeJobRef: RefObject<ActiveVerifyJob | null>,
) {
  const abortCacheRef = useRef<AbortController | null>(null);
  const cancelCache = useCallback(() => {
    abortCacheRef.current?.abort();
    abortCacheRef.current = null;
    setCache((p) => (p.isChecking ? { ...p, isChecking: false } : p));
  }, [setCache]);

  const executeVerify = useCallback(
    async (
      targetLatex: string,
      targetMode: LatexVerifyMode,
      targetContext: string,
      options?: { forceRerun?: boolean },
    ) => {
      const trimmed = targetLatex.trim();

      if (!trimmed) {
        toast.error("请先提供或输入待验算的公式推导");

        return;
      }

      await runVerifyPipeline({
        job: {
          latex: trimmed,
          mode: targetMode,
          context: targetContext.trim(),
          deepThinking,
        },
        forceRerun: options?.forceRerun,
        abortCacheRef,
        cancelCache,
        chat,
        setCache,
        activeJobRef,
      });
    },
    [activeJobRef, cancelCache, chat, deepThinking, setCache],
  );

  return { executeVerify, cancelCache };
}

function useVerifierActions(
  cancelCache: () => void,
  activeJobRef: RefObject<ActiveVerifyJob | null>,
  chat: VerifierChat,
  setForm: SetForm,
  setCache: SetCache,
) {
  const stop = useCallback(() => {
    cancelCache();
    activeJobRef.current = null;
    chat.stopStream();
  }, [activeJobRef, cancelCache, chat]);

  const resetAllOutput = useCallback(() => {
    stop();
    setCache((p) => ({ ...p, output: null, meta: EMPTY_CACHE_META }));
    chat.resetMessages();
  }, [chat, setCache, stop]);

  const loadHistoryEntry = useCallback(
    (entry: CachedLatexVerificationEntry) => {
      stop();
      chat.resetMessages();
      setForm({
        latex: entry.latex,
        context: entry.context ?? "",
        mode: entry.mode,
        deepThinking: entry.deepThinking,
      });
      setCache((p) => ({
        ...p,
        output: {
          reportText: entry.reportText,
          reasoningText: entry.reasoningText,
        },
        meta: {
          source: entry.source === "cloud" ? "cloud_latex" : "local",
          firstVerifiedUserName: entry.firstVerifiedUserName,
          hitCount: entry.hitCount,
          activeKey: entry.key,
        },
      }));
    },
    [chat, setCache, setForm, stop],
  );

  const clearHistory = useCallback(() => {
    const empty = clearLocalVerificationHistory();
    setCache((p) => ({ ...p, history: empty, meta: EMPTY_CACHE_META }));
  }, [setCache]);

  return { stop, resetAllOutput, loadHistoryEntry, clearHistory };
}

function useVerifierCoreSetup(
  open: boolean,
  deepThinking: boolean,
  setForm: SetForm,
  setCache: SetCache,
) {
  const activeJobRef = useRef<ActiveVerifyJob | null>(null);
  const credits = useVerifierCredits();
  const chat = useVerifierChat(credits.refreshCredits);
  const live = useMemo(
    () => extractAssistantParts(chat.messages),
    [chat.messages],
  );
  const { executeVerify, cancelCache } = useVerifyController(
    deepThinking,
    chat,
    setCache,
    activeJobRef,
  );
  useVerifierSyncEffects(open, chat.status, live, activeJobRef, setCache);
  const actions = useVerifierActions(
    cancelCache,
    activeJobRef,
    chat,
    setForm,
    setCache,
  );

  return { credits, chat, live, executeVerify, actions };
}

interface BuildSessionOpts {
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  form: VerifierFormState;
  setForm: SetForm;
  cache: VerifierCacheState;
  setup: ReturnType<typeof useVerifierCoreSetup>;
}

function buildSessionApi(opts: BuildSessionOpts) {
  const { open, setOpen, form, setForm, cache, setup } = opts;
  const reportText = cache.output?.reportText ?? setup.live.reportText;
  const isActive =
    cache.isChecking ||
    setup.chat.status === "submitted" ||
    setup.chat.status === "streaming";

  return {
    open,
    handleOpenChange: (next: boolean) => {
      if (!next) setup.actions.stop();

      setOpen(next);
    },
    ...form,
    ...createVerifierFormControls(setForm),
    ...setup.credits,
    cacheMeta: cache.meta,
    recentHistory: cache.history,
    loadHistoryEntry: setup.actions.loadHistoryEntry,
    clearHistory: setup.actions.clearHistory,
    reasoningText: cache.output?.reasoningText ?? setup.live.reasoningText,
    reportText,
    isCheckingCache: cache.isChecking,
    isActive,
    hasResult: !isActive && Boolean(reportText),
    stop: setup.actions.stop,
    runVerify: () =>
      void setup.executeVerify(form.latex, form.mode, form.context),
    forceRerun: () =>
      void setup.executeVerify(form.latex, form.mode, form.context, {
        forceRerun: true,
      }),
  };
}

export function useLatexVerifierSession(defaultContext = "") {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<VerifierFormState>({
    latex: "",
    context: defaultContext,
    mode: "comprehensive",
    deepThinking: false,
  });
  const [cache, setCache] = useState<VerifierCacheState>(INITIAL_CACHE_STATE);
  const setup = useVerifierCoreSetup(
    open,
    form.deepThinking,
    setForm,
    setCache,
  );

  useVerifierEventBridge({
    defaultContext,
    open,
    setOpen,
    setForm,
    resetAllOutput: setup.actions.resetAllOutput,
    refreshCredits: setup.credits.refreshCredits,
    executeVerify: setup.executeVerify,
  });

  return buildSessionApi({ open, setOpen, form, setForm, cache, setup });
}

export {
  MIN_VERIFY_CREDIT_COST,
  VERIFY_MODE_OPTIONS,
} from "./latex-verifier-storage";
export { useVerifierCredits } from "./LatexVerifierPanels";
