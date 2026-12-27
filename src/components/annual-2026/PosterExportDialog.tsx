"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { toBlob, toPng } from "html-to-image";
import { toast } from "sonner";
import {
  Copy,
  Download,
  Globe,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { CopyMorphButton } from "@/components/ui/copy-morph-button";
import { DownloadRingButton, type DownloadRingState } from "@/components/ui/download-ring-button";
import { LiquidLoader } from "@/components/ui/liquid-loader";
import { MOTION_SPRINGS } from "@/lib/motion-tokens";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { ARCHETYPE_CATALOG } from "@/lib/annual-2026/archetypes";
import type { AnnualReportRecord } from "@/lib/annual-2026/types";
import { cn } from "@/lib/utils";

type PosterRatio = "landscape" | "portrait";

interface ShareStateResponse {
  is_public: boolean;
  share_token: string | null;
  hide_soulmates_in_share: boolean;
  error?: string;
}

interface PosterExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: AnnualReportRecord;
  onShareStateChange: (next: {
    is_public: boolean;
    share_token: string | null;
    hide_soulmates_in_share: boolean;
  }) => void;
}

function resolveAvatarUrl(raw: string | null): string | null {
  if (!raw) return null;
  if (raw.startsWith("http://") || raw.startsWith("https://"))
    return `/api/proxy-avatar?url=${encodeURIComponent(raw)}`;

  return raw;
}

export function PosterExportDialog({
  open,
  onOpenChange,
  report,
  onShareStateChange,
}: Readonly<PosterExportDialogProps>) {
  const [ratio, setRatio] = useState<PosterRatio>("portrait");
  const [downloadState, setDownloadState] = useState<DownloadRingState>("idle");
  const [isCopyingImg, setIsCopyingImg] = useState(false);
  const [isUpdatingShare, setIsUpdatingShare] = useState(false);
  const posterRef = useRef<HTMLDivElement>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const ratioGroupId = useId();

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  const archetype = ARCHETYPE_CATALOG[report.archetype_key];
  const {
    profile,
    activity,
    posts_stats: posts,
    social,
    domains,
  } = report.report_data;
  const isCreator = report.tier === "creator";
  const safeAvatarUrl = useMemo(
    () => resolveAvatarUrl(profile.avatar_url),
    [profile.avatar_url],
  );
  const origin =
    globalThis.window === undefined
      ? "https://scholarly.wiki"
      : globalThis.window.location.origin;
  const shareUrl =
    report.is_public && report.share_token
      ? `${origin}/annual-2026/s/${report.share_token}`
      : origin;

  const updateShareSettings = async (patch: {
    isPublic?: boolean;
    hideSoulmates?: boolean;
    regenerateToken?: boolean;
  }) => {
    setIsUpdatingShare(true);

    try {
      const res = await fetch("/api/annual-2026", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = (await res.json()) as ShareStateResponse;

      if (!res.ok) throw new Error(json.error ?? "更新失败");

      onShareStateChange({
        is_public: json.is_public,
        share_token: json.share_token,
        hide_soulmates_in_share: json.hide_soulmates_in_share,
      });

      if (patch.regenerateToken) {
        toast.success("已重置分享链接，旧链接已失效");
      } else if (patch.isPublic) {
        toast.success("已开启公开只读分享页");
      } else if (patch.isPublic === false) toast.success("已关闭公开访问");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "操作失败");
    } finally {
      setIsUpdatingShare(false);
    }
  };

  const handleDownload = async () => {
    if (!posterRef.current) return;

    setDownloadState("loading");

    try {
      const dataUrl = await toPng(posterRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: "#070d1f",
      });
      const link = document.createElement("a");
      link.download = `Scholarly-2026-${profile.username}-${ratio}.png`;
      link.href = dataUrl;
      document.body.append(link);
      link.click();
      link.remove();
      setDownloadState("done");
      toast.success("高清年度海报已下载");
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => setDownloadState("idle"), 1500);
    } catch {
      setDownloadState("idle");
      toast.error("导出失败，请稍后重试");
    }
  };

  const handleCopyImage = async () => {
    if (!posterRef.current) return;

    setIsCopyingImg(true);

    try {
      const blob = await toBlob(posterRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: "#070d1f",
      });

      if (!blob) throw new Error("blob failed");
      if (
        typeof navigator.clipboard?.write === "function" &&
        typeof ClipboardItem !== "undefined"
      ) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        toast.success("海报图片已复制到剪贴板");
      } else {
        toast.info("当前浏览器不支持直接复制图片，请点击下载");
      }
    } catch {
      toast.error("复制图片失败，请尝试下载");
    } finally {
      setIsCopyingImg(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="w-[calc(100%-2rem)] max-w-5xl sm:max-w-5xl p-0 overflow-hidden border-0 rounded-3xl bg-zinc-950/90 backdrop-blur-2xl text-white shadow-[0_32px_96px_-16px_rgba(0,0,0,0.72),inset_0_1px_1px_rgba(255,255,255,0.18)] max-h-[92vh] flex flex-col"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pl-6 pr-16 pt-5 pb-3">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-medium text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-sky-300" strokeWidth={1.75} />
              导出 2026 年度海报与分享设置
            </DialogTitle>
          </DialogHeader>
          <LayoutGroup id={ratioGroupId}>
            <div className="flex items-center gap-1 p-1 rounded-full bg-white/[0.06] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.14)]">
              {(
                [
                  { id: "portrait", label: "9:16 竖版海报" },
                  { id: "landscape", label: "16:9 横版纪念卡" },
                ] as const
              ).map((item) => {
                const isSelected = ratio === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRatio(item.id)}
                    className={cn(
                      "relative z-10 px-3.5 py-1.5 rounded-full text-xs font-medium border-0 cursor-pointer transition-colors duration-150",
                      isSelected
                        ? "text-white"
                        : "text-white/60 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white",
                    )}
                  >
                    {isSelected && (
                      <motion.span
                        aria-hidden="true"
                        layoutId={prefersReducedMotion ? undefined : `${ratioGroupId}-pill`}
                        initial={false}
                        transition={
                          prefersReducedMotion ? { duration: 0.12 } : MOTION_SPRINGS.fluidPill
                        }
                        className="pointer-events-none absolute inset-0 -z-10 rounded-full bg-white/20 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.28)]"
                      />
                    )}
                    {item.label}
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        </div>

        <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-white/15 to-transparent" />

        <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)] gap-6 items-start">
          <div className="min-w-0 flex items-center justify-center bg-black/35 rounded-3xl p-4 sm:p-6">
            <div
              ref={posterRef}
              className={cn(
                "relative overflow-hidden rounded-3xl flex flex-col justify-between text-white select-none shrink-0",
                ratio === "portrait"
                  ? "w-[310px] sm:w-[336px] min-h-[552px] sm:min-h-[596px] p-6"
                  : "w-full max-w-[540px] aspect-[16/9] p-6 sm:p-7",
              )}
              style={{
                background:
                  "radial-gradient(circle at 80% 15%, rgba(56,189,248,0.28) 0%, transparent 45%), radial-gradient(circle at 18% 82%, rgba(245,158,11,0.24) 0%, transparent 45%), linear-gradient(155deg, #070d1f 0%, #0f172a 55%, #19112b 100%)",
                boxShadow: "inset 0 1px 1px rgba(255,255,255,0.26)",
              }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-medium tracking-[0.18em] text-sky-200/80 uppercase">
                    Scholarly · 创世元年
                  </p>
                  <p className="text-lg font-semibold tracking-tight font-mono">
                    2026 WRAPPED
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-medium bg-white/10 text-amber-200">
                  {report.archetype_name}
                </span>
              </div>

              <div
                className={cn(
                  "my-auto",
                  ratio === "landscape"
                    ? "grid grid-cols-[1.2fr_1fr] gap-5 items-center"
                    : "space-y-4",
                )}
              >
                <div>
                  <div className="flex items-center gap-3">
                    {safeAvatarUrl ? (
                      <img
                        src={safeAvatarUrl}
                        alt={profile.username}
                        crossOrigin="anonymous"
                        className="h-11 w-11 rounded-full object-cover ring-2 ring-white/25"
                      />
                    ) : (
                      <div className="h-11 w-11 rounded-full bg-white/15 flex items-center justify-center text-sm font-medium">
                        {profile.username.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {profile.username}
                      </p>
                      <p className="text-[11px] text-white/60 font-mono">
                        第 {profile.scholar_rank ?? 1} 位创世学者 ·{" "}
                        {profile.vip_title}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-start gap-2.5">
                    <span
                      className={cn(
                        "text-3xl leading-none font-serif shrink-0",
                        archetype.accentClass,
                      )}
                    >
                      {archetype.symbol}
                    </span>
                    <p
                      className={cn(
                        "leading-[1.6] text-white/82",
                        ratio === "portrait"
                          ? "text-[11.5px]"
                          : "text-[11px] line-clamp-5",
                      )}
                    >
                      “{report.ai_epitaph}”
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-white/[0.06] p-3">
                    <p className="text-[10px] text-white/55">活跃天数</p>
                    <p className="text-lg font-semibold font-mono text-sky-200">
                      {activity.active_days}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.06] p-3">
                    <p className="text-[10px] text-white/55">
                      {isCreator ? "有效发帖" : "点亮星光"}
                    </p>
                    <p className="text-lg font-semibold font-mono text-amber-200">
                      {isCreator ? posts.post_count : social.likes_given}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.06] p-3">
                    <p className="text-[10px] text-white/55">
                      {isCreator ? "LaTeX 公式" : "珍藏文章"}
                    </p>
                    <p className="text-lg font-semibold font-mono text-teal-200">
                      {isCreator ? posts.formula_count : social.bookmarks_given}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.06] p-3">
                    <p className="text-[10px] text-white/55">累计获赞</p>
                    <p className="text-lg font-semibold font-mono text-pink-200">
                      {social.total_likes_received}
                    </p>
                  </div>
                </div>

                {ratio === "portrait" && domains.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {domains.slice(0, 4).map((d) => (
                      <span
                        key={d.tag}
                        className="px-2.5 py-0.5 rounded-full text-[10px] bg-white/[0.08] text-white/80"
                      >
                        #{d.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-end justify-between pt-3">
                <div className="space-y-0.5">
                  <p className="text-[11px] font-medium text-white/85">
                    {report.is_public
                      ? "扫码查看完整星轨"
                      : "扫码探索 Scholarly"}
                  </p>
                  <p className="text-[9px] text-white/45 font-mono">
                    scholarly.wiki · 2026
                  </p>
                </div>
                <div className="bg-white p-1.5 rounded-xl shrink-0">
                  <QRCodeSVG
                    value={shareUrl}
                    size={ratio === "portrait" ? 56 : 48}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="min-w-0 space-y-4">
            <div className="min-w-0 rounded-2xl bg-white/[0.05] p-5 space-y-4 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.14)]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-white flex items-center gap-1.5">
                    <Globe
                      className="h-4 w-4 text-sky-300"
                      strokeWidth={1.75}
                    />
                    公开只读分享链接
                  </p>
                  <p className="text-xs text-white/55 mt-0.5">
                    默认关闭；开启后他人无需登录即可欣赏并生成动态预览图
                  </p>
                </div>
                <Switch
                  checked={report.is_public}
                  disabled={isUpdatingShare}
                  onCheckedChange={(checked) =>
                    void updateShareSettings({ isPublic: checked })
                  }
                />
              </div>

              <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-white/15 to-transparent" />

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-white flex items-center gap-1.5">
                    <ShieldCheck
                      className="h-4 w-4 text-teal-300"
                      strokeWidth={1.75}
                    />
                    隐藏学术知己名单
                  </p>
                  <p className="text-xs text-white/55 mt-0.5">
                    仅影响公开分享页，你的私人视图仍完整保留
                  </p>
                </div>
                <Switch
                  checked={report.hide_soulmates_in_share}
                  disabled={isUpdatingShare}
                  onCheckedChange={(checked) =>
                    void updateShareSettings({ hideSoulmates: checked })
                  }
                />
              </div>

              {report.is_public && report.share_token && (
                <div className="pt-2 space-y-2.5">
                  <div className="rounded-2xl bg-black/40 px-3.5 py-2.5 text-xs font-mono text-sky-100/85 truncate">
                    {shareUrl}
                  </div>
                  <div className="flex items-center gap-2">
                    <CopyMorphButton
                      valueToCopy={shareUrl}
                      showLabel
                      idleLabel="复制分享链接"
                      copiedLabel="已复制链接"
                      surface="dark"
                      auraTone="emerald"
                      className="flex-1 h-9 px-3.5 text-xs"
                      onCopied={() => toast.success("分享链接已复制")}
                    />
                    <button
                      type="button"
                      disabled={isUpdatingShare}
                      onClick={() =>
                        void updateShareSettings({ regenerateToken: true })
                      }
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-full border-0 bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-white/75 cursor-pointer transition-colors"
                      title="重置链接并使旧链接失效"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      重置
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              <DownloadRingButton
                state={downloadState}
                idleLabel="下载超清 PNG 海报"
                loadingLabel="正在渲染 2x 超清海报..."
                doneLabel="已下载超清海报"
                idleIcon={<Download className="size-4" strokeWidth={1.75} />}
                onClick={() => void handleDownload()}
                variant="moonlight"
                className="w-full h-11 text-sm"
              />
              <button
                type="button"
                onClick={() => void handleCopyImage()}
                disabled={isCopyingImg || downloadState === "loading"}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border-0 bg-white/[0.1] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.16] text-white font-medium text-sm cursor-pointer transition-[transform,background-color] duration-150 active:scale-[0.98]"
              >
                {isCopyingImg ? (
                  <LiquidLoader variant="tide-ring" size={16} className="text-white" label="复制图片中" />
                ) : (
                  <Copy className="h-4 w-4" strokeWidth={1.75} />
                )}
                复制海报图片到剪贴板
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
