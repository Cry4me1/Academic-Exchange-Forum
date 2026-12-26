import { createDeepSeek } from "@ai-sdk/deepseek";
import { generateText } from "ai";
import { ARCHETYPE_CATALOG, type ArchetypeMeta } from "./archetypes";
import type { AnnualReportDataPayload, AnnualReportTier } from "./types";

const deepseek = createDeepSeek({
  apiKey: process.env.DEEPSEEK_API_KEY,
});

const TIER_LABEL_MAP: Record<AnnualReportTier, string> = {
  creator: "创作者",
  contributor: "交流者",
  explorer: "探索者",
};

const AI_TIMEOUT_MS = 6000;
const MIN_EPITAPH_LEN = 35;
const MAX_EPITAPH_LEN = 160;

interface EpitaphResult {
  text: string;
  source: "ai" | "template";
}

function buildPrompt(
  tier: AnnualReportTier,
  archetype: ArchetypeMeta,
  payload: AnnualReportDataPayload
): string {
  const topTags = payload.domains
    .slice(0, 3)
    .map((d) => d.label)
    .join("、");
  const highlightTitle =
    payload.top_post?.title ?? payload.favorite_post?.title ?? "";

  return [
    `你是 Scholarly 学术社区的年度特刊主笔，请为一位学者撰写一段 2026 创世元年专属年度判词。`,
    `要求：`,
    `1. 字数严格控制在 65–95 个汉字之间，输出纯中文段落，不要标题、引号、序号或表情符号。`,
    `2. 语气温润、克制、富有学术诗意与真诚敬意，拒绝夸张网红词汇和空洞鸡汤。`,
    `3. 自然呼应至少两项真实数据（例如活跃天数、作息倾向、公式数量、领域标签或代表作意象），但不要像报流水账一样罗列所有数字。`,
    `4. 结尾以一句轻盈的 2027 年祝福收束。`,
    ``,
    `学者档案（已脱敏）：`,
    `- 参与档位：${TIER_LABEL_MAP[tier]}`,
    `- 年度原型称号：${archetype.name}（${archetype.tagline}）`,
    `- 2026 活跃天数：${payload.activity.active_days} 天，最长连胜：${payload.activity.longest_streak} 天`,
    `- 最常驻留时段：${payload.activity.peak_period_label}`,
    `- 有效发帖：${payload.posts_stats.post_count} 篇，字数约 ${payload.posts_stats.total_words}，公式数：${payload.posts_stats.formula_count}`,
    `- 累计获赞：${payload.social.total_likes_received}，写下评论：${payload.social.comments_written}，采纳回答：${payload.social.accepted_answers}`,
    `- 关注领域：${topTags || "综合学术"}`,
    highlightTitle ? `- 印象最深的文章：《${highlightTitle.slice(0, 36)}》` : ``,
  ]
    .filter(Boolean)
    .join("\n");
}

function sanitizeEpitaph(raw: string): string {
  return raw
    .replaceAll('"', "")
    .replaceAll("'", "")
    .replaceAll("“", "")
    .replaceAll("”", "")
    .replaceAll("「", "")
    .replaceAll("」", "")
    .replaceAll("\r", " ")
    .replaceAll("\n", " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function generateAnnualEpitaph(
  tier: AnnualReportTier,
  archetype: ArchetypeMeta,
  payload: AnnualReportDataPayload
): Promise<EpitaphResult> {
  if (!process.env.DEEPSEEK_API_KEY) {
    return { text: archetype.fallbackEpitaph, source: "template" };
  }

  try {
    const { text } = await generateText({
      model: deepseek("deepseek-chat"),
      prompt: buildPrompt(tier, archetype, payload),
      temperature: 0.78,
      abortSignal: AbortSignal.timeout(AI_TIMEOUT_MS),
    });

    const cleaned = sanitizeEpitaph(text);
    if (cleaned.length >= MIN_EPITAPH_LEN && cleaned.length <= MAX_EPITAPH_LEN) {
      return { text: cleaned, source: "ai" };
    }
    return { text: archetype.fallbackEpitaph, source: "template" };
  } catch (err) {
    console.warn("[AnnualReport2026] AI epitaph fallback:", err);
    return {
      text: ARCHETYPE_CATALOG[archetype.key].fallbackEpitaph,
      source: "template",
    };
  }
}
