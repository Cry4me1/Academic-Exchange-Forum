import { createDeepSeek } from "@ai-sdk/deepseek";
import { streamText } from "ai";
import {
  computeFormulaVerifyHash,
  createSupabaseEdgeClient,
  lookupVerifiedFormulaCache,
  normalizeVerifyMode,
  saveVerifiedFormulaCache,
  type VerifyMode,
} from "./cache";

export const runtime = "edge";

const deepseek = createDeepSeek({
  apiKey: process.env.DEEPSEEK_API_KEY,
});

const MIN_VERIFY_CREDIT_COST = 8;
const TOKENS_PER_CREDIT = 40;
const MAX_LATEX_LENGTH = 6000;
const MAX_CONTEXT_LENGTH = 1500;

const MODE_LABELS: Record<VerifyMode, string> = {
  comprehensive: "全维综合验算",
  equivalence: "上下步等价性",
  dimensions: "量纲与符号核查",
  expand_steps: "补全省略步骤",
};

const MODE_FOCUS: Record<VerifyMode, string> = {
  comprehensive:
    "请全面执行三项核查：1) 逐行校验上下步等价性与变换合法性；2) 核查物理量纲、张量/矩阵维度及符号一致性；3) 将跳跃的中间步骤完整展开。",
  equivalence:
    "请重点针对相邻步骤之间的代数恒等变形、微积分换元、分部积分、求导链式法则、正负号与不等式方向、边界及收敛条件做严密逐行验算，指出任何跳步风险或隐含假设。",
  dimensions:
    "请重点提取公式中的所有物理量、变量、常数与算子，逐项建立量纲方程（如 $[M^a L^b T^c]$）或向量/矩阵/张量维度表，检查等号两侧及加减项量纲是否匹配，并揪出未定义符号或上下标求和指标冲突。",
  expand_steps:
    "请重点识别公式或推导中被作者省略、跳跃的中间演算步骤，逐行补全代数化简、变量替换、积分/微分展开过程，并给出可直接在学术论文中复用的完整 aligned 多行公式。",
};

function calculateVerifyCreditCost(totalTokens: number): number {
  return Math.max(
    MIN_VERIFY_CREDIT_COST,
    Math.ceil(totalTokens / TOKENS_PER_CREDIT),
  );
}

function buildVerifySystemPrompt(mode: VerifyMode): string {
  return `你是一位严谨的数学与理论物理形式化验算专家（LaTeX Step-by-Step Verifier）。
你的职责是对学术文章或草稿中的数学公式与推导过程进行逐行、高精度、零容错的审查与补全。

## 本次任务侧重点（${MODE_LABELS[mode]}）
${MODE_FOCUS[mode]}

## 输出结构规范（严格遵循 Markdown + 标准 LaTeX）
请使用中文输出，行内公式用 $...$，独立块级公式用 $$...$$，并严格按以下五个小节组织：

### 📊 验算结论速览
第一行必须给出明确评级徽章（三选一）：
- **✅ 推导严密自洽**（无逻辑漏洞，变形与量纲完全正确）
- **⚠️ 存在隐含假设或跳步**（主线正确，但需补充条件约束或中间步骤）
- **❌ 发现推导谬误或量纲冲突**（存在明确计算错误、符号反号、收敛域失效或量纲矛盾）
随后用 1~3 句话精准概括核查结果与关键发现。

### 🔍 逐步等价性与逻辑核查
使用 Markdown 表格或有序列表逐行检验推导的每一步：
- 明确标出“第 k 步 → 第 k+1 步”的变换依据（如分部积分、洛必达法则、Cauchy-Schwarz 不等式等）；
- 核查正负号、边界条件（如分母非零、$x>0$、一致收敛可交换极限/积分次序）；
- 若发现错误，明确指出具体出错步骤及修正表达式。

### 📐 量纲、维度与符号一致性
列出公式中出现的变量、常数与算子：
- 检验物理量纲或矩阵/张量/算子维度在等式两边与加减项中是否一致；
- 指出任何未定义自由变量、哑指标重复或符号歧义。

### 🧩 完整中间推导步骤展开
使用块级 \`$$ \\begin{aligned} ... \\end{aligned} $$\` 展示补充全部省略中间步骤后的完整连贯推导，并在关键步右侧用 \`\\quad \\text{(依据：...)}\` 注明理由。

### 📋 标准 LaTeX 源码（可直接复制/插入）
**必须**提供一个 \`\`\`latex ... \`\`\` 代码块，内部仅包含可直接嵌入 LaTeX/Tiptap 渲染器的纯公式代码（包含 \`\\begin{aligned} ... \\end{aligned}\`，不要包含多余的 \`$$\` 外壳或解说文字）。`;
}

function buildVerifyUserPrompt(
  latex: string,
  mode: VerifyMode,
  context?: string,
): string {
  const cleanLatex = latex.trim().slice(0, MAX_LATEX_LENGTH);
  const cleanContext = context?.trim().slice(0, MAX_CONTEXT_LENGTH);
  const parts = [
    `请以「${MODE_LABELS[mode]}」模式验算以下数学公式或推导内容：`,
    "",
    "```text",
    cleanLatex,
    "```",
  ];

  if (cleanContext) parts.push("", "## 上下文与变量补充说明", cleanContext);

  return parts.join("\n");
}

function buildDeductParams(
  userId: string,
  mode: VerifyMode,
  usage: { inputTokens?: number; outputTokens?: number; totalTokens?: number },
) {
  const inputTokens = usage.inputTokens ?? 0;
  const outputTokens = usage.outputTokens ?? 0;
  const totalTokens = usage.totalTokens ?? inputTokens + outputTokens;
  const creditCost = calculateVerifyCreditCost(totalTokens);
  const modeLabel = MODE_LABELS[mode];

  return {
    p_user_id: userId,
    p_amount: creditCost,
    p_description: `LaTeX 推导验算 · ${modeLabel}`,
    p_metadata: {
      option: "latex_verify",
      option_label: "LaTeX 推导验算",
      mode,
      mode_label: modeLabel,
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      total_tokens: totalTokens,
      credit_cost: creditCost,
    },
  };
}

async function deductVerifyCredits(
  supabase: ReturnType<typeof createSupabaseEdgeClient>,
  userId: string,
  mode: VerifyMode,
  usage: { inputTokens?: number; outputTokens?: number; totalTokens?: number },
) {
  try {
    const params = buildDeductParams(userId, mode, usage);
    const { error } = await supabase.rpc("deduct_user_credits", params);

    if (error) console.error("[LaTeX Verify] 后置扣费 RPC 错误:", error);
  } catch (error) {
    console.error("[LaTeX Verify] 后置扣费异常:", error);
  }
}

async function preflightAuthAndCredits(req: Request) {
  const apiKey = process.env.DEEPSEEK_API_KEY;

  if (!apiKey) {
    return { errorRes: new Response("缺少 DEEPSEEK_API_KEY", { status: 400 }) };
  }

  const supabase = createSupabaseEdgeClient(req);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { errorRes: new Response("请先登录", { status: 401 }) };
  }

  const { data: creditData } = await supabase
    .from("user_credits")
    .select("balance")
    .eq("user_id", user.id)
    .single<{ balance: number }>();

  const currentBalance = creditData ? creditData.balance : 0;

  if (!creditData || currentBalance < MIN_VERIFY_CREDIT_COST) {
    return {
      errorRes: Response.json(
        {
          error: "INSUFFICIENT_CREDITS",
          balance: currentBalance,
          required: MIN_VERIFY_CREDIT_COST,
        },
        { status: 402, headers: { "Content-Type": "application/json" } },
      ),
    };
  }

  return { supabase, user };
}

interface VerifyStreamParams {
  supabase: ReturnType<typeof createSupabaseEdgeClient>;
  userId: string;
  latex: string;
  mode: VerifyMode;
  context?: string;
  deepThinking: boolean;
  formulaHash: string;
  signal: AbortSignal;
}

async function persistAndChargeOnFinish(
  params: VerifyStreamParams,
  event: {
    text: string;
    reasoningText?: string;
    usage: {
      inputTokens?: number;
      outputTokens?: number;
      totalTokens?: number;
    };
  },
): Promise<void> {
  if (params.signal.aborted) return;

  const jobs: Promise<void>[] = [
    deductVerifyCredits(
      params.supabase,
      params.userId,
      params.mode,
      event.usage,
    ),
  ];

  if (event.text.trim()) {
    jobs.push(
      saveVerifiedFormulaCache(params.supabase, {
        formulaHash: params.formulaHash,
        mode: params.mode,
        latex: params.latex,
        context: params.context,
        deepThinking: params.deepThinking,
        reportText: event.text,
        reasoningText: event.reasoningText ?? "",
        userId: params.userId,
      }),
    );
  }

  await Promise.allSettled(jobs);
}

function startVerifyStream(params: VerifyStreamParams) {
  const thinkingType = params.deepThinking ? "enabled" : "disabled";

  const result = streamText({
    model: deepseek("deepseek-v4-flash"),
    providerOptions: { deepseek: { thinking: { type: thinkingType } } },
    system: buildVerifySystemPrompt(params.mode),
    messages: [
      {
        role: "user",
        content: buildVerifyUserPrompt(
          params.latex,
          params.mode,
          params.context,
        ),
      },
    ],
    temperature: 0.3,
    abortSignal: params.signal,
    onError: ({ error }) => {
      const message = error instanceof Error ? error.message : String(error);

      console.warn("[LaTeX Verify] 流式中断或上游异常:", message);
    },
    onFinish: (event) => persistAndChargeOnFinish(params, event),
  });

  return result.toUIMessageStreamResponse({ sendReasoning: true });
}

export async function GET(req: Request): Promise<Response> {
  const { searchParams } = new URL(req.url);
  const latex = (searchParams.get("latex") ?? "").trim();

  if (!latex) return Response.json({ cached: false, record: null });

  const mode = normalizeVerifyMode(searchParams.get("mode"));
  const clippedLatex = latex.slice(0, MAX_LATEX_LENGTH);
  const formulaHash = await computeFormulaVerifyHash(clippedLatex, mode);
  const supabase = createSupabaseEdgeClient(req);
  const record = await lookupVerifiedFormulaCache(supabase, formulaHash, mode);

  return Response.json({
    cached: Boolean(record),
    formulaHash,
    record,
  });
}

export async function POST(req: Request): Promise<Response> {
  const auth = await preflightAuthAndCredits(req);

  if ("errorRes" in auth && auth.errorRes) return auth.errorRes;

  let body: {
    latex?: unknown;
    mode?: unknown;
    context?: unknown;
    deepThinking?: unknown;
  };

  try {
    body = (await req.json()) as typeof body;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    return new Response(`请求体解析失败: ${message}`, { status: 400 });
  }

  const latex = typeof body.latex === "string" ? body.latex.trim() : "";

  if (!latex)
    return new Response("缺少待验算的公式或推导内容 (latex)", { status: 400 });

  const mode = normalizeVerifyMode(body.mode);
  const context = typeof body.context === "string" ? body.context : undefined;
  const deepThinking = body.deepThinking === true;
  const clippedLatex = latex.slice(0, MAX_LATEX_LENGTH);
  const formulaHash = await computeFormulaVerifyHash(clippedLatex, mode);

  return startVerifyStream({
    supabase: auth.supabase,
    userId: auth.user.id,
    latex: clippedLatex,
    mode,
    context,
    deepThinking,
    formulaHash,
    signal: req.signal,
  });
}
