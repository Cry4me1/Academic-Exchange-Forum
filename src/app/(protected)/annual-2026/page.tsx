import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AnnualReportClient } from "@/components/annual-2026/AnnualReportClient";
import { getOrCreateAnnualReport2026 } from "@/lib/annual-2026/service";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "2026 年度学术报告 · Scholarly 创世元年特辑",
  description: "回顾你在 2026 年的学术足迹、代表作、知识版图与专属年度判词。",
};

export default async function AnnualReport2026Page() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?redirectedFrom=/annual-2026");

  const report = await getOrCreateAnnualReport2026(user.id);

  return <AnnualReportClient initialReport={report} />;
}
