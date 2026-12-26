import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getOrCreateAnnualReport2026,
  updateAnnualReportShareSettings,
} from "@/lib/annual-2026/service";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 30;

const PatchSchema = z.object({
  isPublic: z.boolean().optional(),
  hideSoulmates: z.boolean().optional(),
  regenerateToken: z.boolean().optional(),
});

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user)
      return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const report = await getOrCreateAnnualReport2026(user.id);

    return NextResponse.json({ report });
  } catch (error) {
    console.error("[GET /api/annual-2026] Error:", error);

    return NextResponse.json(
      { error: "生成 2026 年度报告失败，请稍后重试" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user)
      return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const body: unknown = await request.json();
    const parsed = PatchSchema.safeParse(body);

    if (!parsed.success)
      return NextResponse.json({ error: "参数格式无效" }, { status: 400 });

    const result = await updateAnnualReportShareSettings(user.id, parsed.data);

    return NextResponse.json(result);
  } catch (error) {
    console.error("[PATCH /api/annual-2026] Error:", error);

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "更新分享设置失败" },
      { status: 500 },
    );
  }
}
