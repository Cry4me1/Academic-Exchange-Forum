"use client";

import { useEffect, useRef } from "react";
import { SCENE_MOODS } from "@/lib/annual-2026/types";

interface StarlightCanvasProps {
  sceneIndex: number;
  reducedMotion: boolean;
}

interface StarParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  length: number;
}

type RgbTriplet = [number, number, number];

const MAX_LINK_DIST = 115;
const MAX_LINK_DIST_SQ = MAX_LINK_DIST * MAX_LINK_DIST;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(cur: RgbTriplet, target: RgbTriplet, t: number): RgbTriplet {
  return [
    lerp(cur[0], target[0], t),
    lerp(cur[1], target[1], t),
    lerp(cur[2], target[2], t),
  ];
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

function createParticles(count: number, w: number, h: number): StarParticle[] {
  const rand = createSeededRng(20_260_102);

  return Array.from({ length: count }, () => ({
    x: rand() * w,
    y: rand() * h,
    vx: (rand() - 0.5) * 0.24,
    vy: -0.05 - rand() * 0.16,
    radius: 0.7 + rand() * 2.1,
    alpha: 0.25 + rand() * 0.7,
    twinklePhase: rand() * Math.PI * 2,
    twinkleSpeed: 0.01 + rand() * 0.022,
  }));
}

function resolveParticleCount(width: number, reducedMotion: boolean): number {
  if (reducedMotion) return 30;

  return width < 768 ? 44 : 92;
}

function drawAmbientOrbs(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  orbA: RgbTriplet,
  orbB: RgbTriplet,
  starRgb: RgbTriplet,
): void {
  const maxDim = Math.max(w, h);
  const ax = w * (0.22 + Math.sin(time * 0.65) * 0.08);
  const ay = h * (0.22 + Math.cos(time * 0.45) * 0.07);
  const gA = ctx.createRadialGradient(ax, ay, 0, ax, ay, maxDim * 0.56);
  gA.addColorStop(
    0,
    `rgba(${Math.round(orbA[0])}, ${Math.round(orbA[1])}, ${Math.round(orbA[2])}, 0.28)`,
  );
  gA.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = gA;
  ctx.fillRect(0, 0, w, h);

  const bx = w * (0.8 + Math.cos(time * 0.55) * 0.08);
  const by = h * (0.78 + Math.sin(time * 0.4) * 0.07);
  const gB = ctx.createRadialGradient(bx, by, 0, bx, by, maxDim * 0.52);
  gB.addColorStop(
    0,
    `rgba(${Math.round(orbB[0])}, ${Math.round(orbB[1])}, ${Math.round(orbB[2])}, 0.25)`,
  );
  gB.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = gB;
  ctx.fillRect(0, 0, w, h);

  // Dual celestial astrolabe rings
  const sr = Math.round(starRgb[0]);
  const sg = Math.round(starRgb[1]);
  const sb = Math.round(starRgb[2]);
  ctx.save();
  ctx.strokeStyle = `rgba(${sr}, ${sg}, ${sb}, 0.07)`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(
    w * 0.5,
    h * 0.52,
    Math.min(w, h) * 0.58,
    Math.min(w, h) * 0.24,
    -0.22 + Math.sin(time * 0.22) * 0.05,
    0,
    Math.PI * 2,
  );
  ctx.stroke();

  ctx.setLineDash([4, 10]);
  ctx.strokeStyle = `rgba(${sr}, ${sg}, ${sb}, 0.08)`;
  ctx.beginPath();
  ctx.ellipse(
    w * 0.5,
    h * 0.5,
    Math.min(w, h) * 0.42,
    Math.min(w, h) * 0.42,
    time * 0.14,
    0,
    Math.PI * 2,
  );
  ctx.stroke();
  ctx.restore();
}

function drawConstellationsAndStars(
  ctx: CanvasRenderingContext2D,
  particles: StarParticle[],
  w: number,
  h: number,
  starRgb: RgbTriplet,
  reducedMotion: boolean,
): void {
  const r = Math.round(starRgb[0]);
  const g = Math.round(starRgb[1]);
  const b = Math.round(starRgb[2]);

  for (const p of particles) {
    if (!reducedMotion) {
      p.x += p.vx;
      p.y += p.vy;
      p.twinklePhase += p.twinkleSpeed;

      if (p.y < -8) p.y = h + 8;
      if (p.x < -8) {
        p.x = w + 8;
      } else if (p.x > w + 8) p.x = -8;
    }

    const twinkle = reducedMotion ? 0.65 : 0.4 + 0.6 * Math.sin(p.twinklePhase);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(p.alpha * twinkle).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine constellation filaments between nearby stars (skip on tiny screens for battery)
  if (w < 640) return;

  ctx.lineWidth = 0.7;
  const maxCheck = Math.min(particles.length, 46);

  for (let i = 0; i < maxCheck; i += 1) {
    const a = particles[i];

    for (let j = i + 1; j < maxCheck; j += 1) {
      const bStar = particles[j];
      const dx = a.x - bStar.x;
      const dy = a.y - bStar.y;
      const dSq = dx * dx + dy * dy;

      if (dSq < MAX_LINK_DIST_SQ) {
        const opacity = (1 - dSq / MAX_LINK_DIST_SQ) * 0.14;
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${opacity.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(bStar.x, bStar.y);
        ctx.stroke();
      }
    }
  }
}

function drawShootingStars(
  ctx: CanvasRenderingContext2D,
  meteors: ShootingStar[],
  starRgb: RgbTriplet,
): void {
  const r = Math.round(starRgb[0]);
  const g = Math.round(starRgb[1]);
  const b = Math.round(starRgb[2]);

  for (let i = meteors.length - 1; i >= 0; i -= 1) {
    const m = meteors[i];
    m.x += m.vx;
    m.y += m.vy;
    m.life += 1;
    const progress = m.life / m.maxLife;

    if (progress >= 1) {
      meteors.splice(i, 1);
      continue;
    }

    const alpha = Math.sin(progress * Math.PI) * 0.75;
    const tailX = m.x - m.vx * m.length;
    const tailY = m.y - m.vy * m.length;
    const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
    grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
    grad.addColorStop(
      0.35,
      `rgba(${r}, ${g}, ${b}, ${(alpha * 0.6).toFixed(3)})`,
    );
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(tailX, tailY);
    ctx.stroke();
  }
}

export function StarlightCanvas({
  sceneIndex,
  reducedMotion,
}: Readonly<StarlightCanvasProps>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef(sceneIndex);

  useEffect(() => {
    sceneRef.current = sceneIndex;
  }, [sceneIndex]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const particles = createParticles(
      resolveParticleCount(width, reducedMotion),
      width,
      height,
    );
    const meteors: ShootingStar[] = [];
    const meteorRng = createSeededRng(20_261_226);
    const initMood = SCENE_MOODS[sceneRef.current] ?? SCENE_MOODS[0];
    let orbA: RgbTriplet = [...initMood.orbA];
    let orbB: RgbTriplet = [...initMood.orbB];
    let starRgb: RgbTriplet = [...initMood.particle];
    let time = 0;
    let frame = 0;
    let rafId = 0;

    const drawFrame = () => {
      const mood = SCENE_MOODS[sceneRef.current] ?? SCENE_MOODS[0];
      const blend = reducedMotion ? 1 : 0.045;
      orbA = lerpRgb(orbA, mood.orbA, blend);
      orbB = lerpRgb(orbB, mood.orbB, blend);
      starRgb = lerpRgb(starRgb, mood.particle, blend);
      time += reducedMotion ? 0 : 0.007;
      frame += 1;

      if (!reducedMotion && frame % 280 === 120 && meteors.length < 2) {
        meteors.push({
          x: width * (0.2 + meteorRng() * 0.7),
          y: height * (0.04 + meteorRng() * 0.22),
          vx: -4.2 - meteorRng() * 2.2,
          vy: 2.3 + meteorRng() * 1.4,
          life: 0,
          maxLife: 62,
          length: 14,
        });
      }

      ctx.clearRect(0, 0, width, height);
      drawAmbientOrbs(ctx, width, height, time, orbA, orbB, starRgb);
      drawConstellationsAndStars(
        ctx,
        particles,
        width,
        height,
        starRgb,
        reducedMotion,
      );

      if (!reducedMotion) {
        drawShootingStars(ctx, meteors, starRgb);
        rafId = globalThis.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);

      if (rafId) globalThis.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  const activeMood = SCENE_MOODS[sceneIndex] ?? SCENE_MOODS[0];

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
      style={{
        background: `linear-gradient(155deg, ${activeMood.bgFrom} 0%, ${activeMood.bgTo} 100%)`,
        transition: "background 900ms cubic-bezier(0.23, 1, 0.32, 1)",
      }}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 44%, transparent 22%, rgba(2, 6, 17, 0.56) 100%)",
        }}
      />
    </div>
  );
}
