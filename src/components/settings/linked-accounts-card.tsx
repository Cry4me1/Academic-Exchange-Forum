"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { CheckCircle2, Copy, ExternalLink, HelpCircle, Loader2, RefreshCw, Unlink } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useI18n } from "@/i18n/context";

interface LinkedAccount {
    id: string;
    provider: string;
    provider_user_id: string;
    provider_username: string | null;
    is_verified: boolean;
    linked_at: string;
}

export function LinkedAccountsCard() {
    const { t } = useI18n();
    const tLink = t.linkedAccounts;

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [unbinding, setUnbinding] = useState(false);
    const [userId, setUserId] = useState<string | null>(null);
    const [luoguAccount, setLuoguAccount] = useState<LinkedAccount | null>(null);

    // 绑定表单状态
    const [luoguId, setLuoguId] = useState("");
    const [verifyCode, setVerifyCode] = useState("");
    const [showManual, setShowManual] = useState(false);
    const [luoguHtml, setLuoguHtml] = useState("");

    const supabase = createClient();

    // 加载绑定状态
    const loadBindings = useCallback(async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            setUserId(user.id);
            // 生成验证码：Scholarly-Verify-前6位UUID
            setVerifyCode(`Scholarly-Verify-${user.id.substring(0, 8)}`);

            const { data, error } = await supabase
                .from("user_oauth_accounts")
                .select("*")
                .eq("user_id", user.id);

            if (error) throw error;

            const luogu = data?.find((item: any) => item.provider === "luogu") || null;
            setLuoguAccount(luogu);
        } catch (error: any) {
            console.error("Failed to load account bindings:", error);
            toast.error(t.common.error);
        } finally {
            setLoading(false);
        }
    }, [supabase, t.common.error]);

    useEffect(() => {
        loadBindings();
    }, [loadBindings]);

    // 复制验证码
    const handleCopyCode = () => {
        navigator.clipboard.writeText(verifyCode);
        toast.success(tLink.copiedCodeToast);
    };

    // 执行绑定
    const handleBind = async () => {
        if (!luoguId.trim()) {
            toast.error(tLink.inputUidError);
            return;
        }

        if (isNaN(Number(luoguId.trim()))) {
            toast.error(tLink.numericUidError);
            return;
        }

        setSubmitting(true);
        try {
            const res = await fetch("/api/auth/luogu/verify", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    luoguId: luoguId.trim(),
                    verificationCode: verifyCode,
                    luoguHtml: showManual && luoguHtml.trim() ? luoguHtml.trim() : undefined,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || t.common.error);
            }

            toast.success(`${tLink.bindSuccess}${data.username}`);
            setLuoguId("");
            setLuoguHtml("");
            setShowManual(false);
            await loadBindings();
        } catch (error: any) {
            console.error("Bind error:", error);
            toast.error(error.message || t.common.networkError);
            if (!showManual) {
                setShowManual(true);
            }
        } finally {
            setSubmitting(false);
        }
    };

    // 执行解绑
    const handleUnbind = async () => {
        if (!window.confirm(tLink.unbindConfirm)) return;

        setUnbinding(true);
        try {
            const res = await fetch("/api/auth/luogu/verify?provider=luogu", {
                method: "DELETE",
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || tLink.unbindError);
            }

            toast.success(tLink.unbindSuccess);
            await loadBindings();
        } catch (error: any) {
            console.error("Unbind error:", error);
            toast.error(error.message || tLink.unbindError);
        } finally {
            setUnbinding(false);
        }
    };

    if (loading) {
        return (
            <Card className="mt-6 border-0 rounded-3xl bg-white/75 dark:bg-zinc-900/50 backdrop-blur-2xl shadow-[0_8px_32px_-4px_rgba(0,0,0,0.06),inset_0_1px_1px_rgba(255,255,255,0.95)] dark:shadow-[0_8px_32px_-4px_rgba(0,0,0,0.4),inset_0_1px_0.5px_rgba(255,255,255,0.12)]">
                <CardContent className="py-10 flex items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="mt-6 border-0 rounded-3xl bg-white/75 dark:bg-zinc-900/50 backdrop-blur-2xl shadow-[0_8px_32px_-4px_rgba(0,0,0,0.06),inset_0_1px_1px_rgba(255,255,255,0.95)] dark:shadow-[0_8px_32px_-4px_rgba(0,0,0,0.4),inset_0_1px_0.5px_rgba(255,255,255,0.12)]">
            <CardHeader>
                <CardTitle className="text-lg font-bold flex items-center gap-2">
                    <span>{tLink.title}</span>
                </CardTitle>
                <CardDescription>
                    {tLink.description}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* 洛谷绑定卡片 */}
                <div className="p-4 rounded-2xl border-0 bg-zinc-100/60 dark:bg-white/[0.04] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.8)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.08)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center font-bold text-red-600">
                            谷
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="font-semibold text-sm">{tLink.luoguTitle}</span>
                                {luoguAccount?.is_verified && (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-green-100 dark:bg-green-950/30 text-green-600 text-xs font-medium">
                                        <CheckCircle2 className="h-3 w-3" />
                                        {tLink.boundTag}
                                    </span>
                                )}
                            </div>
                            {luoguAccount ? (
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    {tLink.boundUser}<span className="font-semibold text-foreground">{luoguAccount.provider_username}</span> (UID: {luoguAccount.provider_user_id})
                                </p>
                            ) : (
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    {tLink.unboundTip}
                                </p>
                            )}
                        </div>
                    </div>

                    <div>
                        {luoguAccount ? (
                            <Button
                                variant="destructive"
                                size="sm"
                                onClick={handleUnbind}
                                disabled={unbinding}
                            >
                                {unbinding ? (
                                    <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                                ) : (
                                    <Unlink className="h-4 w-4 mr-1.5" />
                                )}
                                {unbinding ? tLink.unbindingButton : tLink.unbindButton}
                            </Button>
                        ) : (
                            <div className="flex gap-2">
                                <a
                                    href="https://www.luogu.com.cn/"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center justify-center rounded-full border-0 bg-zinc-200/45 hover:bg-zinc-200/70 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] backdrop-blur-md shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.8)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.12)] px-4 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-all h-9"
                                >
                                    <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                                    {tLink.visitLuogu}
                                </a>
                            </div>
                        )}
                    </div>
                </div>

                {/* 如果未绑定，显示引导步骤 */}
                {!luoguAccount && (
                    <div className="p-4 rounded-2xl border-0 bg-amber-500/[0.08] dark:bg-amber-500/[0.08] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.75)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.1)] space-y-4">
                        <h4 className="text-sm font-semibold text-orange-800 dark:text-orange-400 flex items-center gap-1.5">
                            <HelpCircle className="h-4 w-4" />
                            {tLink.guideTitle}
                        </h4>
                        <ol className="text-xs text-muted-foreground space-y-3 list-decimal list-inside pl-1">
                            <li className="leading-relaxed">
                                {tLink.step1Text}
                                <div className="mt-2 flex items-center gap-2 max-w-md">
                                    <code className="px-3 py-1.5 rounded-full border-0 bg-white/80 dark:bg-zinc-900/70 shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)] text-foreground font-mono text-[11px] block flex-1 overflow-x-auto">
                                        {verifyCode}
                                    </code>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={handleCopyCode}
                                        className="h-7 text-[11px] px-2"
                                    >
                                        <Copy className="h-3 w-3 mr-1" />
                                        {tLink.copyCodeBtn}
                                    </Button>
                                </div>
                            </li>
                            <li className="leading-relaxed">
                                {tLink.step2Text1}
                                <a
                                    href="https://www.luogu.com.cn/"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-primary hover:underline font-semibold mx-1 inline-flex items-center gap-0.5"
                                >
                                    {tLink.step2LinkText}
                                    <ExternalLink className="h-3 w-3 inline" />
                                </a>
                                {tLink.step2Text2}
                                <span className="font-semibold text-foreground">{tLink.step2Text3}</span>
                            </li>
                            <li className="leading-relaxed">
                                {tLink.step3Text1}
                                <span className="font-semibold text-foreground">{tLink.step3Text2}</span>
                                {tLink.step3Text3}
                            </li>
                        </ol>

                        <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-amber-300/60 dark:via-amber-500/30 to-transparent" />
                        <div className="pt-1 max-w-md space-y-3">
                            <div className="space-y-1.5">
                                <div className="flex justify-between items-center">
                                    <Label htmlFor="luogu-uid" className="text-xs">{tLink.uidLabel}</Label>
                                    {!showManual && (
                                        <button 
                                            type="button" 
                                            onClick={() => setShowManual(true)} 
                                            className="text-[10px] text-muted-foreground hover:text-primary underline cursor-pointer"
                                        >
                                            {tLink.manualHelperBtn}
                                        </button>
                                    )}
                                </div>
                                <div className="flex gap-2">
                                    <Input
                                        id="luogu-uid"
                                        type="text"
                                        placeholder={tLink.uidPlaceholder}
                                        value={luoguId}
                                        onChange={(e) => setLuoguId(e.target.value)}
                                        className="h-9 text-xs"
                                        disabled={submitting}
                                    />
                                    <Button
                                        onClick={handleBind}
                                        disabled={submitting}
                                        size="sm"
                                        className="h-9 text-xs text-white bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 dark:from-amber-500 dark:to-orange-500 dark:text-slate-950 shrink-0 cursor-pointer"
                                    >
                                        {submitting ? (
                                            <>
                                                <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                                {tLink.bindingButton}
                                            </>
                                        ) : (
                                            tLink.bindButton
                                        )}
                                    </Button>
                                </div>
                            </div>

                            {showManual && (
                                <div className="mt-3 p-3.5 rounded-2xl border-0 bg-amber-500/[0.06] dark:bg-amber-950/20 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.65)] dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.08)] space-y-2.5">
                                    <div className="text-[11px] text-orange-800 dark:text-orange-400 font-semibold flex items-center justify-between">
                                        <span>{tLink.manualBoxTitle}</span>
                                        <button 
                                            type="button" 
                                            className="text-[9px] underline hover:text-orange-600 cursor-pointer"
                                            onClick={() => {
                                                setShowManual(false);
                                                setLuoguHtml("");
                                            }}
                                        >
                                            {tLink.switchAutoBtn}
                                        </button>
                                    </div>
                                    <ol className="list-decimal list-inside text-[10px] text-muted-foreground space-y-1 leading-relaxed">
                                        <li>
                                            {tLink.manualStep1}
                                            <a 
                                                href={`https://www.luogu.com.cn/user/${luoguId.trim() || '1'}?_contentOnly=1`} 
                                                target="_blank" 
                                                rel="noreferrer" 
                                                className="text-primary font-semibold hover:underline inline-flex items-center ml-0.5"
                                            >
                                                {tLink.openDataPage}
                                                <ExternalLink className="h-2.5 w-2.5 ml-0.5" />
                                            </a>
                                        </li>
                                        <li>{tLink.manualStep2}</li>
                                        <li>{tLink.manualStep3}</li>
                                    </ol>
                                    <textarea
                                        className="flex min-h-[90px] w-full rounded-2xl border-0 bg-white/80 dark:bg-zinc-900/70 shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)] px-3.5 py-2.5 text-[10px] font-mono placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/30 disabled:cursor-not-allowed disabled:opacity-50"
                                        placeholder={tLink.manualPlaceholder}
                                        value={luoguHtml}
                                        onChange={(e) => setLuoguHtml(e.target.value)}
                                        disabled={submitting}
                                        rows={4}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
