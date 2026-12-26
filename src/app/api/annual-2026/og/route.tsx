import { ImageResponse } from "@vercel/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

interface PublicOgReport {
  archetype_name?: string;
  ai_epitaph?: string;
  profile?: {
    username?: string;
  };
  report_data?: {
    activity?: { active_days?: number };
    posts_stats?: { post_count?: number; formula_count?: number };
    social?: { total_likes_received?: number };
  };
}

async function fetchPublicReportEdge(
  token: string,
): Promise<PublicOgReport | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !anonKey || token.trim().length < 8) return null;

  try {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/rpc/get_public_annual_report`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
        },
        body: JSON.stringify({ p_token: token.trim() }),
        cache: "no-store",
      },
    );

    if (!res.ok) return null;

    const data = (await res.json()) as PublicOgReport | null;

    return data && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get("token") ?? "";
    const report = token ? await fetchPublicReportEdge(token) : null;

    const username = report?.profile?.username ?? "Scholarly 学者";
    const archetypeName = report?.archetype_name ?? "元年见证者";
    const activeDays = report?.report_data?.activity?.active_days ?? 0;
    const postCount = report?.report_data?.posts_stats?.post_count ?? 0;
    const formulaCount = report?.report_data?.posts_stats?.formula_count ?? 0;
    const likesReceived =
      report?.report_data?.social?.total_likes_received ?? 0;
    const epitaph = (
      report?.ai_epitaph ??
      "公元 2026 是 Scholarly 启航的创世元年，与你共赴理性与思辨的星海。"
    ).slice(0, 74);

    return new ImageResponse(
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background:
            "radial-gradient(circle at 82% 18%, rgba(56,189,248,0.28) 0%, transparent 45%), radial-gradient(circle at 18% 85%, rgba(245,158,11,0.22) 0%, transparent 42%), linear-gradient(135deg, #070d1f 0%, #0f172a 55%, #161229 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "12px",
                height: "12px",
                borderRadius: "9999px",
                background: "#38bdf8",
              }}
            />
            <span
              style={{
                fontSize: "24px",
                fontWeight: 600,
                letterSpacing: "0.08em",
                color: "#e2e8f0",
              }}
            >
              SCHOLARLY · 2026 创世元年年度报告
            </span>
          </div>
          <span
            style={{
              fontSize: "20px",
              padding: "8px 20px",
              borderRadius: "9999px",
              background: "rgba(255,255,255,0.1)",
              color: "#fde68a",
            }}
          >
            {archetypeName}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              display: "flex",
              fontSize: "58px",
              fontWeight: 700,
              lineHeight: 1.15,
            }}
          >
            {`${username} 的 2026 学术星轨`}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "24px",
              lineHeight: 1.55,
              color: "#cbd5e1",
              maxWidth: "960px",
            }}
          >
            {`“${epitaph}…”`}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "22px 28px",
            borderRadius: "24px",
            background: "rgba(255,255,255,0.06)",
          }}
        >
          <div style={{ display: "flex", gap: "52px" }}>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "4px" }}
            >
              <span
                style={{ fontSize: "34px", fontWeight: 700, color: "#7dd3fc" }}
              >
                {activeDays}
              </span>
              <span style={{ fontSize: "16px", color: "#94a3b8" }}>
                活跃天数
              </span>
            </div>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "4px" }}
            >
              <span
                style={{ fontSize: "34px", fontWeight: 700, color: "#fcd34d" }}
              >
                {postCount}
              </span>
              <span style={{ fontSize: "16px", color: "#94a3b8" }}>
                有效发帖
              </span>
            </div>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "4px" }}
            >
              <span
                style={{ fontSize: "34px", fontWeight: 700, color: "#5eead4" }}
              >
                {formulaCount}
              </span>
              <span style={{ fontSize: "16px", color: "#94a3b8" }}>
                LaTeX 公式
              </span>
            </div>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "4px" }}
            >
              <span
                style={{ fontSize: "34px", fontWeight: 700, color: "#f9a8d4" }}
              >
                {likesReceived}
              </span>
              <span style={{ fontSize: "16px", color: "#94a3b8" }}>
                累计获赞
              </span>
            </div>
          </div>
          <span style={{ fontSize: "18px", color: "#94a3b8" }}>
            scholarly.wiki
          </span>
        </div>
      </div>,
      { width: 1200, height: 630 },
    );
  } catch (error) {
    console.error("[GET /api/annual-2026/og] Error:", error);

    return new Response("Failed to generate annual OG image", { status: 500 });
  }
}
