import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AnnualReportClient } from "@/components/annual-2026/AnnualReportClient";
import { getPublicAnnualReportByToken } from "@/lib/annual-2026/service";

export const dynamic = "force-dynamic";

interface PublicAnnualPageProps {
  params: Promise<{ token: string }>;
}

export async function generateMetadata({
  params,
}: PublicAnnualPageProps): Promise<Metadata> {
  const { token } = await params;
  const report = await getPublicAnnualReportByToken(token);

  if (!report) {
    return {
      title: "报告未公开 · Scholarly 2026",
    };
  }

  const { username } = report.report_data.profile;
  const title = `${username} 的 Scholarly 2026 年度报告 · ${report.archetype_name}`;
  const description = report.ai_epitaph.slice(0, 90);
  const ogUrl = `/api/annual-2026/og?token=${encodeURIComponent(token)}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: ogUrl, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogUrl],
    },
  };
}

export default async function PublicAnnualReportPage({
  params,
}: Readonly<PublicAnnualPageProps>) {
  const { token } = await params;
  const report = await getPublicAnnualReportByToken(token);

  if (!report) notFound();

  return <AnnualReportClient initialReport={report} />;
}
