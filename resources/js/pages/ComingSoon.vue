<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue';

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
}

const TARGET_DATE = new Date('2027-03-02T00:00:00+02:00').getTime();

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
const specularLightRef = ref<SVGFEDistantLightElement | null>(null);
const glassClipRectRef = ref<SVGRectElement | null>(null);
const glassRimOuterRef = ref<SVGRectElement | null>(null);
const glassRimInnerRef = ref<SVGRectElement | null>(null);
const glassOccluderRectRef = ref<SVGRectElement | null>(null);
const glassRefractFilterRef = ref<SVGFilterElement | null>(null);
const glassRimFilterRef = ref<SVGFilterElement | null>(null);
const glassInteriorScaleRef = ref<SVGGElement | null>(null);
const glassRimScaleRef = ref<SVGGElement | null>(null);
const countdownGlassRef = ref<HTMLElement | null>(null);

let countdownTimer: number | null = null;
let rafId: number | null = null;
let resizeObserver: ResizeObserver | null = null;
let cleanupEvents: (() => void) | null = null;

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

onMounted(() => {
  updateCountdown();
  countdownTimer = window.setInterval(updateCountdown, 1000);

  const stageSvg = stageSvgRef.value;
  const glassEl = countdownGlassRef.value;
  if (!stageSvg) return;

  const UNIT_SCALE = 1000;
  let viewWidth = window.innerWidth || 1280;
  let viewHeight = window.innerHeight || 720;

  const blobs: BlobRuntime[] = blobConfigs.map((cfg, idx) => {
    const isSmall = cfg.baseRadius < 0.10;
    return {
      ...cfg,
      radius: cfg.baseRadius,
      isSmall,
      ejectCooldown: isSmall ? 0.8 + (idx % 6) * 0.85 : 0,
      escapeTimer: 0,
    };
  });

  const pointer = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    active: false,
    strength: 0,
  };

  function updatePointerFromClient(clientX: number, clientY: number): void {
    const minDim = Math.max(1, Math.min(viewWidth, viewHeight));
    pointer.targetX = (clientX - viewWidth * 0.5) / minDim;
    pointer.targetY = (clientY - viewHeight * 0.5) / minDim;
    pointer.active = true;
  }

  const onPointerMove = (e: PointerEvent) => updatePointerFromClient(e.clientX, e.clientY);
  const onPointerLeave = () => {
    pointer.active = false;
  };
  const onTouchMove = (e: TouchEvent) => {
    if (e.touches.length > 0) {
      updatePointerFromClient(e.touches[0].clientX, e.touches[0].clientY);
    }
  };
  const onTouchEnd = () => {
    pointer.active = false;
  };

  function syncGlassToSvg(): void {
    if (!glassEl || !stageSvg) return;
    const svgRect = stageSvg.getBoundingClientRect();
    const glassRect = glassEl.getBoundingClientRect();
    if (svgRect.width <= 0 || svgRect.height <= 0 || glassRect.width <= 0 || glassRect.height <= 0) return;

    const vb = stageSvg.viewBox.baseVal;
    const scaleX = vb.width / svgRect.width;
    const scaleY = vb.height / svgRect.height;

    const x = vb.x + (glassRect.left - svgRect.left) * scaleX;
    const y = vb.y + (glassRect.top - svgRect.top) * scaleY;
    const w = glassRect.width * scaleX;
    const h = glassRect.height * scaleY;
    const rx = Math.min(w, h) * 0.5;

    for (const rect of [
      glassClipRectRef.value,
      glassRimOuterRef.value,
      glassRimInnerRef.value,
      glassOccluderRectRef.value,
    ]) {
      if (rect) {
        rect.setAttribute('x', x.toFixed(2));
        rect.setAttribute('y', y.toFixed(2));
        rect.setAttribute('width', w.toFixed(2));
        rect.setAttribute('height', h.toFixed(2));
        if (rect !== glassOccluderRectRef.value) {
          rect.setAttribute('rx', rx.toFixed(2));
          rect.setAttribute('ry', rx.toFixed(2));
        }
      }
    }

    const padX = Math.max(80, w * 0.35);
    const padY = Math.max(80, h * 0.6);
    for (const filter of [glassRefractFilterRef.value, glassRimFilterRef.value]) {
      if (filter) {
        filter.setAttribute('x', (x - padX).toFixed(2));
        filter.setAttribute('y', (y - padY).toFixed(2));
        filter.setAttribute('width', (w + padX * 2).toFixed(2));
        filter.setAttribute('height', (h + padY * 2).toFixed(2));
      }
    }

    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const interiorTransform = `translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) scale(1.06) translate(${(-cx).toFixed(2)}, ${(-cy).toFixed(2)})`;
    const rimTransform = `translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) scale(1.13) translate(${(-cx).toFixed(2)}, ${(-cy).toFixed(2)})`;

    glassInteriorScaleRef.value?.setAttribute('transform', interiorTransform);
    glassRimScaleRef.value?.setAttribute('transform', rimTransform);
  }

  function resizeStage(): void {
    viewWidth = window.innerWidth || 1280;
    viewHeight = window.innerHeight || 720;

    const minDim = Math.max(1, Math.min(viewWidth, viewHeight));
    const vbWidth = (viewWidth / minDim) * UNIT_SCALE;
    const vbHeight = (viewHeight / minDim) * UNIT_SCALE;

    stageSvg!.setAttribute('viewBox', `${(-vbWidth * 0.5).toFixed(2)} ${(-vbHeight * 0.5).toFixed(2)} ${vbWidth.toFixed(2)} ${vbHeight.toFixed(2)}`);
    syncGlassToSvg();
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerleave', onPointerLeave, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true });
  window.addEventListener('touchend', onTouchEnd, { passive: true });
  window.addEventListener('resize', resizeStage, { passive: true });

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => syncGlassToSvg());
    resizeObserver.observe(stageSvg);
    if (glassEl) resizeObserver.observe(glassEl);
  }

  cleanupEvents = () => {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('touchend', onTouchEnd);
    window.removeEventListener('resize', resizeStage);
  };

  function updatePhysics(time: number, dt: number): void {
    const clampedDt = Math.min(dt, 0.05);

    const ptrLerp = 1 - Math.exp(-9.0 * clampedDt);
    pointer.x += (pointer.targetX - pointer.x) * ptrLerp;
    pointer.y += (pointer.targetY - pointer.y) * ptrLerp;
    pointer.strength += ((pointer.active ? 1.0 : 0.0) - pointer.strength) * (1 - Math.exp(-3.5 * clampedDt));

    const ambientX = Math.cos(time * 0.28) * 340;
    const ambientY = Math.sin(time * 0.22) * 310 - 60;
    const cursorX = pointer.x * UNIT_SCALE;
    const cursorY = pointer.y * UNIT_SCALE;

    const lightX = ambientX + (cursorX - ambientX) * pointer.strength;
    const lightY = ambientY + (cursorY - ambientY) * pointer.strength;

    if (specularLightRef.value) {
      specularLightRef.value.setAttribute('x', lightX.toFixed(1));
      specularLightRef.value.setAttribute('y', lightY.toFixed(1));
    }

    if (glassEl) {
      const glareX = 50 + Math.max(-28, Math.min(28, (lightX / 340) * 28));
      const glareY = 18 + Math.max(-12, Math.min(18, (lightY / 310) * 14));
      glassEl.style.setProperty('--glare-x', `${glareX.toFixed(1)}%`);
      glassEl.style.setProperty('--glare-y', `${glareY.toFixed(1)}%`);
    }

    for (let i = 0; i < blobs.length; i++) {
      const b = blobs[i];
      b.radius = b.baseRadius * (1 + 0.06 * Math.sin(time * b.breathFreq + b.breathPhase));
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
        const attractRange = sumR * 1.85;
        const repelDist = sumR * (bothHero ? 1.14 : 0.98);

        if (dist < repelDist) {
          const overlap = (repelDist - dist) / repelDist;
          const push = (bothHero ? 0.32 + overlap * 0.80 : 0.24 + overlap * 0.62) * clampedDt;
          const glide = overlap * 0.16 * clampedDt;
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
              const burstSpeed = 0.44 + (small.id % 3) * 0.065;

              small.vx += launchX * burstSpeed;
              small.vy += launchY * burstSpeed;
              big.vx -= launchX * 0.04;
              big.vy -= launchY * 0.04;

              small.escapeTimer = 1.9 + (small.id % 3) * 0.35;
              small.ejectCooldown = 4.6 + (small.id % 4) * 1.15;
            }
          }
        } else if (dist < attractRange && !(a.escapeTimer > 0 && b.escapeTimer > 0)) {
          const t = 1 - (dist - repelDist) / (attractRange - repelDist);
          const pullBase = bothHero ? 0.065 : oneSmall ? 0.14 : 0.11;
          const pull = t * t * pullBase * clampedDt;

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

      const wanderX = Math.cos(time * ((escaping ? 0.42 : 0.55) + i * 0.09) + b.breathPhase) * (escaping ? 0.032 : b.isSmall ? 0.145 : 0.095);
      const wanderY = Math.sin(time * ((escaping ? 0.38 : 0.48) + i * 0.08) + b.breathPhase * 1.3) * (escaping ? 0.032 : b.isSmall ? 0.145 : 0.095);

      const centerPull = escaping ? 0.008 : b.isSmall ? 0.055 : 0.082;
      b.vx += (wanderX - b.x * centerPull) * b.mobility * clampedDt;
      b.vy += (wanderY - b.y * centerPull) * b.mobility * clampedDt;

      const damping = Math.exp(-(escaping ? 0.55 : 1.35) * clampedDt);
      b.vx *= damping;
      b.vy *= damping;

      const speed = Math.hypot(b.vx, b.vy);
      const maxSpeed = escaping ? 0.58 : b.isSmall ? 0.34 : 0.22;
      if (speed > maxSpeed) {
        const scale = maxSpeed / speed;
        b.vx *= scale;
        b.vy *= scale;
      }

      b.x += b.vx * clampedDt;
      b.y += b.vy * clampedDt;

      const margin = b.radius * 0.65;
      const limitX = Math.max(0.22, aspectX * 0.5 - margin);
      const limitY = Math.max(0.22, aspectY * 0.5 - margin);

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
    }
  }

  function renderBlobs(): void {
    for (let i = 0; i < blobs.length; i++) {
      const b = blobs[i];
      const cx = b.x * UNIT_SCALE;
      const cy = b.y * UNIT_SCALE;
      const r = b.radius * UNIT_SCALE;

      const speed = Math.hypot(b.vx, b.vy);
      const stretch = Math.min(b.isSmall ? 0.24 : 0.14, speed * (b.isSmall ? 0.52 : 0.45));
      const angleDeg = speed > 0.002 ? (Math.atan2(b.vy, b.vx) * 180) / Math.PI : 0;

      const scaleX = 1 + stretch;
      const scaleY = 1 / Math.sqrt(scaleX);
      const transform = `translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) rotate(${angleDeg.toFixed(2)}) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`;

      const blobEl = blobEls.get(b.id);
      if (blobEl) {
        blobEl.setAttribute('rx', r.toFixed(2));
        blobEl.setAttribute('ry', r.toFixed(2));
        blobEl.setAttribute('transform', transform);
      }

      const auraEl = auraEls.get(b.id);
      if (auraEl) {
        auraEl.setAttribute('rx', (r * 1.15).toFixed(2));
        auraEl.setAttribute('ry', (r * 1.15).toFixed(2));
        auraEl.setAttribute('transform', transform);
      }
    }
  }

  resizeStage();
  renderBlobs();

  let lastTime = performance.now();
  const startTime = lastTime;

  function tick(now: number): void {
    const dt = (now - lastTime) / 1000;
    const elapsed = (now - startTime) / 1000;
    lastTime = now;

    updatePhysics(elapsed, dt);
    renderBlobs();

    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);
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
        <filter id="ambient-aura" filterUnits="userSpaceOnUse" x="-2500" y="-2500" width="5000" height="5000">
          <feGaussianBlur stdDeviation="82" />
        </filter>

        <filter
          id="liquid-goo"
          filterUnits="userSpaceOnUse"
          x="-2500"
          y="-2500"
          width="5000"
          height="5000"
        >
          <feGaussianBlur in="SourceGraphic" stdDeviation="28" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0
                    0 1 0 0 0
                    0 0 1 0 0
                    0 0 0 25 -9.2"
            result="goo"
          />
          <feSpecularLighting
            in="blur"
            surfaceScale="5.5"
            specularConstant="0.58"
            specularExponent="22"
            lighting-color="#F4F5F7"
            result="specOut"
          >
            <fePointLight ref="specularLightRef" x="-320" y="-240" z="290" />
          </feSpecularLighting>
          <feComposite in="specOut" in2="goo" operator="in" result="specClipped" />
          <feBlend in="specClipped" in2="goo" mode="screen" />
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

        <!-- Optical glass pill clip & rim mask -->
        <clipPath id="glass-pill-clip" clipPathUnits="userSpaceOnUse">
          <rect ref="glassClipRectRef" x="-200" y="60" width="400" height="120" rx="22" ry="22" />
        </clipPath>

        <mask id="glass-rim-mask" maskUnits="userSpaceOnUse" x="-1500" y="-1500" width="3000" height="3000">
          <rect x="-1500" y="-1500" width="3000" height="3000" fill="#000000" />
          <rect
            ref="glassRimOuterRef"
            x="-200"
            y="60"
            width="400"
            height="120"
            rx="22"
            ry="22"
            fill="none"
            stroke="#FFFFFF"
            stroke-opacity="0.52"
            stroke-width="26"
          />
          <rect
            ref="glassRimInnerRef"
            x="-200"
            y="60"
            width="400"
            height="120"
            rx="22"
            ry="22"
            fill="none"
            stroke="#FFFFFF"
            stroke-opacity="0.95"
            stroke-width="10"
          />
        </mask>

        <!-- Optical interior refraction -->
        <filter
          id="glass-refract"
          ref="glassRefractFilterRef"
          filterUnits="userSpaceOnUse"
          x="-320"
          y="-60"
          width="640"
          height="360"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.0042 0.0074"
            numOctaves="2"
            seed="11"
            result="glassCurve"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="glassCurve"
            scale="44"
            xChannelSelector="R"
            yChannelSelector="G"
            result="bent"
          />
          <feGaussianBlur in="bent" stdDeviation="9" result="frosted" />
          <feColorMatrix in="frosted" type="saturate" values="1.26" />
        </filter>

        <!-- Beveled rim refraction + subtle prism dispersion -->
        <filter
          id="glass-rim-refract"
          ref="glassRimFilterRef"
          filterUnits="userSpaceOnUse"
          x="-320"
          y="-60"
          width="640"
          height="360"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.006 0.01"
            numOctaves="2"
            seed="19"
            result="rimCurve"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="rimCurve"
            scale="62"
            xChannelSelector="R"
            yChannelSelector="G"
            result="rimBent"
          />
          <feGaussianBlur in="rimBent" stdDeviation="3.2" result="rimSoft" />

          <feOffset in="rimSoft" dx="-3.6" dy="-1.6" result="rShift" />
          <feColorMatrix
            in="rShift"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="rChan"
          />
          <feColorMatrix
            in="rimSoft"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="gChan"
          />
          <feOffset in="rimSoft" dx="3.6" dy="1.6" result="bShift" />
          <feColorMatrix
            in="bShift"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="bChan"
          />
          <feBlend in="rChan" in2="gChan" mode="screen" result="rgChan" />
          <feBlend in="rgChan" in2="bChan" mode="screen" result="prism" />
          <feColorMatrix in="prism" type="saturate" values="1.34" />
        </filter>
      </defs>

      <!-- Layer 1: Ambient glow -->
      <g id="aura-layer" filter="url(#ambient-aura)">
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

      <!-- Layer 3: Optical glass refraction lens synced under the countdown -->
      <g clip-path="url(#glass-pill-clip)">
        <rect ref="glassOccluderRectRef" x="-200" y="60" width="400" height="120" fill="#000000" />
        <g filter="url(#glass-refract)">
          <g ref="glassInteriorScaleRef">
            <use href="#aura-layer" opacity="0.88" />
            <use href="#goo-layer" />
          </g>
        </g>
        <g mask="url(#glass-rim-mask)">
          <g filter="url(#glass-rim-refract)">
            <g ref="glassRimScaleRef">
              <use href="#goo-layer" />
            </g>
          </g>
        </g>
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
        ref="countdownGlassRef"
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
}

.liquid-stage {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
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
  --glare-x: 50%;
  --glare-y: 18%;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: clamp(10px, 2.4vw, 28px);
  padding: clamp(12px, 2vw, 20px) clamp(18px, 3.6vw, 40px);
  border-radius: 999px;
  background:
    radial-gradient(
      140% 120% at var(--glare-x) var(--glare-y),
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