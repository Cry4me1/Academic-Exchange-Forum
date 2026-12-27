import { createServerClient } from "@supabase/ssr";

export type VerifyMode =
  "comprehensive" | "dimensions" | "equivalence" | "expand_steps";

export function createSupabaseEdgeClient(req: Request) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    {
      cookies: {
        getAll() {
          const cookieHeader = req.headers.get("cookie") || "";

          return cookieHeader
            .split(";")
            .map((c) => {
              const [name, ...rest] = c.trim().split("=");

              return { name, value: rest.join("=") };
            })
            .filter((c) => c.name);
        },
        setAll() {
          // Edge 函数中不设置 cookie
        },
      },
    },
  );
}

export type SupabaseEdgeClient = ReturnType<typeof createSupabaseEdgeClient>;

export interface VerifiedFormulaCacheRecord {
  formulaHash: string;
  mode: VerifyMode;
  latexSnippet: string;
  reportText: string;
  reasoningText: string;
  firstVerifiedUserName: string;
  hitCount: number;
  createdAt: string;
  storageTier: "code_execution_cache" | "latex_verification_cache";
}

export interface SaveVerifiedFormulaInput {
  formulaHash: string;
  mode: VerifyMode;
  latex: string;
  context?: string;
  deepThinking: boolean;
  reportText: string;
  reasoningText: string;
  userId: string;
}

interface PrimaryCacheRow {
  formula_hash: string;
  mode: VerifyMode;
  latex_snippet: string;
  report_text: string;
  reasoning_text: string | null;
  first_verified_user_name: string | null;
  hit_count: number | null;
  created_at: string;
}

interface FallbackCodeCacheRow {
  code_hash: string;
  code_snippet: string;
  stdout: string | null;
  stderr: string | null;
  first_run_user_name: string | null;
  hit_count: number | null;
  created_at: string;
}

const TABLE_LATEX_CACHE = "latex_verification_cache";
const TABLE_CODE_CACHE = "code_execution_cache";
const DEFAULT_USER_LABEL = "学术同行";
const HASH_PREFIX = "latex_verify_v1";
const HEX_PAD_LEN = 2;
const HEX_RADIX = 16;

export function normalizeVerifyMode(raw: unknown): VerifyMode {
  if (raw === "equivalence" || raw === "dimensions" || raw === "expand_steps")
    return raw;

  return "comprehensive";
}

export function normalizeLatexForCache(latex: string): string {
  return latex
    .trim()
    .replaceAll("\r\n", "\n")
    .replaceAll(/[ \t]+/g, " ");
}

export async function computeFormulaVerifyHash(
  latex: string,
  mode: VerifyMode,
): Promise<string> {
  const payload = `${HASH_PREFIX}::${mode}::${normalizeLatexForCache(latex)}`;
  const bytes = new TextEncoder().encode(payload);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);

  return [...new Uint8Array(digest)]
    .map((b) => b.toString(HEX_RADIX).padStart(HEX_PAD_LEN, "0"))
    .join("");
}

function isMissingRelationError(
  error: { code?: string | null; message?: string | null } | null,
): boolean {
  if (!error) return false;

  const message = error.message ?? "";

  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    message.includes("does not exist") ||
    message.includes("Could not find")
  );
}

async function resolveVerifierDisplayName(
  supabase: SupabaseEdgeClient,
  userId: string,
): Promise<string> {
  try {
    const { data } = await supabase
      .from("profiles")
      .select("username")
      .eq("id", userId)
      .maybeSingle<{ username: string | null }>();

    const name = data?.username?.trim();

    return name && name.length > 0 ? name : DEFAULT_USER_LABEL;
  } catch {
    return DEFAULT_USER_LABEL;
  }
}

async function incrementHitQuietly(
  supabase: SupabaseEdgeClient,
  rpcName: string,
  formulaHash: string,
): Promise<void> {
  try {
    await supabase.rpc(rpcName, { target_hash: formulaHash });
  } catch {
    // 命中计数更新失败不影响主查询响应
  }
}

async function lookupPrimaryLatexCache(
  supabase: SupabaseEdgeClient,
  formulaHash: string,
): Promise<{
  missingTable: boolean;
  record: VerifiedFormulaCacheRecord | null;
}> {
  const { data, error } = await supabase
    .from(TABLE_LATEX_CACHE)
    .select(
      "formula_hash, mode, latex_snippet, report_text, reasoning_text, first_verified_user_name, hit_count, created_at",
    )
    .eq("formula_hash", formulaHash)
    .maybeSingle<PrimaryCacheRow>();

  if (isMissingRelationError(error)) {
    return { missingTable: true, record: null };
  }

  if (error || !data?.report_text) {
    return { missingTable: false, record: null };
  }

  void incrementHitQuietly(
    supabase,
    "increment_latex_verify_cache_hits",
    formulaHash,
  );

  return {
    missingTable: false,
    record: {
      formulaHash: data.formula_hash,
      mode: normalizeVerifyMode(data.mode),
      latexSnippet: data.latex_snippet,
      reportText: data.report_text,
      reasoningText: data.reasoning_text ?? "",
      firstVerifiedUserName:
        data.first_verified_user_name ?? DEFAULT_USER_LABEL,
      hitCount: (data.hit_count ?? 1) + 1,
      createdAt: data.created_at,
      storageTier: TABLE_LATEX_CACHE,
    },
  };
}

async function lookupFallbackCodeCache(
  supabase: SupabaseEdgeClient,
  formulaHash: string,
  mode: VerifyMode,
): Promise<VerifiedFormulaCacheRecord | null> {
  const { data, error } = await supabase
    .from(TABLE_CODE_CACHE)
    .select(
      "code_hash, code_snippet, stdout, stderr, first_run_user_name, hit_count, created_at",
    )
    .eq("code_hash", formulaHash)
    .eq("language", `latex_${mode}`)
    .maybeSingle<FallbackCodeCacheRow>();

  if (error || !data?.stdout) return null;

  void incrementHitQuietly(supabase, "increment_code_cache_hits", formulaHash);

  return {
    formulaHash: data.code_hash,
    mode,
    latexSnippet: data.code_snippet,
    reportText: data.stdout,
    reasoningText: data.stderr ?? "",
    firstVerifiedUserName: data.first_run_user_name ?? DEFAULT_USER_LABEL,
    hitCount: (data.hit_count ?? 1) + 1,
    createdAt: data.created_at,
    storageTier: TABLE_CODE_CACHE,
  };
}

export async function lookupVerifiedFormulaCache(
  supabase: SupabaseEdgeClient,
  formulaHash: string,
  mode: VerifyMode,
): Promise<VerifiedFormulaCacheRecord | null> {
  try {
    const primary = await lookupPrimaryLatexCache(supabase, formulaHash);

    if (primary.record) return primary.record;

    return await lookupFallbackCodeCache(supabase, formulaHash, mode);
  } catch (error) {
    console.warn("[LaTeX Verify] 查询云端缓存异常:", error);

    return null;
  }
}

async function saveFallbackCodeCache(
  supabase: SupabaseEdgeClient,
  input: SaveVerifiedFormulaInput,
  displayName: string,
): Promise<void> {
  const { error } = await supabase.from(TABLE_CODE_CACHE).upsert(
    {
      code_hash: input.formulaHash,
      language: `latex_${input.mode}`,
      code_snippet: input.latex,
      first_run_by: input.userId,
      first_run_user_name: displayName,
      stdout: input.reportText,
      stderr: input.reasoningText || null,
      execution_time_ms: 0,
      hit_count: 1,
    },
    { onConflict: "code_hash" },
  );

  if (error) console.error("[LaTeX Verify] 回退表持久化写入失败:", error);
}

export async function saveVerifiedFormulaCache(
  supabase: SupabaseEdgeClient,
  input: SaveVerifiedFormulaInput,
): Promise<void> {
  if (!input.reportText.trim()) return;

  try {
    const displayName = await resolveVerifierDisplayName(
      supabase,
      input.userId,
    );

    const { error } = await supabase.from(TABLE_LATEX_CACHE).upsert(
      {
        formula_hash: input.formulaHash,
        mode: input.mode,
        latex_snippet: input.latex,
        context_snippet: input.context?.trim() || null,
        deep_thinking: input.deepThinking,
        report_text: input.reportText,
        reasoning_text: input.reasoningText || null,
        first_verified_by: input.userId,
        first_verified_user_name: displayName,
      },
      { onConflict: "formula_hash" },
    );

    if (!error) return;

    if (isMissingRelationError(error)) {
      await saveFallbackCodeCache(supabase, input, displayName);

      return;
    }

    console.error("[LaTeX Verify] 云端缓存写入失败:", error);
  } catch (error) {
    console.error("[LaTeX Verify] 云端缓存保存异常:", error);
  }
}
