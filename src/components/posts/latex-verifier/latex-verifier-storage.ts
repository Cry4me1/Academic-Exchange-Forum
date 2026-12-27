import type { Dispatch, SetStateAction } from "react";
import type { UIMessage } from "ai";
import { toast } from "sonner";
import { getMyCredits } from "@/app/(protected)/credits/actions";
import type { LatexVerifyMode } from "./latex-verifier-utils";

export const MIN_VERIFY_CREDIT_COST = 8;

export const VERIFY_MODE_OPTIONS: {
  id: LatexVerifyMode;
  label: string;
  hint: string;
}[] = [
  { id: "comprehensive", label: "综合验算", hint: "等价性 + 量纲 + 补全步骤" },
  { id: "equivalence", label: "等价性核查", hint: "逐行检验代数与微积分变形" },
  { id: "dimensions", label: "量纲与符号", hint: "检查物理量纲与张量维度" },
  { id: "expand_steps", label: "补全跳步", hint: "展开省略的中间推导过程" },
];

export type VerifyCacheSource = "cloud_code" | "cloud_latex" | "local" | null;

export interface VerifierCacheMeta {
  source: VerifyCacheSource;
  firstVerifiedUserName?: string;
  hitCount?: number;
  activeKey: string | null;
}

export interface CloudVerifyCacheRecord {
  formulaHash: string;
  mode: LatexVerifyMode;
  latexSnippet: string;
  reportText: string;
  reasoningText: string;
  firstVerifiedUserName: string;
  hitCount: number;
  createdAt: string;
  storageTier: "code_execution_cache" | "latex_verification_cache";
}

export interface CachedLatexVerificationEntry {
  key: string;
  mode: LatexVerifyMode;
  latex: string;
  context?: string;
  reportText: string;
  reasoningText: string;
  deepThinking: boolean;
  source: "cloud" | "local";
  firstVerifiedUserName?: string;
  hitCount?: number;
  updatedAt: number;
}

export interface CacheResolutionResult {
  hit: boolean;
  output?: { reportText: string; reasoningText: string };
  meta?: VerifierCacheMeta;
  historyList?: CachedLatexVerificationEntry[];
}

export const EMPTY_CACHE_META: VerifierCacheMeta = {
  source: null,
  activeKey: null,
};

const STORAGE_KEY = "scholarly_latex_verifier_history_v1";
const MAX_HISTORY_ENTRIES = 20;
const MAX_STORED_REPORT_LEN = 24_000;
const MAX_GET_QUERY_LEN = 3800;
const FNV_OFFSET_A = 0x81_1c_9d_c5;
const FNV_OFFSET_B = 0x9e_37_79_b9;
const FNV_PRIME = 0x01_00_01_93;
const HEX_PAD_LEN = 8;
const HEX_RADIX = 16;

function normalizeClientLatex(latex: string): string {
  return latex
    .trim()
    .replaceAll("\r\n", "\n")
    .replaceAll(/[ \t]+/g, " ");
}

function hashFnv1a(text: string, seed: number): string {
  let hash = seed >>> 0;

  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.codePointAt(i) ?? 0;
    hash = Math.imul(hash, FNV_PRIME) >>> 0;
  }

  return hash.toString(HEX_RADIX).padStart(HEX_PAD_LEN, "0");
}

export function buildLocalVerifyKey(
  latex: string,
  mode: LatexVerifyMode,
): string {
  const normalized = normalizeClientLatex(latex);
  const partA = hashFnv1a(normalized, FNV_OFFSET_A);
  const partB = hashFnv1a(normalized, FNV_OFFSET_B);

  return `${mode}::${partA}${partB}::${normalized.length}`;
}

export function getRecentVerifications(): CachedLatexVerificationEntry[] {
  try {
    const raw = globalThis.localStorage.getItem(STORAGE_KEY);

    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is CachedLatexVerificationEntry =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as CachedLatexVerificationEntry).key === "string" &&
        typeof (item as CachedLatexVerificationEntry).reportText === "string" &&
        typeof (item as CachedLatexVerificationEntry).latex === "string",
    );
  } catch {
    return [];
  }
}

function persistHistoryList(entries: CachedLatexVerificationEntry[]): void {
  try {
    globalThis.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_HISTORY_ENTRIES)),
    );
  } catch {
    try {
      globalThis.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(entries.slice(0, Math.ceil(MAX_HISTORY_ENTRIES / 2))),
      );
    } catch {
      // 忽略 SSR 或存储空间受限场景
    }
  }
}

export function getLocalCachedVerification(
  latex: string,
  mode: LatexVerifyMode,
): CachedLatexVerificationEntry | null {
  const key = buildLocalVerifyKey(latex, mode);

  return getRecentVerifications().find((entry) => entry.key === key) ?? null;
}

export function saveLocalCachedVerification(
  input: Omit<CachedLatexVerificationEntry, "key" | "updatedAt">,
): CachedLatexVerificationEntry[] {
  if (!input.latex.trim() || !input.reportText.trim())
    return getRecentVerifications();

  const key = buildLocalVerifyKey(input.latex, input.mode);
  const existing = getRecentVerifications().filter((item) => item.key !== key);
  const nextEntry: CachedLatexVerificationEntry = {
    ...input,
    key,
    reportText: input.reportText.slice(0, MAX_STORED_REPORT_LEN),
    updatedAt: Date.now(),
  };
  const updated = [nextEntry, ...existing].slice(0, MAX_HISTORY_ENTRIES);

  persistHistoryList(updated);

  return updated;
}

export function clearLocalVerificationHistory(): CachedLatexVerificationEntry[] {
  try {
    globalThis.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 忽略 SSR 或权限受限异常
  }

  return [];
}

export async function fetchCloudCachedVerification(
  latex: string,
  mode: LatexVerifyMode,
  signal?: AbortSignal,
): Promise<CloudVerifyCacheRecord | null> {
  const cleanLatex = latex.trim();

  if (!cleanLatex || cleanLatex.length > MAX_GET_QUERY_LEN) return null;

  try {
    const params = new URLSearchParams({ latex: cleanLatex, mode });
    const res = await fetch(`/api/ai/latex-verify?${params.toString()}`, {
      method: "GET",
      signal,
    });

    if (!res.ok) return null;

    const payload = (await res.json()) as {
      cached?: boolean;
      record?: CloudVerifyCacheRecord | null;
    };

    return payload.cached && payload.record?.reportText ? payload.record : null;
  } catch {
    return null;
  }
}

async function resolveCloudVerification(
  latex: string,
  mode: LatexVerifyMode,
  context: string,
  signal: AbortSignal,
): Promise<CacheResolutionResult> {
  const cloudHit = await fetchCloudCachedVerification(latex, mode, signal);

  if (signal.aborted || !cloudHit) return { hit: false };

  const historyList = saveLocalCachedVerification({
    mode,
    latex,
    context: context.trim() || undefined,
    reportText: cloudHit.reportText,
    reasoningText: cloudHit.reasoningText,
    deepThinking: Boolean(cloudHit.reasoningText),
    source: "cloud",
    firstVerifiedUserName: cloudHit.firstVerifiedUserName,
    hitCount: cloudHit.hitCount,
  });

  return {
    hit: true,
    output: {
      reportText: cloudHit.reportText,
      reasoningText: cloudHit.reasoningText,
    },
    meta: {
      source:
        cloudHit.storageTier === "latex_verification_cache"
          ? "cloud_latex"
          : "cloud_code",
      firstVerifiedUserName: cloudHit.firstVerifiedUserName,
      hitCount: cloudHit.hitCount,
      activeKey: buildLocalVerifyKey(latex, mode),
    },
    historyList,
  };
}

export function resolveVerifiedReportFromCaches(
  latex: string,
  mode: LatexVerifyMode,
  context: string,
  signal: AbortSignal,
): Promise<CacheResolutionResult> {
  const localHit = getLocalCachedVerification(latex, mode);

  if (localHit) {
    return Promise.resolve({
      hit: true,
      output: {
        reportText: localHit.reportText,
        reasoningText: localHit.reasoningText,
      },
      meta: {
        source: "local",
        firstVerifiedUserName: localHit.firstVerifiedUserName,
        hitCount: localHit.hitCount,
        activeKey: localHit.key,
      },
    });
  }

  return resolveCloudVerification(latex, mode, context, signal);
}

export async function fetchSafeCreditBalance(
  hasPrevious: boolean,
): Promise<number | null> {
  try {
    const res = await getMyCredits();

    if ("error" in res && res.error && hasPrevious) return null;

    const rawBalance: unknown = res.balance;

    return typeof rawBalance === "number" ? rawBalance : 0;
  } catch {
    return null;
  }
}

export function extractAssistantParts(messages: UIMessage[]) {
  let assistantMsg: UIMessage | undefined;

  for (const msg of messages) {
    if (msg.role === "assistant") assistantMsg = msg;
  }

  if (!assistantMsg) return { reasoningText: "", reportText: "" };

  const { parts } = assistantMsg;
  const reasoningText = parts
    .filter((p) => p.type === "reasoning")
    .map((p) => p.text || "")
    .join("");
  const reportText = parts
    .filter((p) => p.type === "text")
    .map((p) => p.text || "")
    .join("");

  return { reasoningText, reportText };
}

export function notifyVerifierError(err: Error) {
  const msg = err.message || "";

  if (msg.includes("401") || msg.includes("请先登录")) {
    toast.error("请先登录后使用 LaTeX 公式验算助手");

    return;
  }

  if (msg.includes("402") || msg.includes("INSUFFICIENT_CREDITS")) {
    toast.error(
      `积分不足，公式推导验算最低消耗 ${MIN_VERIFY_CREDIT_COST} 积分。`,
      {
        action: {
          label: "去充值",
          onClick: () =>
            globalThis.dispatchEvent(new CustomEvent("open-recharge-dialog")),
        },
      },
    );

    return;
  }

  toast.error(`公式验算失败：${msg || "请稍后重试"}`);
}

export interface VerifierFormState {
  latex: string;
  context: string;
  mode: LatexVerifyMode;
  deepThinking: boolean;
}

export interface VerifierCacheState {
  isChecking: boolean;
  output: { reportText: string; reasoningText: string } | null;
  meta: VerifierCacheMeta;
  history: CachedLatexVerificationEntry[];
}

export const INITIAL_CACHE_STATE: VerifierCacheState = {
  isChecking: false,
  output: null,
  meta: EMPTY_CACHE_META,
  history: [],
};

export function createVerifierFormControls(
  setForm: Dispatch<SetStateAction<VerifierFormState>>,
) {
  return {
    setLatex: (v: string) => setForm((p) => ({ ...p, latex: v })),
    setContext: (v: string) => setForm((p) => ({ ...p, context: v })),
    setMode: (v: LatexVerifyMode) => setForm((p) => ({ ...p, mode: v })),
    toggleDeepThinking: () =>
      setForm((p) => ({ ...p, deepThinking: !p.deepThinking })),
  };
}
