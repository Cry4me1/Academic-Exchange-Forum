import { ImageResponse } from "@vercel/og";
import type { NextRequest } from "next/server";
import { getPublicAnnualReportByToken } from "@/lib/annual-2026/service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") || "";
  const report = token ? await getPublicAnnualReportByToken(token) : null;

  const username = report?.report_data.profile.username || "Scholarly 学者";
  const archetypeName = report?.archetype_name || "元年见证者";
  const activeDays = report?.report_data.activity.active_days ?? 0;
  const postCount = report?.report_data.posts_stats.post_count ?? 0;
  const formulaCount = report?.report_data.posts_stats.formula_count ?? 0;
  const likesReceived = report?.report_data.social.total_likes_received ?? 0;
  const epitaph = (
    report?.ai_epitaph ||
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
              boxShadow: "0 0 18px rgba(56,189,248,0.8)",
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
        <div style={{ fontSize: "58px", fontWeight: 700, lineHeight: 1.15 }}>
          {username} 的 2026 学术星轨
        </div>
        <div
          style={{
            fontSize: "24px",
            lineHeight: 1.55,
            color: "#cbd5e1",
            maxWidth: "960px",
          }}
        >
          “{epitaph}…”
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
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span
              style={{ fontSize: "34px", fontWeight: 700, color: "#7dd3fc" }}
            >
              {activeDays}
            </span>
            <span style={{ fontSize: "16px", color: "#94a3b8" }}>活跃天数</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span
              style={{ fontSize: "34px", fontWeight: 700, color: "#fcd34d" }}
            >
              {postCount}
            </span>
            <span style={{ fontSize: "16px", color: "#94a3b8" }}>有效发帖</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span
              style={{ fontSize: "34px", fontWeight: 700, color: "#5eead4" }}
            >
              {formulaCount}
            </span>
            <span style={{ fontSize: "16px", color: "#94a3b8" }}>
              LaTeX 公式
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span
              style={{ fontSize: "34px", fontWeight: 700, color: "#f9a8d4" }}
            >
              {likesReceived}
            </span>
            <span style={{ fontSize: "16px", color: "#94a3b8" }}>累计获赞</span>
          </div>
        </div>
        <span style={{ fontSize: "18px", color: "#94a3b8" }}>
          scholarly.wiki
        </span>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
