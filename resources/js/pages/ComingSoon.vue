<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';

interface BlobConfig {
  id: number;
  baseRadius: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  mobility: number;
  breathFreq: number;
  breathPhase: number;
  fill: string;
  auraFill: string;
}

interface BlobRuntime extends BlobConfig {
  radius: number;
  isSmall: boolean;
  ejectCooldown: number;
  escapeTimer: number;
  visualAngleDeg: number;
  visualStretch: number;
}

const TARGET_DATE = new Date('2027-03-02T00:00:00+02:00').getTime();

const DEFAULT_TUNING = {
  gooBlur: 26,
  gooAlphaGain: 25,
  auraBlur: 72,
  auraOpacity: 1,
  sizeScale: 1,
  speedScale: 1,
  turnRate: 1.45,
};

const panelOpen = ref(false);
const tuning = reactive({ ...DEFAULT_TUNING });

function resetTuning(): void {
  Object.assign(tuning, DEFAULT_TUNING);
}

const countdown = reactive({
  days: '00',
  hours: '00',
  minutes: '00',
  seconds: '00',
});

const blobConfigs: BlobConfig[] = [
  { id: 0, baseRadius: 0.245, x: -0.15, y: -0.09, vx: 0, vy: 0, mobility: 0.85, breathFreq: 0.72, breathPhase: 0.2, fill: 'url(#grad-indigo)', auraFill: 'url(#aura-indigo)' },
  { id: 1, baseRadius: 0.225, x: 0.16, y: 0.11, vx: 0, vy: 0, mobility: 0.90, breathFreq: 0.84, breathPhase: 1.5, fill: 'url(#grad-rose)', auraFill: 'url(#aura-rose)' },
  { id: 2, baseRadius: 0.205, x: 0.14, y: -0.13, vx: 0, vy: 0, mobility: 0.95, breathFreq: 0.65, breathPhase: 2.8, fill: 'url(#grad-lilac)', auraFill: 'url(#aura-lilac)' },
  { id: 3, baseRadius: 0.195, x: -0.14, y: 0.14, vx: 0, vy: 0, mobility: 1.00, breathFreq: 0.91, breathPhase: 4.1, fill: 'url(#grad-prussian)', auraFill: 'url(#aura-prussian)' },
  { id: 4, baseRadius: 0.072, x: 0.02, y: -0.22, vx: 0, vy: 0, mobility: 1.38, breathFreq: 1.18, breathPhase: 0.9, fill: 'url(#grad-rose)', auraFill: 'url(#aura-rose)' },
  { id: 5, baseRadius: 0.064, x: -0.23, y: 0.03, vx: 0, vy: 0, mobility: 1.44, breathFreq: 1.32, breathPhase: 2.1, fill: 'url(#grad-lilac)', auraFill: 'url(#aura-lilac)' },
  { id: 6, baseRadius: 0.058, x: 0.23, y: -0.02, vx: 0, vy: 0, mobility: 1.48, breathFreq: 1.09, breathPhase: 3.4, fill: 'url(#grad-indigo)', auraFill: 'url(#aura-indigo)' },
  { id: 7, baseRadius: 0.052, x: 0.04, y: 0.23, vx: 0, vy: 0, mobility: 1.54, breathFreq: 1.41, breathPhase: 4.7, fill: 'url(#grad-rose)', auraFill: 'url(#aura-rose)' },
  { id: 8, baseRadius: 0.046, x: -0.12, y: -0.21, vx: 0, vy: 0, mobility: 1.60, breathFreq: 1.27, breathPhase: 5.3, fill: 'url(#grad-lilac)', auraFill: 'url(#aura-lilac)' },
  { id: 9, baseRadius: 0.042, x: 0.19, y: 0.16, vx: 0, vy: 0, mobility: 1.65, breathFreq: 1.52, breathPhase: 1.1, fill: 'url(#grad-indigo)', auraFill: 'url(#aura-indigo)' },
];

const auraEls = new Map<number, SVGEllipseElement>();
const blobEls = new Map<number, SVGEllipseElement>();

function setAuraEl(id: number, el: unknown): void {
  if (el instanceof SVGEllipseElement) {
    auraEls.set(id, el);
  } else {
    auraEls.delete(id);
  }
}

function setBlobEl(id: number, el: unknown): void {
  if (el instanceof SVGEllipseElement) {
    blobEls.set(id, el);
  } else {
    blobEls.delete(id);
  }
}

const stageSvgRef = ref<SVGSVGElement | null>(null);
const auraBlurRef = ref<SVGFEGaussianBlurElement | null>(null);
const gooBlurRef = ref<SVGFEGaussianBlurElement | null>(null);
const gooMatrixRef = ref<SVGFEColorMatrixElement | null>(null);

let countdownTimer: number | null = null;
let rafId: number | null = null;
let resizeObserver: ResizeObserver | null = null;
let cleanupEvents: (() => void) | null = null;

function syncFilterAttributes(): void {
  if (auraBlurRef.value) {
    auraBlurRef.value.setAttribute('stdDeviation', String(tuning.auraBlur));
  }
  if (gooBlurRef.value) {
    gooBlurRef.value.setAttribute('stdDeviation', String(tuning.gooBlur));
  }
  if (gooMatrixRef.value) {
    gooMatrixRef.value.setAttribute(
      'values',
      `1 0 0 0 0
       0 1 0 0 0
       0 0 1 0 0
       0 0 0 ${tuning.gooAlphaGain} -9.2`,
    );
  }
}

watch(
  () => [tuning.auraBlur, tuning.gooBlur, tuning.gooAlphaGain],
  syncFilterAttributes,
);

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function updateCountdown(): void {
  const diff = Math.max(0, TARGET_DATE - Date.now());
  const totalSeconds = Math.floor(diff / 1000);

  countdown.days = String(Math.floor(totalSeconds / 86400)).padStart(2, '0');
  countdown.hours = pad2(Math.floor((totalSeconds % 86400) / 3600));
  countdown.minutes = pad2(Math.floor((totalSeconds % 3600) / 60));
  countdown.seconds = pad2(totalSeconds % 60);
}

function shortestAngleDiffDeg(fromDeg: number, toDeg: number): number {
  return ((toDeg - fromDeg + 540) % 360) - 180;
}

onMounted(() => {
  syncFilterAttributes();
  updateCountdown();
  countdownTimer = window.setInterval(updateCountdown, 1000);

  const stageSvg = stageSvgRef.value;
  if (!stageSvg) return;

  const UNIT_SCALE = 1000;
  let viewWidth = window.innerWidth || 1280;
  let viewHeight = window.innerHeight || 720;

  const reducedMotionQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  let prefersReducedMotion = reducedMotionQuery?.matches ?? false;
  let isPageHidden = typeof document !== 'undefined' ? document.hidden : false;

  const blobs: BlobRuntime[] = blobConfigs.map((cfg, idx) => {
    const isSmall = cfg.baseRadius < 0.10;
    return {
      ...cfg,
      radius: cfg.baseRadius * tuning.sizeScale,
      isSmall,
      ejectCooldown: isSmall ? 0.8 + (idx % 6) * 0.85 : 0,
      escapeTimer: 0,
      visualAngleDeg: 0,
      visualStretch: 0,
    };
  });

  function resizeStage(): void {
    viewWidth = window.innerWidth || 1280;
    viewHeight = window.innerHeight || 720;

    const minDim = Math.max(1, Math.min(viewWidth, viewHeight));
    const vbWidth = (viewWidth / minDim) * UNIT_SCALE;
    const vbHeight = (viewHeight / minDim) * UNIT_SCALE;

    stageSvg!.setAttribute(
      'viewBox',
      `${(-vbWidth * 0.5).toFixed(2)} ${(-vbHeight * 0.5).toFixed(2)} ${vbWidth.toFixed(2)} ${vbHeight.toFixed(2)}`,
    );
  }

  let lastTime = performance.now();
  const startTime = lastTime;

  function stopLoop(): void {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function startLoop(): void {
    if (rafId !== null || isPageHidden || prefersReducedMotion) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  const onVisibilityChange = () => {
    isPageHidden = document.hidden;
    if (isPageHidden) {
      stopLoop();
    } else {
      startLoop();
    }
  };

  const onReducedMotionChange = (e: MediaQueryListEvent) => {
    prefersReducedMotion = e.matches;
    if (prefersReducedMotion) {
      stopLoop();
    } else {
      startLoop();
    }
  };

  window.addEventListener('resize', resizeStage, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  reducedMotionQuery?.addEventListener('change', onReducedMotionChange);

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => resizeStage());
    resizeObserver.observe(stageSvg);
  }

  cleanupEvents = () => {
    window.removeEventListener('resize', resizeStage);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    reducedMotionQuery?.removeEventListener('change', onReducedMotionChange);
  };

  function updatePhysics(time: number, dt: number): void {
    const clampedDt = Math.min(dt, 0.05);
    const speedMult = tuning.speedScale;
    const sizeMult = tuning.sizeScale;

    for (let i = 0; i < blobs.length; i++) {
      const b = blobs[i];
      const effectiveBase = b.baseRadius * sizeMult;
      b.radius =
        effectiveBase *
        (1 + 0.05 * Math.sin(time * speedMult * (b.isSmall ? b.breathFreq : b.breathFreq * 0.65) + b.breathPhase));
      if (b.ejectCooldown > 0) b.ejectCooldown = Math.max(0, b.ejectCooldown - clampedDt);
      if (b.escapeTimer > 0) b.escapeTimer = Math.max(0, b.escapeTimer - clampedDt);
    }

    for (let i = 0; i < blobs.length; i++) {
      const a = blobs[i];
      for (let j = i + 1; j < blobs.length; j++) {
        const b = blobs[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const nx = dx / dist;
        const ny = dy / dist;

        const bothHero = !a.isSmall && !b.isSmall;
        const oneSmall = a.isSmall !== b.isSmall;
        const sumR = a.radius + b.radius;
        const attractRange = sumR * (bothHero ? 2.1 : 1.85);
        const repelDist = sumR * (bothHero ? 0.68 : 0.94);

        if (dist < repelDist) {
          const overlap = (repelDist - dist) / repelDist;
          const push = (bothHero ? 0.07 + overlap * 0.16 : 0.22 + overlap * 0.58) * speedMult * clampedDt;
          const glide = overlap * (bothHero ? 0.06 : 0.16) * speedMult * clampedDt;
          const swirl = (i + j) % 2 === 0 ? 1 : -1;

          a.vx += (-nx * push - ny * glide * swirl) * a.mobility;
          a.vy += (-ny * push + nx * glide * swirl) * a.mobility;
          b.vx += (nx * push + ny * glide * swirl) * b.mobility;
          b.vy += (ny * push - nx * glide * swirl) * b.mobility;

          if (oneSmall && dist < sumR * 0.94) {
            const small = a.isSmall ? a : b;
            const big = a.isSmall ? b : a;
            if (small.ejectCooldown <= 0) {
              const outX = a.isSmall ? -nx : nx;
              const outY = a.isSmall ? -ny : ny;
              const angleOffset = Math.sin(time * 2.3 + small.id * 1.7) * 0.38;
              const cosA = Math.cos(angleOffset);
              const sinA = Math.sin(angleOffset);
              const launchX = outX * cosA - outY * sinA;
              const launchY = outX * sinA + outY * cosA;
              const burstSpeed = (0.44 + (small.id % 3) * 0.065) * speedMult;

              small.vx += launchX * burstSpeed;
              small.vy += launchY * burstSpeed;
              big.vx -= launchX * 0.02 * speedMult;
              big.vy -= launchY * 0.02 * speedMult;

              small.escapeTimer = 1.9 + (small.id % 3) * 0.35;
              small.ejectCooldown = 4.6 + (small.id % 4) * 1.15;
            }
          }
        } else if (dist < attractRange && !(a.escapeTimer > 0 && b.escapeTimer > 0)) {
          const t = 1 - (dist - repelDist) / (attractRange - repelDist);
          const pullBase = bothHero ? 0.08 : oneSmall ? 0.14 : 0.11;
          const pull = t * t * pullBase * speedMult * clampedDt;

          a.vx += nx * pull * a.mobility;
          a.vy += ny * pull * a.mobility;
          b.vx -= nx * pull * b.mobility;
          b.vy -= ny * pull * b.mobility;
        }
      }
    }

    const minDim = Math.max(1, Math.min(viewWidth, viewHeight));
    const aspectX = viewWidth / minDim;
    const aspectY = viewHeight / minDim;

    for (let i = 0; i < blobs.length; i++) {
      const b = blobs[i];
      const escaping = b.escapeTimer > 0;

      const wanderFreqX = b.isSmall
        ? ((escaping ? 0.42 : 0.55) + i * 0.09)
        : (0.22 + i * 0.035);
      const wanderFreqY = b.isSmall
        ? ((escaping ? 0.38 : 0.48) + i * 0.08)
        : (0.19 + i * 0.03);
      const wanderAmp = (escaping ? 0.032 : b.isSmall ? 0.15 : 0.048) * speedMult;

      const wanderX = Math.cos(time * wanderFreqX + b.breathPhase) * wanderAmp;
      const wanderY = Math.sin(time * wanderFreqY + b.breathPhase * 1.3) * wanderAmp;

      const centerPull = (escaping ? 0.008 : b.isSmall ? 0.045 : 0.036) * speedMult;
      b.vx += (wanderX - b.x * centerPull) * b.mobility * clampedDt;
      b.vy += (wanderY - b.y * centerPull) * b.mobility * clampedDt;

      const damping = Math.exp(-(escaping ? 0.55 : b.isSmall ? 1.35 : 1.85) * clampedDt);
      b.vx *= damping;
      b.vy *= damping;

      const speed = Math.hypot(b.vx, b.vy);
      const maxSpeed = (escaping ? 0.58 : b.isSmall ? 0.34 : 0.12) * Math.max(0.25, speedMult);
      if (speed > maxSpeed) {
        const scale = maxSpeed / speed;
        b.vx *= scale;
        b.vy *= scale;
      }

      b.x += b.vx * clampedDt;
      b.y += b.vy * clampedDt;

      const marginX = b.radius * 0.25;
      const marginY = b.radius * 0.25;
      const limitX = Math.max(0.28, aspectX * 0.56 - marginX);
      const limitY = Math.max(0.28, aspectY * 0.56 - marginY);

      if (b.x < -limitX) {
        b.x = -limitX;
        b.vx = Math.abs(b.vx) * 0.72;
      } else if (b.x > limitX) {
        b.x = limitX;
        b.vx = -Math.abs(b.vx) * 0.72;
      }

      if (b.y < -limitY) {
        b.y = -limitY;
        b.vy = Math.abs(b.vy) * 0.72;
      } else if (b.y > limitY) {
        b.y = limitY;
        b.vy = -Math.abs(b.vy) * 0.72;
      }

      const currentSpeed = Math.hypot(b.vx, b.vy);
      const minTurnSpeed = b.isSmall ? 0.004 : 0.018;
      const targetStretch = Math.min(
        b.isSmall ? 0.22 : 0.05,
        currentSpeed * (b.isSmall ? 0.48 : 0.35),
      );
      const stretchLerp = 1 - Math.exp(-(b.isSmall ? 8 : 3.5) * clampedDt);
      b.visualStretch += (targetStretch - b.visualStretch) * stretchLerp;

      if (currentSpeed > minTurnSpeed) {
        const targetAngleDeg = (Math.atan2(b.vy, b.vx) * 180) / Math.PI;
        const turnRate = b.isSmall ? 7.5 : tuning.turnRate;
        const angleLerp = 1 - Math.exp(-turnRate * clampedDt);
        b.visualAngleDeg += shortestAngleDiffDeg(b.visualAngleDeg, targetAngleDeg) * angleLerp;
      }
    }
  }

  function renderBlobs(): void {
    for (let i = 0; i < blobs.length; i++) {
      const b = blobs[i];
      const cx = b.x * UNIT_SCALE;
      const cy = b.y * UNIT_SCALE;
      const r = b.radius * UNIT_SCALE;

      const scaleX = 1 + b.visualStretch;
      const scaleY = 1 / Math.sqrt(scaleX);
      const transform = `translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${b.visualAngleDeg.toFixed(1)}) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
      const rStr = r.toFixed(1);
      const auraRStr = (r * 1.15).toFixed(1);

      const blobEl = blobEls.get(b.id);
      if (blobEl) {
        blobEl.setAttribute('rx', rStr);
        blobEl.setAttribute('ry', rStr);
        blobEl.setAttribute('transform', transform);
      }

      const auraEl = auraEls.get(b.id);
      if (auraEl) {
        auraEl.setAttribute('rx', auraRStr);
        auraEl.setAttribute('ry', auraRStr);
        auraEl.setAttribute('transform', transform);
      }
    }
  }

  resizeStage();
  renderBlobs();

  function tick(now: number): void {
    if (isPageHidden || prefersReducedMotion) {
      rafId = null;
      return;
    }

    const dt = (now - lastTime) / 1000;
    const elapsed = (now - startTime) / 1000;
    lastTime = now;

    updatePhysics(elapsed, dt);
    renderBlobs();

    rafId = requestAnimationFrame(tick);
  }

  startLoop();
});

onBeforeUnmount(() => {
  if (countdownTimer !== null) clearInterval(countdownTimer);
  if (rafId !== null) cancelAnimationFrame(rafId);
  if (resizeObserver) resizeObserver.disconnect();
  if (cleanupEvents) cleanupEvents();
});
</script>

<template>
  <Head title="JOBSHOP® — Coming Soon">
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
    <link
      href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&display=swap"
      rel="stylesheet"
    />
    <link href="https://api.fontshare.com/v2/css?f[]=switzer@400,500,600,700&display=swap" rel="stylesheet" />
  </Head>

  <div class="coming-soon-root">
    <svg
      ref="stageSvgRef"
      class="liquid-stage"
      viewBox="-500 -500 1000 1000"
      preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <filter id="ambient-aura" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur ref="auraBlurRef" stdDeviation="72" />
        </filter>

        <filter id="liquid-goo" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB">
          <feGaussianBlur ref="gooBlurRef" in="SourceGraphic" stdDeviation="26" result="blur" />
          <feColorMatrix
            ref="gooMatrixRef"
            in="blur"
            mode="matrix"
            values="1 0 0 0 0
                    0 1 0 0 0
                    0 0 1 0 0
                    0 0 0 25 -9.2"
          />
        </filter>

        <!-- Brand radial gradients -->
        <radialGradient id="grad-indigo" cx="38%" cy="35%" r="68%">
          <stop offset="0%" stop-color="#3E5BFF" stop-opacity="0.93" />
          <stop offset="52%" stop-color="#2342FF" stop-opacity="0.88" />
          <stop offset="100%" stop-color="#1429B8" stop-opacity="0.76" />
        </radialGradient>

        <radialGradient id="grad-rose" cx="38%" cy="35%" r="68%">
          <stop offset="0%" stop-color="#EB65A2" stop-opacity="0.93" />
          <stop offset="52%" stop-color="#D64788" stop-opacity="0.88" />
          <stop offset="100%" stop-color="#9A265D" stop-opacity="0.76" />
        </radialGradient>

        <radialGradient id="grad-prussian" cx="36%" cy="34%" r="70%">
          <stop offset="0%" stop-color="#2342FF" stop-opacity="0.91" />
          <stop offset="56%" stop-color="#17278C" stop-opacity="0.86" />
          <stop offset="100%" stop-color="#0F153A" stop-opacity="0.78" />
        </radialGradient>

        <radialGradient id="grad-lilac" cx="38%" cy="35%" r="68%">
          <stop offset="0%" stop-color="#9B7BD8" stop-opacity="0.92" />
          <stop offset="54%" stop-color="#7958B8" stop-opacity="0.86" />
          <stop offset="100%" stop-color="#4D3480" stop-opacity="0.76" />
        </radialGradient>

        <!-- Ambient aura gradients -->
        <radialGradient id="aura-indigo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#2342FF" stop-opacity="0.34" />
          <stop offset="100%" stop-color="#2342FF" stop-opacity="0" />
        </radialGradient>

        <radialGradient id="aura-rose" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#D64788" stop-opacity="0.32" />
          <stop offset="100%" stop-color="#D64788" stop-opacity="0" />
        </radialGradient>

        <radialGradient id="aura-prussian" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#2342FF" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#0F153A" stop-opacity="0" />
        </radialGradient>

        <radialGradient id="aura-lilac" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#7958B8" stop-opacity="0.30" />
          <stop offset="100%" stop-color="#7958B8" stop-opacity="0" />
        </radialGradient>
      </defs>

      <!-- Layer 1: Ambient glow -->
      <g id="aura-layer" filter="url(#ambient-aura)" :style="{ opacity: tuning.auraOpacity }">
        <ellipse
          v-for="cfg in blobConfigs"
          :key="'aura-' + cfg.id"
          :ref="(el) => setAuraEl(cfg.id, el)"
          :fill="cfg.auraFill"
        />
      </g>

      <!-- Layer 2: Merging liquid blobs -->
      <g id="goo-layer" filter="url(#liquid-goo)">
        <ellipse
          v-for="cfg in blobConfigs"
          :key="'blob-' + cfg.id"
          :ref="(el) => setBlobEl(cfg.id, el)"
          :fill="cfg.fill"
        />
      </g>
    </svg>

    <!-- Foreground Wordmark + Glassmorphism Countdown -->
    <main class="hero-overlay" aria-label="JOBSHOP Brand Title">
      <div class="wordmark-lockup">
        <h1 class="jobshop-wordmark">JOBSHOP</h1>
        <svg
          class="reg-mark"
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="Registered trademark"
        >
          <circle cx="18" cy="18" r="15.5" stroke="#F4F5F7" stroke-width="2.6" />
          <text
            x="18"
            y="23.5"
            text-anchor="middle"
            fill="#F4F5F7"
            font-family="Space Grotesk, sans-serif"
            font-weight="700"
            font-size="16.5"
          >R</text>
        </svg>
      </div>

      <section
        class="countdown-glass"
        aria-label="Countdown to March 2, 2027"
        role="timer"
      >
        <div class="countdown-unit">
          <span class="countdown-value">{{ countdown.days }}</span>
          <span class="countdown-label">Days</span>
        </div>

        <span class="countdown-divider" aria-hidden="true"></span>

        <div class="countdown-unit">
          <span class="countdown-value">{{ countdown.hours }}</span>
          <span class="countdown-label">Hours</span>
        </div>

        <span class="countdown-divider" aria-hidden="true"></span>

        <div class="countdown-unit">
          <span class="countdown-value">{{ countdown.minutes }}</span>
          <span class="countdown-label">Min</span>
        </div>

        <span class="countdown-divider" aria-hidden="true"></span>

        <div class="countdown-unit">
          <span class="countdown-value">{{ countdown.seconds }}</span>
          <span class="countdown-label">Sec</span>
        </div>
      </section>
    </main>

    <!-- Live Blob Tuner -->
    <aside class="tuner-wrap" aria-label="Blob property controls">
      <button
        type="button"
        class="tuner-toggle"
        :aria-expanded="panelOpen"
        @click="panelOpen = !panelOpen"
      >
        {{ panelOpen ? 'Hide Tuner' : 'Tune Blobs' }}
      </button>

      <div v-if="panelOpen" class="tuner-panel">
        <div class="tuner-header">
          <span class="tuner-title">Blob Tuner</span>
          <button type="button" class="tuner-reset" @click="resetTuning">Reset</button>
        </div>

        <label class="tuner-row">
          <span class="tuner-meta">
            <span>Goo Blur</span>
            <span>{{ tuning.gooBlur }}</span>
          </span>
          <input v-model.number="tuning.gooBlur" type="range" min="10" max="48" step="1" />
        </label>

        <label class="tuner-row">
          <span class="tuner-meta">
            <span>Goo Contrast</span>
            <span>{{ tuning.gooAlphaGain }}</span>
          </span>
          <input v-model.number="tuning.gooAlphaGain" type="range" min="14" max="40" step="0.5" />
        </label>

        <label class="tuner-row">
          <span class="tuner-meta">
            <span>Aura Blur</span>
            <span>{{ tuning.auraBlur }}</span>
          </span>
          <input v-model.number="tuning.auraBlur" type="range" min="25" max="130" step="2" />
        </label>

        <label class="tuner-row">
          <span class="tuner-meta">
            <span>Aura Opacity</span>
            <span>{{ tuning.auraOpacity.toFixed(2) }}</span>
          </span>
          <input v-model.number="tuning.auraOpacity" type="range" min="0" max="1.5" step="0.05" />
        </label>

        <label class="tuner-row">
          <span class="tuner-meta">
            <span>Blob Size</span>
            <span>{{ tuning.sizeScale.toFixed(2) }}x</span>
          </span>
          <input v-model.number="tuning.sizeScale" type="range" min="0.6" max="1.5" step="0.05" />
        </label>

        <label class="tuner-row">
          <span class="tuner-meta">
            <span>Drift Speed</span>
            <span>{{ tuning.speedScale.toFixed(2) }}x</span>
          </span>
          <input v-model.number="tuning.speedScale" type="range" min="0.2" max="2" step="0.05" />
        </label>

        <label class="tuner-row">
          <span class="tuner-meta">
            <span>Turn Smoothness</span>
            <span>{{ tuning.turnRate.toFixed(2) }}</span>
          </span>
          <input v-model.number="tuning.turnRate" type="range" min="0.3" max="4" step="0.05" />
        </label>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.coming-soon-root {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100dvh;
  background: #000000;
  overflow: hidden;
  display: grid;
  place-items: center;
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
  contain: strict;
}

.liquid-stage {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  transform: translateZ(0);
}

.hero-overlay {
  position: relative;
  z-index: 2;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: clamp(18px, 3vw, 34px);
  padding: 0 20px;
  max-width: 100%;
}

.wordmark-lockup {
  display: inline-flex;
  align-items: flex-start;
  max-width: 100%;
}

.jobshop-wordmark {
  margin: 0;
  font-family: 'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif;
  font-weight: 700;
  font-size: clamp(3.1rem, 11.5vw, 9.5rem);
  line-height: 0.92;
  letter-spacing: -0.04em;
  text-transform: uppercase;
  white-space: nowrap;
  color: rgba(255, 255, 255, 0.24);
  -webkit-text-stroke: 1.25px rgba(255, 255, 255, 0.52);
  text-shadow:
    0 1px 0 rgba(255, 255, 255, 0.22),
    0 10px 34px rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(10px) saturate(135%);
  -webkit-backdrop-filter: blur(10px) saturate(135%);
  border-radius: 12px;
  padding: 0.04em 0.06em;
}

.reg-mark {
  width: clamp(18px, 2.8vw, 38px);
  height: clamp(18px, 2.8vw, 38px);
  margin-left: 0.08em;
  margin-top: 0.08em;
  opacity: 0.78;
  flex-shrink: 0;
}

.countdown-glass {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: clamp(10px, 2.4vw, 28px);
  padding: clamp(12px, 2vw, 20px) clamp(18px, 3.6vw, 40px);
  border-radius: 999px;
  background:
    radial-gradient(
      140% 120% at 50% 18%,
      rgba(255, 255, 255, 0.16),
      rgba(255, 255, 255, 0.03) 55%,
      rgba(15, 21, 58, 0.14) 100%
    );
  backdrop-filter: blur(22px) saturate(145%);
  -webkit-backdrop-filter: blur(22px) saturate(145%);
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.28),
    inset 0 -1px 0 rgba(255, 255, 255, 0.06),
    0 16px 40px rgba(0, 0, 0, 0.42);
  font-family: 'Switzer', -apple-system, BlinkMacSystemFont, sans-serif;
  max-width: 100%;
}

.countdown-unit {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: clamp(38px, 6.5vw, 68px);
}

.countdown-value {
  font-family: 'Switzer', -apple-system, BlinkMacSystemFont, sans-serif;
  font-weight: 600;
  font-size: clamp(1.25rem, 3.4vw, 2.5rem);
  line-height: 1.05;
  letter-spacing: -0.03em;
  color: rgba(255, 255, 255, 0.94);
  font-variant-numeric: tabular-nums;
}

.countdown-label {
  font-family: 'Switzer', -apple-system, BlinkMacSystemFont, sans-serif;
  font-weight: 500;
  font-size: clamp(0.6rem, 1.05vw, 0.78rem);
  line-height: 1.2;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.56);
  margin-top: 3px;
}

.countdown-divider {
  width: 1px;
  height: clamp(22px, 3.5vw, 34px);
  background: linear-gradient(
    to bottom,
    rgba(255, 255, 255, 0),
    rgba(255, 255, 255, 0.22),
    rgba(255, 255, 255, 0)
  );
  flex-shrink: 0;
}

.tuner-wrap {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  font-family: 'Switzer', -apple-system, BlinkMacSystemFont, sans-serif;
}

.tuner-toggle {
  cursor: pointer;
  padding: 7px 12px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(12, 16, 36, 0.72);
  color: rgba(255, 255, 255, 0.88);
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.tuner-toggle:hover {
  border-color: rgba(255, 255, 255, 0.36);
  background: rgba(20, 26, 56, 0.84);
}

.tuner-panel {
  width: min(264px, calc(100vw - 32px));
  padding: 12px 14px;
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(10, 14, 30, 0.82);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  color: rgba(255, 255, 255, 0.9);
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
}

.tuner-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.tuner-title {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.7);
}

.tuner-reset {
  cursor: pointer;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.82);
  font-size: 0.7rem;
}

.tuner-reset:hover {
  background: rgba(255, 255, 255, 0.14);
}

.tuner-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  cursor: pointer;
}

.tuner-meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.72rem;
  color: rgba(255, 255, 255, 0.78);
  font-variant-numeric: tabular-nums;
}

.tuner-row input[type='range'] {
  width: 100%;
  accent-color: #3e5bff;
  cursor: pointer;
  margin: 0;
}

@media (max-width: 420px) {
  .countdown-glass {
    gap: 8px;
    padding: 11px 14px;
  }

  .countdown-unit {
    min-width: 34px;
  }
}
</style>