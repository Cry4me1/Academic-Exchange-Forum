import { cleanSummaryText } from "@/lib/extract-text";

interface TipTapNode {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  content?: TipTapNode[];
}

export interface ContentMetrics {
  words: number;
  formulas: number;
}

const INLINE_MATH_RE = /(?<!\$)\$(?!\$)[^\n$]+?\$/g;
const BLOCK_MATH_RE = /\$\$[\s\S]+?\$\$/g;
const CJK_RE = /[\u4e00-\u9fff\u3400-\u4dbf]/g;
const LATIN_WORD_RE = /[A-Za-z0-9]+(?:[-'][A-Za-z0-9]+)*/g;
const MAX_CLOSING_LOOKAHEAD = 40;
const MIN_TRUNCATE_DOLLAR = 20;

function countTextWords(raw: string): number {
  const withoutMath = raw
    .replace(BLOCK_MATH_RE, " ")
    .replace(INLINE_MATH_RE, " ");
  const cjkCount = (withoutMath.match(CJK_RE) ?? []).length;
  const latinCount = (withoutMath.replace(CJK_RE, " ").match(LATIN_WORD_RE) ?? []).length;
  return cjkCount + latinCount;
}

function countTextFormulas(raw: string): number {
  const blockMatches = raw.match(BLOCK_MATH_RE) ?? [];
  const stripped = raw.replace(BLOCK_MATH_RE, " ");
  const inlineMatches = stripped.match(INLINE_MATH_RE) ?? [];
  return blockMatches.length + inlineMatches.length;
}

function accumulateString(raw: string, metrics: ContentMetrics): void {
  metrics.words += countTextWords(raw);
  metrics.formulas += countTextFormulas(raw);
}

function walkNode(node: unknown, metrics: ContentMetrics): void {
  if (!node) {
    return;
  }
  if (typeof node === "string") {
    accumulateString(node, metrics);
    return;
  }
  if (Array.isArray(node)) {
    node.forEach((child) => walkNode(child, metrics));
    return;
  }
  if (typeof node !== "object") {
    return;
  }

  const typed = node as TipTapNode;
  if (typed.type === "mathematics" || typed.type === "math") {
    metrics.formulas += 1;
    return;
  }
  if (typeof typed.text === "string") {
    accumulateString(typed.text, metrics);
  }
  if (Array.isArray(typed.content)) {
    typed.content.forEach((child) => walkNode(child, metrics));
  }
}

export function computePostContentMetrics(content: unknown): ContentMetrics {
  const metrics: ContentMetrics = { words: 0, formulas: 0 };
  if (typeof content === "string") {
    const trimmed = content.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        walkNode(JSON.parse(trimmed), metrics);
        return metrics;
      } catch {
        // Fallback to plain string counting
      }
    }
  }
  walkNode(content, metrics);
  return metrics;
}

export function extractSafeAcademicSnippet(
  content: unknown,
  maxLength = 130
): string {
  const raw = cleanSummaryText(content, { preserveMath: true });
  if (!raw) {
    return "以理性之笔，在创世元年刻下独到思辨与求证足迹。";
  }

  const singleLine = raw.replace(/\r?\n+/g, " ").trim();
  if (singleLine.length <= maxLength) {
    return singleLine;
  }

  let cut = singleLine.slice(0, maxLength);
  const dollarCount = (cut.match(/\$/g) ?? []).length;
  if (dollarCount % 2 !== 0) {
    const nextDollar = singleLine.indexOf("$", maxLength);
    if (nextDollar !== -1 && nextDollar - maxLength < MAX_CLOSING_LOOKAHEAD) {
      cut = singleLine.slice(0, nextDollar + 1);
    } else {
      const lastDollar = cut.lastIndexOf("$");
      if (lastDollar > MIN_TRUNCATE_DOLLAR) {
        cut = cut.slice(0, lastDollar);
      }
    }
  }
  return `${cut.trim()} …`;
}
