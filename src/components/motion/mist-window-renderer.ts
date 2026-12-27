/**
 * 学术雾窗（Mist Window）Canvas 2D 渲染引擎
 * 设计目标：冷银灰（浅色）/ 午夜靛蓝（深色）低饱和意象光影 + 玻璃背后极淡几何弧影 + 克制水雾凝痕 + 四边羽化。
 * 性能约束：DPR ≤ 1.5；prefers-reduced-motion 自动静态单帧；无硬边框与高饱和霓虹。
 */

export type MistWindowVariant =
  | "auth"
  | "landing"
  | "updates"
  | "welcome"
  | "annual"
  | "banner";

type RgbTriplet = [number, number, number];

export interface MistPalette {
  baseFill: string;
  orbA: RgbTriplet;
  orbB: RgbTriplet;
  orbC: RgbTriplet;
  orbAlpha: number;
  arcColor: RgbTriplet;
  arcAlpha: number;
  dropColor: RgbTriplet;
  dropAlpha: number;
  featherColor: string;
  featherEdgeAlpha: number;
}

interface MistOrb {
  baseX: number;
  baseY: number;
  radiusRatio: number;
  driftX: number;
  driftY: number;
  speedX: number;
  speedY: number;
  phase: number;
  colorKey: "orbA" | "orbB" | "orbC";
  alphaScale: number;
}

interface MistDroplet {
  x: number;
  y: number;
  radius: number;
  speed: number;
  trailLen: number;
  alpha: number;
  drift: number;
  phase: number;
}

interface MistSceneState {
  orbs: MistOrb[];
  droplets: MistDroplet[];
}

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d_2b_79_f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function rgba(rgb: RgbTriplet, alpha: number): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(4)})`;
}

export function resolveMistPalette(
  variant: MistWindowVariant,
  isDark: boolean,
  overlay: boolean,
): MistPalette {
  // 年度报告始终处于深色午夜星海语境
  const effectiveDark = variant === "annual" ? true : isDark;

  if (effectiveDark) {
    const baseMap: Record<MistWindowVariant, string> = {
      auth: "#0b101b",
      landing: "#080c15",
      updates: "#0a0e18",
      welcome: "#0a0f1a",
      annual: "#070b14",
      banner: "#0c1322",
    };

    return {
      baseFill: overlay ? "transparent" : baseMap[variant],
      // 午夜靛蓝 / 雾霾青灰 / 极淡冷银琥珀余晖
      orbA: [68, 96, 148],
      orbB: [56, 82, 118],
      orbC: variant === "auth" || variant === "welcome" ? [146, 128, 108] : [96, 122, 158],
      orbAlpha: overlay ? 0.16 : 0.24,
      arcColor: [186, 206, 234],
      arcAlpha: variant === "banner" ? 0.08 : 0.055,
      dropColor: [212, 226, 245],
      dropAlpha: overlay ? 0.16 : 0.22,
      featherColor: variant === "annual" ? "6, 9, 18" : "7, 10, 18",
      featherEdgeAlpha: overlay ? 0.34 : 0.56,
    };
  }

  const lightBaseMap: Record<MistWindowVariant, string> = {
    auth: "#eef1f6",
    landing: "#f3f5f9",
    updates: "#f1f3f7",
    welcome: "#eff2f7",
    annual: "#070b14",
    banner: "#e8edf4",
  };

  return {
    baseFill: overlay ? "transparent" : lightBaseMap[variant],
    // 冷银灰 / 雾冰蓝 / 温润微灰琥珀纸雾
    orbA: [164, 184, 212],
    orbB: [192, 203, 220],
    orbC: variant === "auth" || variant === "welcome" ? [214, 196, 174] : [174, 192, 210],
    orbAlpha: overlay ? 0.2 : 0.34,
    arcColor: [100, 116, 140],
    arcAlpha: variant === "banner" ? 0.08 : 0.05,
    dropColor: [255, 255, 255],
    dropAlpha: overlay ? 0.42 : 0.55,
    featherColor: "238, 242, 247",
    featherEdgeAlpha: overlay ? 0.36 : 0.62,
  };
}

export function createMistScene(
  variant: MistWindowVariant,
  showDroplets: boolean,
): MistSceneState {
  const seedMap: Record<MistWindowVariant, number> = {
    auth: 20261201,
    landing: 20261202,
    updates: 20261203,
    welcome: 20261204,
    annual: 20261205,
    banner: 20261206,
  };
  const rand = createSeededRng(seedMap[variant]);

  const orbs: MistOrb[] = [
    {
      baseX: 0.24,
      baseY: 0.22,
      radiusRatio: 0.54,
      driftX: 0.055,
      driftY: 0.04,
      speedX: 0.14,
      speedY: 0.1,
      phase: 0.4,
      colorKey: "orbA",
      alphaScale: 1,
    },
    {
      baseX: 0.78,
      baseY: 0.3,
      radiusRatio: 0.48,
      driftX: 0.05,
      driftY: 0.045,
      speedX: 0.11,
      speedY: 0.13,
      phase: 2.1,
      colorKey: "orbB",
      alphaScale: 0.9,
    },
    {
      baseX: 0.52,
      baseY: 0.78,
      radiusRatio: 0.5,
      driftX: 0.06,
      driftY: 0.035,
      speedX: 0.09,
      speedY: 0.12,
      phase: 4.0,
      colorKey: "orbC",
      alphaScale: 0.82,
    },
    {
      baseX: 0.14,
      baseY: 0.82,
      radiusRatio: 0.38,
      driftX: 0.04,
      driftY: 0.03,
      speedX: 0.12,
      speedY: 0.08,
      phase: 1.2,
      colorKey: "orbB",
      alphaScale: 0.65,
    },
  ];

  const dropCount = !showDroplets
    ? 0
    : variant === "banner"
      ? 14
      : variant === "landing"
        ? 22
        : 28;

  const droplets: MistDroplet[] = Array.from({ length: dropCount }, () => ({
    x: rand(),
    y: rand(),
    radius: 0.9 + rand() * 1.9,
    speed: 0.004 + rand() * 0.011,
    trailLen: 16 + rand() * 44,
    alpha: 0.25 + rand() * 0.55,
    drift: (rand() - 0.5) * 0.002,
    phase: rand() * Math.PI * 2,
  }));

  return { orbs, droplets };
}

function drawFogOrbs(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  orbs: MistOrb[],
  palette: MistPalette,
): void {
  const maxDim = Math.max(w, h);
  for (const orb of orbs) {
    const cx = w * (orb.baseX + Math.sin(time * orb.speedX + orb.phase) * orb.driftX);
    const cy = h * (orb.baseY + Math.cos(time * orb.speedY + orb.phase) * orb.driftY);
    const r = maxDim * orb.radiusRatio;
    const rgb = palette[orb.colorKey];
    const peak = palette.orbAlpha * orb.alphaScale;

    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, rgba(rgb, peak));
    grad.addColorStop(0.45, rgba(rgb, peak * 0.48));
    grad.addColorStop(1, rgba(rgb, 0));

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawAcademicArcs(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  palette: MistPalette,
): void {
  // 雾玻璃背后隐约透出的极淡学术弧轨与地平光带
  const minDim = Math.min(w, h);
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = rgba(palette.arcColor, palette.arcAlpha);

  const cx = w * 0.5 + Math.sin(time * 0.08) * w * 0.025;
  const cy = h * 0.54 + Math.cos(time * 0.07) * h * 0.02;

  ctx.beginPath();
  ctx.ellipse(cx, cy, minDim * 0.62, minDim * 0.24, -0.14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = rgba(palette.arcColor, palette.arcAlpha * 0.72);
  ctx.beginPath();
  ctx.ellipse(cx, cy, minDim * 0.84, minDim * 0.36, 0.1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawWindowDroplets(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dt: number,
  time: number,
  droplets: MistDroplet[],
  palette: MistPalette,
  advance: boolean,
): void {
  if (droplets.length === 0) return;

  ctx.save();
  for (const drop of droplets) {
    if (advance) {
      drop.y += drop.speed * dt;
      drop.x += drop.drift * dt;
      if (drop.y > 1.08) {
        drop.y = -0.06;
      }
      if (drop.x < -0.02) drop.x = 1.02;
      if (drop.x > 1.02) drop.x = -0.02;
    }

    const px = drop.x * w;
    const py = drop.y * h;
    const shimmer = 0.75 + 0.25 * Math.sin(time * 0.9 + drop.phase);
    const alpha = palette.dropAlpha * drop.alpha * shimmer;

    // 柔和竖向水汽拖痕
    const trailGrad = ctx.createLinearGradient(px, py - drop.trailLen, px, py);
    trailGrad.addColorStop(0, rgba(palette.dropColor, 0));
    trailGrad.addColorStop(1, rgba(palette.dropColor, alpha * 0.36));
    ctx.strokeStyle = trailGrad;
    ctx.lineWidth = Math.max(0.7, drop.radius * 0.65);
    ctx.beginPath();
    ctx.moveTo(px, py - drop.trailLen);
    ctx.lineTo(px, py);
    ctx.stroke();

    // 柔和凝珠高光点
    const beadGrad = ctx.createRadialGradient(px, py, 0, px, py, drop.radius * 2.1);
    beadGrad.addColorStop(0, rgba(palette.dropColor, alpha));
    beadGrad.addColorStop(0.5, rgba(palette.dropColor, alpha * 0.3));
    beadGrad.addColorStop(1, rgba(palette.dropColor, 0));
    ctx.fillStyle = beadGrad;
    ctx.beginPath();
    ctx.arc(px, py, drop.radius * 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEdgeFeather(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: MistPalette,
): void {
  // 四边顺滑羽化，营造隔窗雾晕景深
  const innerRadius = Math.min(w, h) * 0.28;
  const outerRadius = Math.hypot(w, h) * 0.56;
  const feather = ctx.createRadialGradient(
    w * 0.5,
    h * 0.46,
    innerRadius,
    w * 0.5,
    h * 0.5,
    outerRadius,
  );
  feather.addColorStop(0, `rgba(${palette.featherColor}, 0)`);
  feather.addColorStop(0.68, `rgba(${palette.featherColor}, ${(palette.featherEdgeAlpha * 0.28).toFixed(4)})`);
  feather.addColorStop(1, `rgba(${palette.featherColor}, ${palette.featherEdgeAlpha.toFixed(4)})`);
  ctx.fillStyle = feather;
  ctx.fillRect(0, 0, w, h);
}

export function renderMistFrame(params: {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  time: number;
  dt: number;
  scene: MistSceneState;
  palette: MistPalette;
  advance: boolean;
  showArcs: boolean;
}): void {
  const { ctx, width, height, time, dt, scene, palette, advance, showArcs } = params;
  if (width <= 0 || height <= 0) return;

  ctx.clearRect(0, 0, width, height);
  if (palette.baseFill !== "transparent") {
    ctx.fillStyle = palette.baseFill;
    ctx.fillRect(0, 0, width, height);
  }

  drawFogOrbs(ctx, width, height, time, scene.orbs, palette);
  if (showArcs) {
    drawAcademicArcs(ctx, width, height, time, palette);
  }
  drawWindowDroplets(ctx, width, height, dt, time, scene.droplets, palette, advance);
  drawEdgeFeather(ctx, width, height, palette);
}
