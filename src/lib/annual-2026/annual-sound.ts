"use client";

export const ANNUAL_BGM_SRC = "/audio/annual-2026-bgm.mp3";
export const ANNUAL_BGM_CREDIT =
  '背景音乐："Heartwarming" Kevin MacLeod (incompetech.com) · CC BY 4.0';

const TARGET_VOLUME = 0.42;
const FADE_IN_MS = 650;
const FADE_OUT_MS = 320;
const FADE_STEP_MS = 30;

let fadeTimer: ReturnType<typeof globalThis.setInterval> | null = null;

function clearFadeTimer(): void {
  if (fadeTimer !== null) {
    globalThis.clearInterval(fadeTimer);
    fadeTimer = null;
  }
}

export function fadeInBgm(
  audio: HTMLAudioElement,
  onBlocked?: () => void,
): void {
  clearFadeTimer();
  audio.volume = Math.min(audio.volume, 0.02);
  void audio.play().catch(() => {
    clearFadeTimer();
    onBlocked?.();
  });

  const steps = Math.max(1, Math.round(FADE_IN_MS / FADE_STEP_MS));
  const delta = (TARGET_VOLUME - audio.volume) / steps;
  let count = 0;

  fadeTimer = globalThis.setInterval(() => {
    count += 1;
    const nextVol = Math.min(TARGET_VOLUME, audio.volume + delta);
    audio.volume = nextVol;

    if (count >= steps || nextVol >= TARGET_VOLUME) {
      audio.volume = TARGET_VOLUME;
      clearFadeTimer();
    }
  }, FADE_STEP_MS);
}

export function fadeOutBgm(audio: HTMLAudioElement): void {
  clearFadeTimer();

  if (audio.paused) return;

  const startVol = audio.volume || TARGET_VOLUME;
  const steps = Math.max(1, Math.round(FADE_OUT_MS / FADE_STEP_MS));
  const delta = startVol / steps;
  let count = 0;

  fadeTimer = globalThis.setInterval(() => {
    count += 1;
    const nextVol = Math.max(0, audio.volume - delta);
    audio.volume = nextVol;

    if (count >= steps || nextVol <= 0.01) {
      audio.pause();
      audio.volume = 0;
      clearFadeTimer();
    }
  }, FADE_STEP_MS);
}

export function stopBgmImmediate(): void {
  clearFadeTimer();
}
