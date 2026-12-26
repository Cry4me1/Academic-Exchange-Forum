import crypto from "crypto";
import { toShortChineseDomain } from "@/components/profile/analytics/analytics-utils";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  ARCHETYPE_CATALOG,
  determineTier,
  matchArchetype,
} from "./archetypes";
import {
  computePostContentMetrics,
  extractSafeAcademicSnippet,
} from "./content-metrics";
import { generateAnnualEpitaph } from "./epitaph-generator";
import type {
  AnnualActivityStats,
  AnnualArchetypeKey,
  AnnualDomainItem,
  AnnualHeatmapEntry,
  AnnualPlatformStats,
  AnnualPostHighlight,
  AnnualPostsStats,
  AnnualReportDataPayload,
  AnnualReportRecord,
  AnnualReportTier,
  AnnualSocialStats,
} from "./types";

const REPORT_YEAR = 2026;
const MS_PER_DAY = 86_400_000;
const SNIPPET_LEN = 130;
const LAUNCH_DATE_MS = new Date("2026-01-02T00:00:00+08:00").getTime();

interface RawRpcResponse {
  snapshot_at: string;
  profile: {
    id: string;
    username: string;
    avatar_url: string | null;
    created_at: string;
    scholar_rank: number;
    vip_level: number;
    vip_title: string;
    scholar_exp: number;
    is_verified: boolean;
    is_developer: boolean;
    developer_title: string | null;
    special_title: string | null;
  };
  activity: {
    active_days: number;
    heatmap: AnnualHeatmapEntry[];
    peak_day: { date: string; count: number } | null;
    hourly: number[];
  };
  posts_stats: {
    post_count: number;
    total_views: number;
    total_likes: number;
    total_comments: number;
    total_bookmarks: number;
    total_theorems: number;
    avg_pqs: number;
  };
  post_percentile: number;
  exp_percentile: number;
  top_post: Omit<AnnualPostHighlight, "snippet"> | null;
  favorite_post: Omit<AnnualPostHighlight, "snippet"> | null;
  domains: Array<{
    tag: string;
    posts_count: number;
    comments_count: number;
    likes_count: number;
    score: number;
  }>;
  social: Omit<AnnualSocialStats, "total_likes_received">;
  platform_stats: Omit<AnnualPlatformStats, "days_since_launch">;
}

interface AnnualReportDbRow {
  id: string;
  year: number;
  tier: AnnualReportTier;
  archetype_key: string;
  archetype_name: string;
  ai_epitaph: string | null;
  ai_epitaph_source: "ai" | "template" | null;
  report_data: AnnualReportDataPayload;
  platform_stats: AnnualPlatformStats;
  share_token: string | null;
  is_public: boolean;
  hide_soulmates_in_share: boolean;
  first_opened_at: string;
  view_count: number;
}

interface ShareSettingsRow {
  id: string;
  share_token: string | null;
  is_public: boolean;
  hide_soulmates_in_share: boolean;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function formatShortDate(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) {
    return dateStr;
  }
  return `${Number(parts[1])}月${Number(parts[2])}日`;
}

function computeStreakStats(heatmap: AnnualHeatmapEntry[]): {
  longest: number;
  range: string | null;
} {
  const dates = heatmap
    .filter((entry) => entry.count > 0)
    .map((entry) => entry.date)
    .sort((a, b) => a.localeCompare(b));

  if (dates.length === 0) {
    return { longest: 0, range: null };
  }

  let bestLen = 0;
  let bestStart = "";
  let bestEnd = "";
  let curLen = 0;
  let curStart = "";
  let prevMs = -Infinity;

  for (const d of dates) {
    const ms = new Date(`${d}T00:00:00Z`).getTime();
    const isNextDay = prevMs !== -Infinity && Math.round((ms - prevMs) / MS_PER_DAY) === 1;
    curLen = isNextDay ? curLen + 1 : 1;
    if (!isNextDay) {
      curStart = d;
    }
    if (curLen > bestLen) {
      bestLen = curLen;
      bestStart = curStart;
      bestEnd = d;
    }
    prevMs = ms;
  }

  const range =
    bestLen <= 1
      ? formatShortDate(bestStart)
      : `${formatShortDate(bestStart)} - ${formatShortDate(bestEnd)}`;
  return { longest: bestLen, range };
}

function computeHourlyInsights(rawHourly: number[]) {
  const hourly = Array.from({ length: 24 }, (_, i) => Number(rawHourly[i] ?? 0));
  const totalEvents = hourly.reduce((sum, n) => sum + n, 0);
  if (totalEvents === 0) {
    return {
      hourly,
      totalEvents: 0,
      peakHour: null as number | null,
      peakPeriodLabel: "静候启程",
      nightShare: 0,
      dawnShare: 0,
    };
  }

  let peakHour = 0;
  for (let h = 1; h < hourly.length; h += 1) {
    if (hourly[h] > hourly[peakHour]) {
      peakHour = h;
    }
  }

  const nightSum = hourly[23] + hourly[0] + hourly[1] + hourly[2] + hourly[3] + hourly[4];
  const dawnSum = hourly[5] + hourly[6] + hourly[7] + hourly[8] + hourly[9];
  const buckets = [
    { label: "深夜星河 (23:00–04:59)", val: nightSum },
    { label: "破晓晨光 (05:00–09:59)", val: dawnSum },
    { label: "上午专注 (10:00–12:59)", val: hourly[10] + hourly[11] + hourly[12] },
    {
      label: "午后求索 (13:00–17:59)",
      val: hourly[13] + hourly[14] + hourly[15] + hourly[16] + hourly[17],
    },
    {
      label: "晚间思辨 (18:00–22:59)",
      val: hourly[18] + hourly[19] + hourly[20] + hourly[21] + hourly[22],
    },
  ].sort((a, b) => b.val - a.val);

  return {
    hourly,
    totalEvents,
    peakHour,
    peakPeriodLabel: buckets[0].label,
    nightShare: Math.round((nightSum / totalEvents) * 100),
    dawnShare: Math.round((dawnSum / totalEvents) * 100),
  };
}

async function loadFallbackSnippet(postId: string): Promise<string> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("posts")
    .select("content")
    .eq("id", postId)
    .maybeSingle();
  const row = data as { content?: unknown } | null;
  return row ? extractSafeAcademicSnippet(row.content, SNIPPET_LEN) : "";
}

async function computePostsAstMetrics(
  userId: string,
  topPostId: string | null,
  favoritePostId: string | null
) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("posts")
    .select("id, content")
    .eq("author_id", userId)
    .eq("is_published", true)
    .eq("is_hidden", false)
    .eq("review_status", "approved")
    .gte("created_at", "2026-01-01T00:00:00+08:00");

  const userPosts = (data ?? []) as Array<{ id: string; content: unknown }>;
  let totalWords = 0;
  let formulaCount = 0;
  let topSnippet = "";
  let favoriteSnippet = "";

  for (const post of userPosts) {
    const metrics = computePostContentMetrics(post.content);
    totalWords += metrics.words;
    formulaCount += metrics.formulas;
    if (topPostId === post.id) {
      topSnippet = extractSafeAcademicSnippet(post.content, SNIPPET_LEN);
    }
    if (favoritePostId === post.id) {
      favoriteSnippet = extractSafeAcademicSnippet(post.content, SNIPPET_LEN);
    }
  }

  if (favoritePostId && !favoriteSnippet) {
    favoriteSnippet = await loadFallbackSnippet(favoritePostId);
  }

  return {
    totalWords,
    formulaCount,
    topSnippet: topSnippet || "以理性之笔，在创世元年刻下独到思辨与求证足迹。",
    favoriteSnippet:
      favoriteSnippet || "在众多思想之中，这篇论述曾为你带来难忘的启发。",
  };
}

function assemblePayload(
  raw: RawRpcResponse,
  ast: Awaited<ReturnType<typeof computePostsAstMetrics>>
): AnnualReportDataPayload {
  const streak = computeStreakStats(raw.activity.heatmap);
  const hourlyStats = computeHourlyInsights(raw.activity.hourly);
  const activity: AnnualActivityStats = {
    active_days: raw.activity.active_days,
    heatmap: raw.activity.heatmap,
    peak_day: raw.activity.peak_day,
    hourly: hourlyStats.hourly,
    longest_streak: streak.longest,
    longest_streak_range: streak.range,
    peak_hour: hourlyStats.peakHour,
    peak_period_label: hourlyStats.peakPeriodLabel,
    night_share_percent: hourlyStats.nightShare,
    dawn_share_percent: hourlyStats.dawnShare,
    total_events: hourlyStats.totalEvents,
  };
  const postsStats: AnnualPostsStats = {
    ...raw.posts_stats,
    total_words: ast.totalWords,
    formula_count: ast.formulaCount,
    essay_equivalents: Number(Math.max(0, ast.totalWords / 1500).toFixed(1)),
  };
  const domains: AnnualDomainItem[] = raw.domains.map((d) => ({
    ...d,
    label: toShortChineseDomain(d.tag),
  }));
  const social: AnnualSocialStats = {
    ...raw.social,
    total_likes_received:
      raw.social.post_likes_received + raw.social.comment_likes_received,
  };

  return {
    snapshot_at: raw.snapshot_at,
    profile: {
      username: raw.profile.username,
      avatar_url: raw.profile.avatar_url,
      created_at: raw.profile.created_at,
      scholar_rank: raw.profile.scholar_rank,
      vip_level: raw.profile.vip_level,
      vip_title: raw.profile.vip_title,
      scholar_exp: raw.profile.scholar_exp,
      is_verified: raw.profile.is_verified,
      is_developer: raw.profile.is_developer,
      developer_title: raw.profile.developer_title,
      special_title: raw.profile.special_title,
    },
    activity,
    posts_stats: postsStats,
    post_percentile: raw.post_percentile,
    exp_percentile: raw.exp_percentile,
    top_post: raw.top_post ? { ...raw.top_post, snippet: ast.topSnippet } : null,
    favorite_post: raw.favorite_post
      ? { ...raw.favorite_post, snippet: ast.favoriteSnippet }
      : null,
    domains,
    social,
  };
}

function mapRowToRecord(row: AnnualReportDbRow): AnnualReportRecord {
  const key = asString(row.archetype_key, "genesis_witness") as AnnualArchetypeKey;
  const fallbackMeta = ARCHETYPE_CATALOG[key];
  return {
    id: asString(row.id),
    year: Number(row.year || REPORT_YEAR),
    tier: row.tier,
    archetype_key: fallbackMeta.key,
    archetype_name: asString(row.archetype_name, fallbackMeta.name),
    ai_epitaph: asString(row.ai_epitaph, fallbackMeta.fallbackEpitaph),
    ai_epitaph_source: row.ai_epitaph_source ?? "template",
    report_data: row.report_data,
    platform_stats: row.platform_stats,
    share_token: row.share_token ? asString(row.share_token) : null,
    is_public: Boolean(row.is_public),
    hide_soulmates_in_share: Boolean(row.hide_soulmates_in_share),
    first_opened_at: asString(row.first_opened_at, new Date().toISOString()),
    is_owner_view: true,
  };
}

async function fetchReportRow(userId: string): Promise<AnnualReportDbRow | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("annual_reports")
    .select("*")
    .eq("user_id", userId)
    .eq("year", REPORT_YEAR)
    .maybeSingle();
  return data ? (data as unknown as AnnualReportDbRow) : null;
}

export async function getOrCreateAnnualReport2026(
  userId: string
): Promise<AnnualReportRecord> {
  const admin = createAdminClient();
  const existing = await fetchReportRow(userId);
  if (existing) {
    void admin
      .from("annual_reports")
      .update({
        last_viewed_at: new Date().toISOString(),
        view_count: Number(existing.view_count || 1) + 1,
      })
      .eq("id", existing.id);
    return mapRowToRecord(existing);
  }

  const rpcRes = (await admin.rpc("compute_annual_report_2026_raw", {
    p_user_id: userId,
  })) as { data: RawRpcResponse | null; error: { message: string } | null };
  if (rpcRes.error || !rpcRes.data) {
    throw new Error(rpcRes.error?.message ?? "Failed to compute annual report data");
  }

  const ast = await computePostsAstMetrics(
    userId,
    rpcRes.data.top_post?.id ?? null,
    rpcRes.data.favorite_post?.id ?? null
  );
  const payload = assemblePayload(rpcRes.data, ast);
  const tier = determineTier(payload.posts_stats, payload.social);
  const archetype = matchArchetype({
    tier,
    activity: payload.activity,
    posts: payload.posts_stats,
    social: payload.social,
    domains: payload.domains,
    postPercentile: payload.post_percentile,
  });
  const epitaphRes = await generateAnnualEpitaph(tier, archetype, payload);
  const daysSinceLaunch = Math.max(
    1,
    Math.floor((new Date(rpcRes.data.snapshot_at).getTime() - LAUNCH_DATE_MS) / MS_PER_DAY)
  );

  await admin.from("annual_reports").upsert(
    {
      user_id: userId,
      year: REPORT_YEAR,
      tier,
      archetype_key: archetype.key,
      archetype_name: archetype.name,
      ai_epitaph: epitaphRes.text,
      ai_epitaph_source: epitaphRes.source,
      report_data: payload,
      platform_stats: { ...rpcRes.data.platform_stats, days_since_launch: daysSinceLaunch },
    },
    { onConflict: "user_id,year", ignoreDuplicates: true }
  );

  const saved = await fetchReportRow(userId);
  if (!saved) {
    throw new Error("Failed to load saved annual report");
  }
  return mapRowToRecord(saved);
}

export async function updateAnnualReportShareSettings(
  userId: string,
  updates: {
    isPublic?: boolean;
    hideSoulmates?: boolean;
    regenerateToken?: boolean;
  }
) {
  const admin = createAdminClient();
  const { data, error: fetchErr } = await admin
    .from("annual_reports")
    .select("id, share_token, is_public, hide_soulmates_in_share")
    .eq("user_id", userId)
    .eq("year", REPORT_YEAR)
    .single();

  const existing = data as unknown as ShareSettingsRow | null;
  if (fetchErr || !existing) {
    throw new Error("未找到您的 2026 年度报告记录");
  }

  const nextPublic = updates.isPublic ?? Boolean(existing.is_public);
  const nextHideSoulmates =
    updates.hideSoulmates ?? Boolean(existing.hide_soulmates_in_share);
  const needsNewToken =
    (nextPublic && !existing.share_token) || Boolean(updates.regenerateToken);
  const nextToken = needsNewToken
    ? crypto.randomBytes(12).toString("base64url")
    : existing.share_token;

  const { data: updData, error: updErr } = await admin
    .from("annual_reports")
    .update({
      share_token: nextToken,
      is_public: nextPublic,
      hide_soulmates_in_share: nextHideSoulmates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", existing.id)
    .select("share_token, is_public, hide_soulmates_in_share")
    .single();

  const updated = updData as unknown as Omit<ShareSettingsRow, "id"> | null;
  if (updErr || !updated) {
    throw new Error(updErr?.message ?? "更新分享设置失败");
  }

  return {
    is_public: Boolean(updated.is_public),
    share_token: updated.share_token ? asString(updated.share_token) : null,
    hide_soulmates_in_share: Boolean(updated.hide_soulmates_in_share),
  };
}

export async function getPublicAnnualReportByToken(
  token: string
): Promise<AnnualReportRecord | null> {
  const trimmed = token.trim();
  if (trimmed.length < 8) {
    return null;
  }
  const admin = createAdminClient();
  const rpcRes = (await admin.rpc("get_public_annual_report", {
    p_token: trimmed,
  })) as { data: unknown; error: { message: string } | null };

  if (rpcRes.error || !rpcRes.data || typeof rpcRes.data !== "object") {
    return null;
  }
  const row = rpcRes.data as Record<string, unknown>;
  const key = asString(row.archetype_key, "genesis_witness") as AnnualArchetypeKey;
  const fallbackMeta = ARCHETYPE_CATALOG[key];
  const rawPayload = row.report_data as AnnualReportDataPayload;
  const publicProfile = row.profile as AnnualReportDataPayload["profile"];

  return {
    year: Number(row.year ?? REPORT_YEAR),
    tier: asString(row.tier, "explorer") as AnnualReportTier,
    archetype_key: fallbackMeta.key,
    archetype_name: asString(row.archetype_name, fallbackMeta.name),
    ai_epitaph: asString(row.ai_epitaph, fallbackMeta.fallbackEpitaph),
    report_data: {
      ...rawPayload,
      profile: {
        ...rawPayload.profile,
        ...publicProfile,
      },
    },
    platform_stats: row.platform_stats as AnnualPlatformStats,
    share_token: trimmed,
    is_public: true,
    hide_soulmates_in_share: Boolean(row.hide_soulmates),
    first_opened_at: asString(row.first_opened_at, new Date().toISOString()),
    is_owner_view: false,
  };
}
