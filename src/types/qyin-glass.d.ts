export type QyinReflection = "soft" | "subtle" | "crystal";
export type QyinAppearance = "persistent" | "interaction";
export type QyinQuality = "auto" | "high" | "standard" | "light";
export type QyinTheme = "auto" | "light" | "dark";
export type QyinNesting = "blend" | "through" | "inherit";
export type QyinContentMotion = "auto" | "follow" | "subtle" | "fixed";
export type QyinTabMode = "smooth" | "lens" | "original";

export type QyinBackdropCallback = (
    ctx: CanvasRenderingContext2D,
    bounds: { left: number; top: number; width: number; height: number }
) => boolean | void;

export interface QyinLiveBackdrop {
    publish: (frameTime?: number, painter?: QyinBackdropCallback) => void;
    pause: () => void;
    unavailable: () => void;
    dispose: () => void;
    readonly ready?: boolean;
    readonly revision?: number;
}

export interface QyinSharedBackdrop {
    invalidate: () => void;
    dispose: () => void;
}

export type QyinBackdropSource =
    | HTMLCanvasElement
    | HTMLImageElement
    | HTMLVideoElement
    | QyinBackdropCallback
    | QyinLiveBackdrop
    | QyinSharedBackdrop
    | null;

export interface QyinGlassOptions {
    reflection?: QyinReflection;
    appearance?: QyinAppearance;
    quality?: QyinQuality;
    theme?: QyinTheme;
    material?: number | null;
    clarity?: number;
    smoothing?: number;
    shine?: number;
    ambient?: boolean;
    glint?: boolean;
    nesting?: QyinNesting;
    contentMotion?: QyinContentMotion;
    backdrop?: QyinBackdropSource;
    radius?: number | [number, number, number, number];
    clip?: string;
    darkInk?: boolean;
    readZone?:
        | [number, number, number, number]
        | ((width: number, height: number) => [number, number, number, number])
        | null;
    damping?: number;
    thickness?: number;
    refraction?: number;
    frost?: number;
    opacity?: number;
    elasticity?: number;
    follow?: number;
    stretch?: number;
    release?: number;
    interactive?: boolean;
    play?: boolean;
    wrapText?: boolean;
    isolatePress?: boolean;
    keepHostPaint?: boolean;
    prewarm?: boolean;
    reduceMotion?: boolean;
    refreshRate?: number;
    // Tabs options
    tabMode?: QyinTabMode;
    tabIconScale?: number;
    tabTextScale?: number;
    tabMask?: boolean;
    tabAccent?: boolean;
    highlight?: boolean;
    keyboard?: boolean;
    reselect?: boolean;
    items?: string;
    getSelected?: () => number | undefined;
    onSelect?: (index: number, node: HTMLElement) => void;
    // Slider options
    defer?: boolean;
    onPreview?: (value: number) => void;
    onCancel?: () => void;
    // Surface expansion options
    onExpansion?: (progress: number, alpha: number) => void;
    // Nested theme/component config
    light?: Partial<QyinGlassOptions>;
    dark?: Partial<QyinGlassOptions>;
    components?: Partial<
        Record<"surface" | "button" | "tabs" | "slider" | "switch", QyinGlassOptions>
    >;
}

export interface QyinGlassHandle {
    readonly quality?: QyinQuality;
    readonly renderer?: "webgl" | "layered";
    readonly expansion?: number;
    update: (options: Partial<QyinGlassOptions>) => void;
    refresh: () => void;
    sync?: () => void;
    select?: (index: number) => void;
    consume?: () => void;
    expand?: (open: boolean) => void;
    seekExpansion?: (progress: number) => void;
    releaseExpansion?: (speed: number) => void;
    tryFix?: (warning: string) => (() => boolean) | null;
    destroy: () => void;
}

export interface QyinGlassInspectEntry {
    el?: Element;
    type?: string;
    renderer?: string;
    quality?: string;
    source?: string;
    state?: string;
    revision?: number;
    presented?: number;
    sampleAge?: number | null;
    warnings: string[];
}

export interface QyinGlassAPI {
    readonly version: string;
    configure: (options?: QyinGlassOptions) => void;
    surface: (target: Element | string, options?: QyinGlassOptions) => QyinGlassHandle;
    button: (target: Element | string, options?: QyinGlassOptions) => QyinGlassHandle;
    tabs: (target: Element | string, options?: QyinGlassOptions) => QyinGlassHandle;
    slider: (target: Element | string, options?: QyinGlassOptions) => QyinGlassHandle;
    liveBackdrop: (
        source: HTMLCanvasElement | HTMLVideoElement | HTMLImageElement | QyinBackdropCallback,
        options?: { maxAge?: number }
    ) => QyinLiveBackdrop;
    sharedBackdrop: (
        host: Element,
        painter: (ctx: CanvasRenderingContext2D, width: number, height: number) => boolean | void
    ) => QyinSharedBackdrop;
    get: (target: Element | string) => QyinGlassHandle | undefined;
    inspect: (target?: Element | string) => QyinGlassInspectEntry[];
    refresh: () => void;
    destroy: () => void;
}

declare global {
    interface Window {
        QyinGlass?: QyinGlassAPI;
    }
}

export {};
