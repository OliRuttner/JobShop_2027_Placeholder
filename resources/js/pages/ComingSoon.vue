<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import BESTCJ_signature_white from '../../images/BEST_logomark.png';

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
    breathScale: number;
    isSmall: boolean;
    ejectCooldown: number;
    escapeTimer: number;
    visualAngleDeg: number;
    visualStretch: number;
}

const TARGET_DATE = new Date('2027-03-02T00:00:00+02:00').getTime();

const TEXT_OPACITY = 0.72;
const AURA_OPACITY = 1;
const SIZE_SCALE = 1.04;
const SPEED_SCALE = 1;
const TURN_RATE = 1.45;

const entered = ref(false);

const countdown = reactive({
    days: '00',
    hours: '00',
    minutes: '00',
    seconds: '00',
});

const blobConfigs: BlobConfig[] = [
    {
        id: 0,
        baseRadius: 0.245,
        x: -0.15,
        y: -0.09,
        vx: 0,
        vy: 0,
        mobility: 0.85,
        breathFreq: 0.72,
        breathPhase: 0.2,
        fill: 'url(#grad-indigo)',
        auraFill: 'url(#aura-indigo)',
    },
    {
        id: 1,
        baseRadius: 0.225,
        x: 0.16,
        y: 0.11,
        vx: 0,
        vy: 0,
        mobility: 0.9,
        breathFreq: 0.84,
        breathPhase: 1.5,
        fill: 'url(#grad-rose)',
        auraFill: 'url(#aura-rose)',
    },
    {
        id: 2,
        baseRadius: 0.205,
        x: 0.14,
        y: -0.13,
        vx: 0,
        vy: 0,
        mobility: 0.95,
        breathFreq: 0.65,
        breathPhase: 2.8,
        fill: 'url(#grad-lilac)',
        auraFill: 'url(#aura-lilac)',
    },
    {
        id: 3,
        baseRadius: 0.195,
        x: -0.14,
        y: 0.14,
        vx: 0,
        vy: 0,
        mobility: 1.0,
        breathFreq: 0.91,
        breathPhase: 4.1,
        fill: 'url(#grad-prussian)',
        auraFill: 'url(#aura-prussian)',
    },
    {
        id: 4,
        baseRadius: 0.072,
        x: 0.02,
        y: -0.22,
        vx: 0,
        vy: 0,
        mobility: 1.38,
        breathFreq: 1.18,
        breathPhase: 0.9,
        fill: 'url(#grad-rose)',
        auraFill: 'url(#aura-rose)',
    },
    {
        id: 5,
        baseRadius: 0.064,
        x: -0.23,
        y: 0.03,
        vx: 0,
        vy: 0,
        mobility: 1.44,
        breathFreq: 1.32,
        breathPhase: 2.1,
        fill: 'url(#grad-lilac)',
        auraFill: 'url(#aura-lilac)',
    },
    {
        id: 6,
        baseRadius: 0.058,
        x: 0.23,
        y: -0.02,
        vx: 0,
        vy: 0,
        mobility: 1.48,
        breathFreq: 1.09,
        breathPhase: 3.4,
        fill: 'url(#grad-indigo)',
        auraFill: 'url(#aura-indigo)',
    },
    {
        id: 7,
        baseRadius: 0.052,
        x: 0.04,
        y: 0.23,
        vx: 0,
        vy: 0,
        mobility: 1.54,
        breathFreq: 1.41,
        breathPhase: 4.7,
        fill: 'url(#grad-rose)',
        auraFill: 'url(#aura-rose)',
    },
    {
        id: 8,
        baseRadius: 0.046,
        x: -0.12,
        y: -0.21,
        vx: 0,
        vy: 0,
        mobility: 1.6,
        breathFreq: 1.27,
        breathPhase: 5.3,
        fill: 'url(#grad-lilac)',
        auraFill: 'url(#aura-lilac)',
    },
    {
        id: 9,
        baseRadius: 0.042,
        x: 0.19,
        y: 0.16,
        vx: 0,
        vy: 0,
        mobility: 1.65,
        breathFreq: 1.52,
        breathPhase: 1.1,
        fill: 'url(#grad-indigo)',
        auraFill: 'url(#aura-indigo)',
    },
];

// Only the 4 large hero blobs need ambient background auras
const heroAuraConfigs = blobConfigs.filter((cfg) => cfg.baseRadius >= 0.15);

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
const gooFilterRef = ref<SVGFilterElement | null>(null);
const wordmarkPlaceholderRef = ref<HTMLElement | null>(null);
const regPlaceholderRef = ref<HTMLElement | null>(null);

const wmLayout = reactive({
    ready: false,
    textX: 0,
    textY: -40,
    fontSize: 120,
    letterSpacing: -4.8,
    strokeWidth: 1.6,
    regCx: 260,
    regCy: -72,
    regR: 18,
    regFontSize: 18,
    regStrokeWidth: 1.5,
    boundsX: -360,
    boundsY: -140,
    boundsW: 720,
    boundsH: 200,
});

const textGlassFillOpacity = computed(() => 0.22 + TEXT_OPACITY * 0.78);
const textGlassGlareOpacity = computed(() => 0.25 + TEXT_OPACITY * 0.75);
const textSolidVeilOpacity = computed(() =>
    Math.max(0, (TEXT_OPACITY - 0.35) * 0.92),
);
const textRimOpacity = computed(() => 0.45 + TEXT_OPACITY * 0.55);

let countdownTimer: number | null = null;
let rafId: number | null = null;
let enterRaf1: number | null = null;
let enterRaf2: number | null = null;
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

function shortestAngleDiffDeg(fromDeg: number, toDeg: number): number {
    return ((toDeg - fromDeg + 540) % 360) - 180;
}

function triggerEntrance(): void {
    if (enterRaf1 !== null) cancelAnimationFrame(enterRaf1);
    if (enterRaf2 !== null) cancelAnimationFrame(enterRaf2);
    entered.value = false;
    enterRaf1 = requestAnimationFrame(() => {
        enterRaf2 = requestAnimationFrame(() => {
            entered.value = true;
        });
    });
}

onMounted(() => {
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
    let isPageHidden =
        typeof document !== 'undefined' ? document.hidden : false;

    const blobs: BlobRuntime[] = blobConfigs.map((cfg, idx) => {
        const isSmall = cfg.baseRadius < 0.1;
        return {
            ...cfg,
            radius: cfg.baseRadius * SIZE_SCALE,
            breathScale: 1,
            isSmall,
            ejectCooldown: isSmall ? 0.8 + (idx % 6) * 0.85 : 0,
            escapeTimer: 0,
            visualAngleDeg: 0,
            visualStretch: 0,
        };
    });

    // Set base ellipse radii once so the animation loop only updates GPU-composited transforms
    for (let i = 0; i < blobs.length; i++) {
        const b = blobs[i];
        const baseR = b.baseRadius * SIZE_SCALE * UNIT_SCALE;
        const rStr = baseR.toFixed(1);

        const blobEl = blobEls.get(b.id);
        if (blobEl) {
            blobEl.setAttribute('rx', rStr);
            blobEl.setAttribute('ry', rStr);
        }

        const auraEl = auraEls.get(b.id);
        if (auraEl) {
            const auraRStr = (baseR * 1.75).toFixed(1);
            auraEl.setAttribute('rx', auraRStr);
            auraEl.setAttribute('ry', auraRStr);
        }
    }

    function syncWordmarkLayout(): void {
        const textEl = wordmarkPlaceholderRef.value;
        const regEl = regPlaceholderRef.value;
        if (!textEl || !regEl) return;

        const minDim = Math.max(1, Math.min(viewWidth, viewHeight));
        const pxToSvg = UNIT_SCALE / minDim;

        const textRect = textEl.getBoundingClientRect();
        const regRect = regEl.getBoundingClientRect();
        if (textRect.width <= 0 || textRect.height <= 0) return;

        const computedStyle = window.getComputedStyle(textEl);
        const fontSizePx = parseFloat(computedStyle.fontSize) || 72;
        const letterSpacingPx =
            computedStyle.letterSpacing &&
            computedStyle.letterSpacing !== 'normal'
                ? parseFloat(computedStyle.letterSpacing)
                : -0.04 * fontSizePx;

        const textCenterX =
            (textRect.left + textRect.width * 0.5 - viewWidth * 0.5) * pxToSvg;
        const textCenterY =
            (textRect.top + textRect.height * 0.5 - viewHeight * 0.5) * pxToSvg;

        const regCenterX =
            (regRect.left + regRect.width * 0.5 - viewWidth * 0.5) * pxToSvg;
        const regCenterY =
            (regRect.top + regRect.height * 0.5 - viewHeight * 0.5) * pxToSvg;
        const regRadius = Math.max(6, regRect.width * 0.5 * pxToSvg);

        const minX = Math.min(textRect.left, regRect.left);
        const maxX = Math.max(textRect.right, regRect.right);
        const minY = Math.min(textRect.top, regRect.top);
        const maxY = Math.max(textRect.bottom, regRect.bottom);
        const pad = 24 * pxToSvg;

        wmLayout.textX = textCenterX;
        wmLayout.textY = textCenterY;
        wmLayout.fontSize = fontSizePx * pxToSvg;
        wmLayout.letterSpacing = letterSpacingPx * pxToSvg;
        wmLayout.strokeWidth = Math.max(1.1, 1.35 * pxToSvg);

        wmLayout.regCx = regCenterX;
        wmLayout.regCy = regCenterY;
        wmLayout.regR = regRadius;
        wmLayout.regFontSize = regRadius * 1.12;
        wmLayout.regStrokeWidth = Math.max(1.0, 1.25 * pxToSvg);

        wmLayout.boundsX = (minX - viewWidth * 0.5) * pxToSvg - pad;
        wmLayout.boundsY = (minY - viewHeight * 0.5) * pxToSvg - pad;
        wmLayout.boundsW = (maxX - minX) * pxToSvg + pad * 2;
        wmLayout.boundsH = (maxY - minY) * pxToSvg + pad * 2;
        wmLayout.ready = true;
    }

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

        // Lock filter region to the viewport once on resize so it never reallocates mid-animation
        if (gooFilterRef.value) {
            const filterPad = 36;
            gooFilterRef.value.setAttribute(
                'x',
                (-vbWidth * 0.5 - filterPad).toFixed(0),
            );
            gooFilterRef.value.setAttribute(
                'y',
                (-vbHeight * 0.5 - filterPad).toFixed(0),
            );
            gooFilterRef.value.setAttribute(
                'width',
                (vbWidth + filterPad * 2).toFixed(0),
            );
            gooFilterRef.value.setAttribute(
                'height',
                (vbHeight + filterPad * 2).toFixed(0),
            );
        }

        syncWordmarkLayout();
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
        if (wordmarkPlaceholderRef.value) {
            resizeObserver.observe(wordmarkPlaceholderRef.value);
        }
    }

    if (typeof document !== 'undefined' && 'fonts' in document) {
        document.fonts.ready.then(() => {
            syncWordmarkLayout();
        });
    }

    cleanupEvents = () => {
        window.removeEventListener('resize', resizeStage);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        reducedMotionQuery?.removeEventListener(
            'change',
            onReducedMotionChange,
        );
    };

    function updatePhysics(time: number, dt: number): void {
        const clampedDt = Math.min(dt, 0.05);
        const speedMult = SPEED_SCALE;
        const sizeMult = SIZE_SCALE;

        for (let i = 0; i < blobs.length; i++) {
            const b = blobs[i];
            const effectiveBase = b.baseRadius * sizeMult;
            b.breathScale =
                1 +
                0.05 *
                    Math.sin(
                        time *
                            speedMult *
                            (b.isSmall ? b.breathFreq : b.breathFreq * 0.65) +
                            b.breathPhase,
                    );
            b.radius = effectiveBase * b.breathScale;
            if (b.ejectCooldown > 0)
                b.ejectCooldown = Math.max(0, b.ejectCooldown - clampedDt);
            if (b.escapeTimer > 0)
                b.escapeTimer = Math.max(0, b.escapeTimer - clampedDt);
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
                    const push =
                        (bothHero
                            ? 0.07 + overlap * 0.16
                            : 0.22 + overlap * 0.58) *
                        speedMult *
                        clampedDt;
                    const glide =
                        overlap *
                        (bothHero ? 0.06 : 0.16) *
                        speedMult *
                        clampedDt;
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
                            const angleOffset =
                                Math.sin(time * 2.3 + small.id * 1.7) * 0.38;
                            const cosA = Math.cos(angleOffset);
                            const sinA = Math.sin(angleOffset);
                            const launchX = outX * cosA - outY * sinA;
                            const launchY = outX * sinA + outY * cosA;
                            const burstSpeed =
                                (0.44 + (small.id % 3) * 0.065) * speedMult;

                            small.vx += launchX * burstSpeed;
                            small.vy += launchY * burstSpeed;
                            big.vx -= launchX * 0.02 * speedMult;
                            big.vy -= launchY * 0.02 * speedMult;

                            small.escapeTimer = 1.9 + (small.id % 3) * 0.35;
                            small.ejectCooldown = 4.6 + (small.id % 4) * 1.15;
                        }
                    }
                } else if (
                    dist < attractRange &&
                    !(a.escapeTimer > 0 && b.escapeTimer > 0)
                ) {
                    const t =
                        1 - (dist - repelDist) / (attractRange - repelDist);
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
                ? (escaping ? 0.42 : 0.55) + i * 0.09
                : 0.22 + i * 0.035;
            const wanderFreqY = b.isSmall
                ? (escaping ? 0.38 : 0.48) + i * 0.08
                : 0.19 + i * 0.03;
            const wanderAmp =
                (escaping ? 0.032 : b.isSmall ? 0.15 : 0.048) * speedMult;

            const wanderX =
                Math.cos(time * wanderFreqX + b.breathPhase) * wanderAmp;
            const wanderY =
                Math.sin(time * wanderFreqY + b.breathPhase * 1.3) * wanderAmp;

            const centerPull =
                (escaping ? 0.008 : b.isSmall ? 0.045 : 0.036) * speedMult;
            b.vx += (wanderX - b.x * centerPull) * b.mobility * clampedDt;
            b.vy += (wanderY - b.y * centerPull) * b.mobility * clampedDt;

            const damping = Math.exp(
                -(escaping ? 0.55 : b.isSmall ? 1.35 : 1.85) * clampedDt,
            );
            b.vx *= damping;
            b.vy *= damping;

            const speed = Math.hypot(b.vx, b.vy);
            const maxSpeed =
                (escaping ? 0.58 : b.isSmall ? 0.34 : 0.12) *
                Math.max(0.25, speedMult);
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
            const stretchLerp =
                1 - Math.exp(-(b.isSmall ? 8 : 3.5) * clampedDt);
            b.visualStretch += (targetStretch - b.visualStretch) * stretchLerp;

            if (currentSpeed > minTurnSpeed) {
                const targetAngleDeg = (Math.atan2(b.vy, b.vx) * 180) / Math.PI;
                const turnRate = b.isSmall ? 7.5 : TURN_RATE;
                const angleLerp = 1 - Math.exp(-turnRate * clampedDt);
                b.visualAngleDeg +=
                    shortestAngleDiffDeg(b.visualAngleDeg, targetAngleDeg) *
                    angleLerp;
            }
        }
    }

    function renderBlobs(): void {
        for (let i = 0; i < blobs.length; i++) {
            const b = blobs[i];
            const cx = b.x * UNIT_SCALE;
            const cy = b.y * UNIT_SCALE;

            const stretchRatio = 1 + b.visualStretch;
            const scaleX = b.breathScale * stretchRatio;
            const scaleY = b.breathScale / Math.sqrt(stretchRatio);
            const transform = `translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${b.visualAngleDeg.toFixed(1)}) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;

            const blobEl = blobEls.get(b.id);
            if (blobEl) {
                blobEl.setAttribute('transform', transform);
            }

            const auraEl = auraEls.get(b.id);
            if (auraEl) {
                auraEl.setAttribute('transform', transform);
            }
        }
    }

    resizeStage();
    renderBlobs();
    triggerEntrance();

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
    if (enterRaf1 !== null) cancelAnimationFrame(enterRaf1);
    if (enterRaf2 !== null) cancelAnimationFrame(enterRaf2);
    if (resizeObserver) resizeObserver.disconnect();
    if (cleanupEvents) cleanupEvents();
});
</script>

<template>
    <Head title="JobShop® - Coming soon">
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
            rel="preconnect"
            href="https://fonts.gstatic.com"
            crossorigin="anonymous"
        />
        <link
            href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&display=swap"
            rel="stylesheet"
        />
        <link
            href="https://api.fontshare.com/v2/css?f[]=switzer@400,500,600,700&display=swap"
            rel="stylesheet"
        />
    </Head>

    <div class="coming-soon-root" :class="{ 'is-entered': entered }">
        <!-- Top Navbar -->
        <header class="top-navbar" aria-label="Primary navigation">
            <a
                href="https://bestcj.ro"
                target="_blank"
                rel="noopener noreferrer"
                class="brand-pill"
                aria-label="BEST Cluj-Napoca"
            >
                <img
                    :src="BESTCJ_signature_white"
                    alt="BEST Cluj-Napoca"
                    class="brand-logo"
                />
            </a>
        </header>

        <!-- Liquid Blob + Liquid Glass Wordmark SVG Stage -->
        <svg
            ref="stageSvgRef"
            class="liquid-stage"
            viewBox="-500 -500 1000 1000"
            preserveAspectRatio="xMidYMid slice"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <defs>
                <filter
                    id="liquid-goo"
                    ref="gooFilterRef"
                    filterUnits="userSpaceOnUse"
                    x="-536"
                    y="-536"
                    width="1072"
                    height="1072"
                    color-interpolation-filters="sRGB"
                >
                    <feGaussianBlur
                        in="SourceGraphic"
                        stdDeviation="11.5"
                        result="blur"
                    />
                    <feColorMatrix
                        in="blur"
                        mode="matrix"
                        values="1 0 0 0 0
                    0 1 0 0 0
                    0 0 1 0 0
                    0 0 0 18 -6.6"
                    />
                </filter>

                <!-- Liquid glass wordmark clip path (letterforms + circular ® disc) -->
                <clipPath id="wordmark-clip">
                    <text
                        :x="wmLayout.textX"
                        :y="wmLayout.textY"
                        text-anchor="middle"
                        dominant-baseline="central"
                        font-family="'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif"
                        font-weight="700"
                        :font-size="wmLayout.fontSize"
                        :letter-spacing="wmLayout.letterSpacing"
                    >
                        JOBSHOP
                    </text>
                    <circle
                        :cx="wmLayout.regCx"
                        :cy="wmLayout.regCy"
                        :r="wmLayout.regR"
                    />
                </clipPath>

                <!-- Liquid glass wordmark sheen, overhead glare, and bevel rim -->
                <linearGradient
                    id="wm-glass-fill"
                    x1="0%"
                    y1="0%"
                    x2="0%"
                    y2="100%"
                >
                    <stop
                        offset="0%"
                        stop-color="#FFFFFF"
                        stop-opacity="0.62"
                    />
                    <stop
                        offset="46%"
                        stop-color="#EEF2FF"
                        stop-opacity="0.34"
                    />
                    <stop
                        offset="100%"
                        stop-color="#C9D4FF"
                        stop-opacity="0.40"
                    />
                </linearGradient>

                <radialGradient id="wm-glass-glare" cx="50%" cy="14%" r="76%">
                    <stop
                        offset="0%"
                        stop-color="#FFFFFF"
                        stop-opacity="0.64"
                    />
                    <stop
                        offset="52%"
                        stop-color="#FFFFFF"
                        stop-opacity="0.18"
                    />
                    <stop
                        offset="100%"
                        stop-color="#0F153A"
                        stop-opacity="0.14"
                    />
                </radialGradient>

                <linearGradient
                    id="wm-rim-grad"
                    x1="0%"
                    y1="0%"
                    x2="0%"
                    y2="100%"
                >
                    <stop
                        offset="0%"
                        stop-color="#FFFFFF"
                        stop-opacity="0.92"
                    />
                    <stop
                        offset="50%"
                        stop-color="#FFFFFF"
                        stop-opacity="0.46"
                    />
                    <stop
                        offset="100%"
                        stop-color="#FFFFFF"
                        stop-opacity="0.72"
                    />
                </linearGradient>

                <!-- Brand radial gradients -->
                <radialGradient id="grad-indigo" cx="38%" cy="35%" r="68%">
                    <stop
                        offset="0%"
                        stop-color="#3E5BFF"
                        stop-opacity="0.93"
                    />
                    <stop
                        offset="52%"
                        stop-color="#2342FF"
                        stop-opacity="0.88"
                    />
                    <stop
                        offset="100%"
                        stop-color="#1429B8"
                        stop-opacity="0.76"
                    />
                </radialGradient>

                <radialGradient id="grad-rose" cx="38%" cy="35%" r="68%">
                    <stop
                        offset="0%"
                        stop-color="#EB65A2"
                        stop-opacity="0.93"
                    />
                    <stop
                        offset="52%"
                        stop-color="#D64788"
                        stop-opacity="0.88"
                    />
                    <stop
                        offset="100%"
                        stop-color="#9A265D"
                        stop-opacity="0.76"
                    />
                </radialGradient>

                <radialGradient id="grad-prussian" cx="36%" cy="34%" r="70%">
                    <stop
                        offset="0%"
                        stop-color="#2342FF"
                        stop-opacity="0.91"
                    />
                    <stop
                        offset="56%"
                        stop-color="#17278C"
                        stop-opacity="0.86"
                    />
                    <stop
                        offset="100%"
                        stop-color="#0F153A"
                        stop-opacity="0.78"
                    />
                </radialGradient>

                <radialGradient id="grad-lilac" cx="38%" cy="35%" r="68%">
                    <stop
                        offset="0%"
                        stop-color="#9B7BD8"
                        stop-opacity="0.92"
                    />
                    <stop
                        offset="54%"
                        stop-color="#7958B8"
                        stop-opacity="0.86"
                    />
                    <stop
                        offset="100%"
                        stop-color="#4D3480"
                        stop-opacity="0.76"
                    />
                </radialGradient>

                <!-- Multi-stop soft ambient aura gradients (no Gaussian blur filter needed) -->
                <radialGradient id="aura-indigo" cx="50%" cy="50%" r="50%">
                    <stop
                        offset="0%"
                        stop-color="#2342FF"
                        stop-opacity="0.28"
                    />
                    <stop
                        offset="45%"
                        stop-color="#2342FF"
                        stop-opacity="0.13"
                    />
                    <stop
                        offset="78%"
                        stop-color="#1429B8"
                        stop-opacity="0.03"
                    />
                    <stop offset="100%" stop-color="#2342FF" stop-opacity="0" />
                </radialGradient>

                <radialGradient id="aura-rose" cx="50%" cy="50%" r="50%">
                    <stop
                        offset="0%"
                        stop-color="#D64788"
                        stop-opacity="0.26"
                    />
                    <stop
                        offset="45%"
                        stop-color="#D64788"
                        stop-opacity="0.12"
                    />
                    <stop
                        offset="78%"
                        stop-color="#9A265D"
                        stop-opacity="0.03"
                    />
                    <stop offset="100%" stop-color="#D64788" stop-opacity="0" />
                </radialGradient>

                <radialGradient id="aura-prussian" cx="50%" cy="50%" r="50%">
                    <stop
                        offset="0%"
                        stop-color="#2342FF"
                        stop-opacity="0.18"
                    />
                    <stop
                        offset="45%"
                        stop-color="#17278C"
                        stop-opacity="0.08"
                    />
                    <stop
                        offset="78%"
                        stop-color="#0F153A"
                        stop-opacity="0.02"
                    />
                    <stop offset="100%" stop-color="#0F153A" stop-opacity="0" />
                </radialGradient>

                <radialGradient id="aura-lilac" cx="50%" cy="50%" r="50%">
                    <stop
                        offset="0%"
                        stop-color="#7958B8"
                        stop-opacity="0.25"
                    />
                    <stop
                        offset="45%"
                        stop-color="#7958B8"
                        stop-opacity="0.11"
                    />
                    <stop
                        offset="78%"
                        stop-color="#4D3480"
                        stop-opacity="0.03"
                    />
                    <stop offset="100%" stop-color="#7958B8" stop-opacity="0" />
                </radialGradient>
            </defs>

            <!-- Layer 1: Ambient glow (hero blobs only) -->
            <g id="aura-layer" :style="{ opacity: AURA_OPACITY }">
                <ellipse
                    v-for="cfg in heroAuraConfigs"
                    :key="'aura-' + cfg.id"
                    :ref="(el) => setAuraEl(cfg.id, el)"
                    :fill="cfg.auraFill"
                />
            </g>

            <!-- Layer 2: Merging liquid blobs -->
            <g
                id="goo-layer"
                filter="url(#liquid-goo)"
                shape-rendering="optimizeSpeed"
            >
                <ellipse
                    v-for="cfg in blobConfigs"
                    :key="'blob-' + cfg.id"
                    :ref="(el) => setBlobEl(cfg.id, el)"
                    :fill="cfg.fill"
                />
            </g>

            <!-- Layer 3: Liquid glass JOBSHOP® wordmark & circular ® disc -->
            <g
                v-show="wmLayout.ready"
                class="svg-wordmark-group"
                :class="{ 'is-visible': entered && wmLayout.ready }"
            >
                <g clip-path="url(#wordmark-clip)">
                    <rect
                        :x="wmLayout.boundsX"
                        :y="wmLayout.boundsY"
                        :width="wmLayout.boundsW"
                        :height="wmLayout.boundsH"
                        fill="url(#wm-glass-fill)"
                        :opacity="textGlassFillOpacity"
                    />
                    <rect
                        :x="wmLayout.boundsX"
                        :y="wmLayout.boundsY"
                        :width="wmLayout.boundsW"
                        :height="wmLayout.boundsH"
                        fill="url(#wm-glass-glare)"
                        :opacity="textGlassGlareOpacity"
                    />
                    <rect
                        :x="wmLayout.boundsX"
                        :y="wmLayout.boundsY"
                        :width="wmLayout.boundsW"
                        :height="wmLayout.boundsH"
                        fill="#FFFFFF"
                        :opacity="textSolidVeilOpacity"
                    />
                </g>

                <!-- Crisp glass bevel rims + R glyph -->
                <text
                    :x="wmLayout.textX"
                    :y="wmLayout.textY"
                    text-anchor="middle"
                    dominant-baseline="central"
                    font-family="'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif"
                    font-weight="700"
                    :font-size="wmLayout.fontSize"
                    :letter-spacing="wmLayout.letterSpacing"
                    fill="none"
                    stroke="url(#wm-rim-grad)"
                    :stroke-width="wmLayout.strokeWidth"
                    :opacity="textRimOpacity"
                >
                    JOBSHOP
                </text>

                <circle
                    :cx="wmLayout.regCx"
                    :cy="wmLayout.regCy"
                    :r="wmLayout.regR"
                    fill="none"
                    stroke="url(#wm-rim-grad)"
                    :stroke-width="wmLayout.regStrokeWidth"
                    :opacity="textRimOpacity"
                />

                <text
                    :x="wmLayout.regCx"
                    :y="wmLayout.regCy"
                    text-anchor="middle"
                    dominant-baseline="central"
                    font-family="'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif"
                    font-weight="700"
                    :font-size="wmLayout.regFontSize"
                    fill="#FFFFFF"
                    :opacity="0.72 + TEXT_OPACITY * 0.28"
                >
                    R
                </text>
            </g>
        </svg>

        <!-- Foreground Semantic Layout + Glassmorphism Countdown -->
        <main class="hero-overlay" aria-label="JOBSHOP Brand Title">
            <div class="wordmark-lockup">
                <h1 ref="wordmarkPlaceholderRef" class="jobshop-wordmark-sizer">
                    JOBSHOP<span class="sr-only">®</span>
                </h1>
                <span
                    ref="regPlaceholderRef"
                    class="reg-mark-sizer"
                    aria-hidden="true"
                ></span>
            </div>

            <section
                class="countdown-glass"
                aria-label="Countdown to March 2, 2027"
                role="timer"
            >
                <div class="countdown-unit" style="--unit-index: 0">
                    <span class="countdown-value">{{ countdown.days }}</span>
                    <span class="countdown-label">Days</span>
                </div>

                <span class="countdown-divider" aria-hidden="true"></span>

                <div class="countdown-unit" style="--unit-index: 1">
                    <span class="countdown-value">{{ countdown.hours }}</span>
                    <span class="countdown-label">Hours</span>
                </div>

                <span class="countdown-divider" aria-hidden="true"></span>

                <div class="countdown-unit" style="--unit-index: 2">
                    <span class="countdown-value">{{ countdown.minutes }}</span>
                    <span class="countdown-label">Min</span>
                </div>

                <span class="countdown-divider" aria-hidden="true"></span>

                <div class="countdown-unit" style="--unit-index: 3">
                    <span class="countdown-value">{{ countdown.seconds }}</span>
                    <span class="countdown-label">Sec</span>
                </div>
            </section>
        </main>

        <!-- Bottom Social Bar -->
        <nav class="social-bar" aria-label="Social media links">
            <a
                href="https://www.instagram.com/best_clujnapoca"
                target="_blank"
                rel="noopener noreferrer"
                class="social-link"
                aria-label="Instagram"
            >
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                >
                    <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
                    <circle cx="12" cy="12" r="4.2" />
                    <circle
                        cx="17.5"
                        cy="6.5"
                        r="1"
                        fill="currentColor"
                        stroke="none"
                    />
                </svg>
            </a>

            <span class="social-divider" aria-hidden="true"></span>

            <a
                href="https://www.facebook.com/BESTcluj"
                target="_blank"
                rel="noopener noreferrer"
                class="social-link"
                aria-label="Facebook"
            >
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                >
                    <path
                        d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"
                    />
                </svg>
            </a>

            <span class="social-divider" aria-hidden="true"></span>

            <a
                href="https://www.linkedin.com/company/best-cluj-napoca/"
                target="_blank"
                rel="noopener noreferrer"
                class="social-link"
                aria-label="LinkedIn"
            >
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                >
                    <path
                        d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"
                    />
                    <rect x="2" y="9" width="4" height="12" />
                    <circle cx="4" cy="4" r="2" />
                </svg>
            </a>

            <span class="social-divider" aria-hidden="true"></span>

            <a
                href="https://www.tiktok.com/@best.clujnapoca"
                target="_blank"
                rel="noopener noreferrer"
                class="social-link"
                aria-label="TikTok"
            >
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                >
                    <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
                </svg>
            </a>
        </nav>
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

.sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
}

/* Top Navbar */
.top-navbar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 6;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: clamp(16px, 2.8vw, 28px) clamp(18px, 3.4vw, 36px);
    pointer-events: none;
    opacity: 0;
    transform: translateY(-10px);
    transition:
        opacity 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.1s,
        transform 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.1s;
}

.coming-soon-root.is-entered .top-navbar {
    opacity: 1;
    transform: translateY(0);
}

.brand-pill {
    pointer-events: auto;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 8px 16px;
    border-radius: 999px;
    background: radial-gradient(
        140% 120% at 50% 15%,
        rgba(255, 255, 255, 0.16),
        rgba(255, 255, 255, 0.03) 60%,
        rgba(15, 21, 58, 0.16) 100%
    );
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    border: 1px solid rgba(255, 255, 255, 0.18);
    box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.28),
        0 10px 26px rgba(0, 0, 0, 0.36);
    transition:
        border-color 0.2s ease,
        background-color 0.2s ease,
        transform 0.2s ease;
}

.brand-pill:hover,
.brand-pill:focus-visible {
    border-color: rgba(255, 255, 255, 0.34);
    transform: translateY(-1px);
    outline: none;
}

.brand-logo {
    display: block;
    height: clamp(20px, 6.5vw, 50px);
    width: auto;
    object-fit: contain;
}

/* Liquid Stage */
.liquid-stage {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
    opacity: 0;
    transform: scale(1.04) translateZ(0);
    transition:
        opacity 1.35s cubic-bezier(0.22, 1, 0.36, 1),
        transform 1.65s cubic-bezier(0.22, 1, 0.36, 1);
}

.coming-soon-root.is-entered .liquid-stage {
    opacity: 1;
    transform: scale(1) translateZ(0);
}

.svg-wordmark-group {
    opacity: 0;
    transform: translateY(16px);
    transition:
        opacity 0.95s cubic-bezier(0.22, 1, 0.36, 1) 0.16s,
        transform 0.95s cubic-bezier(0.22, 1, 0.36, 1) 0.16s;
}

.svg-wordmark-group.is-visible {
    opacity: 1;
    transform: translateY(0);
}

/* Foreground Layout */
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

/* Invisible semantic sizers that anchor the SVG liquid glass glyphs */
.jobshop-wordmark-sizer {
    margin: 0;
    font-family: 'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif;
    font-weight: 700;
    font-size: clamp(4rem, 15vw, 9.5rem);
    line-height: 0.92;
    letter-spacing: -0.04em;
    text-transform: uppercase;
    white-space: nowrap;
    opacity: 0;
    pointer-events: none;
}

.reg-mark-sizer {
    display: inline-block;
    width: clamp(20px, 2.9vw, 40px);
    height: clamp(20px, 2.9vw, 40px);
    margin-left: 0.12em;
    margin-top: 0.06em;
    flex-shrink: 0;
    opacity: 0;
    pointer-events: none;
}

/* Countdown Glass Pill */
.countdown-glass {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: clamp(10px, 2.4vw, 28px);
    padding: clamp(18px, 2vw, 26px) clamp(18px, 3.6vw, 40px);
    border-radius: 999px;
    background: radial-gradient(
        140% 120% at 50% 18%,
        rgba(255, 255, 255, 0.2),
        rgba(255, 255, 255, 0.05) 55%,
        rgba(15, 21, 58, 0.2) 100%
    );
    backdrop-filter: blur(7px);
    -webkit-backdrop-filter: blur(7px);
    border: 1px solid rgba(255, 255, 255, 0.18);
    box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.28),
        inset 0 -1px 0 rgba(255, 255, 255, 0.06),
        0 16px 40px rgba(0, 0, 0, 0.42);
    font-family: 'Switzer', -apple-system, BlinkMacSystemFont, sans-serif;
    max-width: 100%;
    opacity: 0;
    transform: translateY(18px) scale(0.97);
    transition:
        opacity 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.28s,
        transform 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.28s;
}

.coming-soon-root.is-entered .countdown-glass {
    opacity: 1;
    transform: translateY(0) scale(1);
}

.countdown-unit {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: clamp(38px, 6.5vw, 68px);
    opacity: 0;
    transform: translateY(8px);
    transition:
        opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1)
            calc(0.38s + var(--unit-index, 0) * 0.07s),
        transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)
            calc(0.38s + var(--unit-index, 0) * 0.07s);
}

.coming-soon-root.is-entered .countdown-unit {
    opacity: 1;
    transform: translateY(0);
}

.countdown-value {
    font-family: 'Switzer', -apple-system, BlinkMacSystemFont, sans-serif;
    font-weight: 600;
    font-size: clamp(1rem, 6vw, 2.5rem);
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

/* Bottom Social Bar */
.social-bar {
    position: fixed;
    left: 50%;
    bottom: clamp(16px, 3vh, 28px);
    z-index: 6;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
    border-radius: 999px;
    background: radial-gradient(
        140% 120% at 50% 15%,
        rgba(255, 255, 255, 0.15),
        rgba(255, 255, 255, 0.03) 60%,
        rgba(15, 21, 58, 0.16) 100%
    );
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    border: 1px solid rgba(255, 255, 255, 0.18);
    box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.26),
        0 12px 30px rgba(0, 0, 0, 0.4);
    opacity: 0;
    transform: translate(-50%, 14px);
    transition:
        opacity 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.44s,
        transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.44s;
}

.coming-soon-root.is-entered .social-bar {
    opacity: 1;
    transform: translate(-50%, 0);
}

.social-link {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: 999px;
    color: rgba(255, 255, 255, 0.8);
    transition:
        color 0.2s ease,
        background-color 0.2s ease,
        transform 0.2s ease;
}

.social-link svg {
    width: 17px;
    height: 17px;
}

.social-link:hover,
.social-link:focus-visible {
    color: #ffffff;
    background-color: rgba(255, 255, 255, 0.12);
    transform: translateY(-1px);
    outline: none;
}

.social-divider {
    width: 1px;
    height: 16px;
    background: rgba(255, 255, 255, 0.16);
}

/* Drop live backdrop-filter on edge pills on mobile/touch devices to free GPU layers */
@media (max-width: 768px), (hover: none) {
    .brand-pill,
    .social-bar {
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
        background: rgba(14, 18, 42, 0.68);
    }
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

@media (prefers-reduced-motion: reduce) {
    .top-navbar,
    .liquid-stage,
    .svg-wordmark-group,
    .countdown-glass,
    .countdown-unit,
    .social-bar {
        transition: none !important;
        opacity: 1 !important;
        transform: none !important;
    }

    .social-bar {
        transform: translateX(-50%) !important;
    }
}
</style>
