import DOMPurify from "isomorphic-dompurify";
import katex from "katex";
import { marked } from "marked";

export type LatexVerifyMode =
  "comprehensive" | "dimensions" | "equivalence" | "expand_steps";

export type LatexVerifierSource =
  "editor-bubble" | "formula-bar" | "manual" | "selection";

export interface LatexVerifierTriggerDetail {
  latex: string;
  context?: string;
  mode?: LatexVerifyMode;
  source?: LatexVerifierSource;
}

export interface SelectionMathExtractionResult {
  rawText: string;
  mathAwareText: string;
  hasMathContent: boolean;
}

export const OPEN_LATEX_VERIFIER_EVENT = "open-latex-verifier";

const DELIMITER_DOUBLE_LEN = 2;
const DELIMITER_SINGLE_LEN = 1;
const FENCE_MARKER_LEN = 3;
const MAX_SUMMARY_LENGTH = 420;
const TRUNCATED_SUMMARY_LENGTH = 416;

const MATH_CHAR_REGEX = /[=≈≡⇒⇔≤≥∑∫∏√∂∇$]/;
const MATH_TEX_TOKENS = [
  String.raw`\frac`,
  String.raw`\sum`,
  String.raw`\int`,
  String.raw`\prod`,
  String.raw`\lim`,
  String.raw`\partial`,
  String.raw`\nabla`,
  String.raw`\sqrt`,
  String.raw`\begin`,
  String.raw`\implies`,
  String.raw`\iff`,
  String.raw`\approx`,
  String.raw`\equiv`,
  String.raw`\le`,
  String.raw`\ge`,
  String.raw`\cdot`,
  String.raw`\times`,
  String.raw`\alpha`,
  String.raw`\beta`,
  String.raw`\gamma`,
  String.raw`\delta`,
  String.raw`\theta`,
  String.raw`\lambda`,
  String.raw`\sigma`,
  String.raw`\omega`,
  String.raw`\hbar`,
  String.raw`\vec`,
  String.raw`\hat`,
  String.raw`\mathbb`,
  String.raw`\mathcal`,
  String.raw`\mathrm`,
  String.raw`\text`,
];

function hasMathSignal(text: string): boolean {
  return (
    MATH_CHAR_REGEX.test(text) ||
    MATH_TEX_TOKENS.some((token) => text.includes(token))
  );
}

export function dispatchOpenLatexVerifier(
  detail: LatexVerifierTriggerDetail,
): void {
  if (typeof globalThis === "undefined") return;

  globalThis.dispatchEvent(
    new CustomEvent<LatexVerifierTriggerDetail>(OPEN_LATEX_VERIFIER_EVENT, {
      detail,
    }),
  );
}

function stripOuterDollarSigns(tex: string): string {
  let trimmed = tex.trim();

  while (trimmed.startsWith("$")) {
    trimmed = trimmed.slice(1);
  }

  while (trimmed.endsWith("$")) {
    trimmed = trimmed.slice(0, -1);
  }

  return trimmed.trim();
}

function getMathLatexFromNode(el: Element): string {
  const attrSource =
    el instanceof HTMLElement ? el.dataset.latexSource : undefined;

  if (attrSource) return stripOuterDollarSigns(attrSource);

  const annotation = el.querySelector(
    'annotation[encoding="application/x-tex"]',
  );

  if (annotation?.textContent)
    return stripOuterDollarSigns(annotation.textContent);

  const prev = el.previousElementSibling;

  if (
    prev?.classList.contains("Tiptap-mathematics-editor") &&
    prev.textContent
  ) {
    return stripOuterDollarSigns(prev.textContent);
  }

  return "";
}

function isDisplayMathElement(el: Element): boolean {
  return (
    el.classList.contains("Tiptap-mathematics-render--block") ||
    el.classList.contains("katex-display") ||
    el.querySelector(".katex-display") !== null
  );
}

function convertMathSelectorToTex(
  root: DocumentFragment,
  selector: string,
): boolean {
  let found = false;

  for (const el of root.querySelectorAll(selector)) {
    const tex = getMathLatexFromNode(el);

    if (!tex) continue;

    found = true;
    const wrapped = isDisplayMathElement(el) ? `\n$$${tex}$$\n` : ` $${tex}$ `;
    el.replaceWith(document.createTextNode(wrapped));
  }

  return found;
}

function replaceMathElementsWithTex(root: DocumentFragment): boolean {
  const foundTiptap = convertMathSelectorToTex(
    root,
    ".Tiptap-mathematics-render",
  );
  const foundKatex = convertMathSelectorToTex(root, ".katex");

  return foundTiptap || foundKatex;
}

function extractSingleAncestorFormula(range: Range): string | null {
  const ancestorEl =
    range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
      ? (range.commonAncestorContainer as Element)
      : range.commonAncestorContainer.parentElement;

  const mathEl = ancestorEl?.closest(".Tiptap-mathematics-render, .katex");

  if (!mathEl) return null;

  const tex = getMathLatexFromNode(mathEl);

  if (!tex) return null;

  return isDisplayMathElement(mathEl) ? `$$${tex}$$` : `$${tex}$`;
}

function stripHiddenMathNodes(fragment: DocumentFragment): void {
  for (const el of fragment.querySelectorAll(
    ".katex-mathml, .Tiptap-mathematics-editor, .math-desmos-portal-container, .math-expand-portal-container, annotation",
  ))
    el.remove();
}

function cleanPlainFragmentText(fragment: DocumentFragment): string {
  stripHiddenMathNodes(fragment);

  return (fragment.textContent || "")
    .replaceAll(/[\u{1D400}-\u{1D7FF}]/gu, "")
    .replaceAll(/[\r\n\t]+/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim();
}

function cleanupMathFragment(fragment: DocumentFragment): string {
  stripHiddenMathNodes(fragment);

  for (const block of fragment.querySelectorAll("p, div, li, tr, br")) {
    block.after(document.createTextNode("\n"));
  }

  return (fragment.textContent || "")
    .replaceAll(/\n{3,}/g, "\n\n")
    .replaceAll(/[ \t]+/g, " ")
    .trim();
}

export function extractMathAwareSelectionText(
  range: Range,
): SelectionMathExtractionResult {
  const rawText = cleanPlainFragmentText(range.cloneContents());
  const singleFormula = extractSingleAncestorFormula(range);

  if (singleFormula) {
    return {
      rawText: rawText || singleFormula,
      mathAwareText: singleFormula,
      hasMathContent: true,
    };
  }

  const mathFragment = range.cloneContents();
  const foundMathNode = replaceMathElementsWithTex(mathFragment);
  const mathAwareText = cleanupMathFragment(mathFragment) || rawText;
  const hasMathContent = foundMathNode || hasMathSignal(mathAwareText);

  return { rawText, mathAwareText, hasMathContent };
}

function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderSingleKatex(tex: string, displayMode: boolean): string {
  try {
    const html = katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      output: "html",
      strict: "ignore",
    });

    return displayMode
      ? `<span class="block my-3 overflow-x-auto py-1 text-center">${html}</span>`
      : `<span class="inline-katex align-baseline">${html}</span>`;
  } catch {
    const safe = escapeHtml(tex);

    return displayMode ? `<pre>${safe}</pre>` : `<code>${safe}</code>`;
  }
}

interface TokenizedMarkdown {
  tokenized: string;
  mathTokens: { tex: string; displayMode: boolean }[];
}

function tokenizeCodeAndMath(markdown: string): TokenizedMarkdown {
  const codeBlocks: string[] = [];
  const mathTokens: { tex: string; displayMode: boolean }[] = [];

  let text = markdown.replaceAll(/```[\s\S]*?```/g, (match) => {
    const idx = codeBlocks.length;
    codeBlocks.push(match);

    return `XVERIFIERCODE${idx}END`;
  });

  text = text.replaceAll(
    /\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\$[^$\n]+\$|\\\([\s\S]+?\\\)/g,
    (match) => {
      const isBlock =
        match.startsWith("$$") || match.startsWith(String.raw`\[`);
      const startLen =
        isBlock || match.startsWith(String.raw`\(`)
          ? DELIMITER_DOUBLE_LEN
          : DELIMITER_SINGLE_LEN;
      const endLen =
        isBlock || match.endsWith(String.raw`\)`)
          ? DELIMITER_DOUBLE_LEN
          : DELIMITER_SINGLE_LEN;
      const tex = match.slice(startLen, -endLen);
      const idx = mathTokens.length;
      mathTokens.push({ tex, displayMode: isBlock });

      return `XVERIFIERMATH${idx}END`;
    },
  );

  for (const [i, block] of codeBlocks.entries()) {
    text = text.replace(`XVERIFIERCODE${i}END`, () => block);
  }

  return { tokenized: text, mathTokens };
}

export function renderMarkdownWithKatex(markdown: string): string {
  if (!markdown) return "";

  const { tokenized, mathTokens } = tokenizeCodeAndMath(markdown);
  let html = marked.parse(tokenized, {
    gfm: true,
    breaks: false,
  }) as string;

  for (const [idx, item] of mathTokens.entries()) {
    const rendered = renderSingleKatex(item.tex, item.displayMode);
    html = html.replace(`XVERIFIERMATH${idx}END`, () => rendered);
  }

  return DOMPurify.sanitize(html, {
    ADD_TAGS: ["svg", "path", "line", "rect", "polygon", "g"],
    ADD_ATTR: [
      "style",
      "viewBox",
      "width",
      "height",
      "d",
      "preserveAspectRatio",
      "fill",
      "stroke",
      "x1",
      "x2",
      "y1",
      "y2",
      "aria-hidden",
    ],
  });
}

export function extractLatexCodeBlocks(markdown: string): string[] {
  if (!markdown) return [];

  const blocks: string[] = [];
  let cursor = 0;

  while (cursor < markdown.length) {
    const start = markdown.indexOf("```", cursor);

    if (start === -1) break;

    const lineEnd = markdown.indexOf("\n", start + FENCE_MARKER_LEN);

    if (lineEnd === -1) break;

    const close = markdown.indexOf("```", lineEnd + 1);

    if (close === -1) break;

    const lang = markdown
      .slice(start + FENCE_MARKER_LEN, lineEnd)
      .trim()
      .toLowerCase();

    if (lang === "latex" || lang === "tex") {
      const body = markdown.slice(lineEnd + 1, close).trim();

      if (body) blocks.push(body);
    }

    cursor = close + FENCE_MARKER_LEN;
  }

  return blocks;
}

export function extractLatestLatexBlock(markdown: string): string {
  const blocks = extractLatexCodeBlocks(markdown);
  let latestBlock = "";

  for (const block of blocks) {
    latestBlock = block;
  }

  return latestBlock;
}

export function buildAnnotationSummary(reportText: string): string {
  const cleaned = reportText
    .replaceAll(/```[\s\S]*?```/g, "")
    .replaceAll(/^###\s+/gm, "")
    .trim();

  if (cleaned.length <= MAX_SUMMARY_LENGTH) return cleaned;

  return `${cleaned.slice(0, TRUNCATED_SUMMARY_LENGTH)}...`;
}
