import { updateSession } from "@/lib/supabase/middleware";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
    return updateSession(request);
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * Feel free to modify this pattern to include more paths.
         */
        "/((?!_next/static|_next/image|favicon\\.ico|auth/callback|supabase-api(?:/|$)|glass(?:/|$)|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|mp3|wav|ogg|m4a|js|mjs|css|json|txt|woff|woff2|ttf|otf|map|xml|webmanifest)$).*)",
    ],
};
