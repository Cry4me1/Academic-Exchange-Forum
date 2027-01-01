import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/register-form";
import { getCachedRegistrationMode } from "@/lib/cache";
import { Loader2 } from "lucide-react";

// 使用 ISR 缓存并在后台修改系统设置时通过 revalidateTag("system-settings") 即时失效
export const revalidate = 60;

export default async function RegisterPage() {
    const registrationMode = await getCachedRegistrationMode();

    return (
        <Suspense
            fallback={
                <div className="flex flex-col items-center justify-center min-h-[380px] text-zinc-500 dark:text-zinc-400 gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[rgba(245,158,11,0.12)] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.75)]">
                        <Loader2 className="w-5 h-5 animate-spin text-amber-600 dark:text-amber-300" />
                    </span>
                    <span className="text-xs font-medium">正在加载注册通道...</span>
                </div>
            }
        >
            <RegisterForm initialRegistrationMode={registrationMode} />
        </Suspense>
    );
}
