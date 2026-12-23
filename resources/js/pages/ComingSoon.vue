<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import BESTCJ_signature_white from '../../images/BESTCJ_signature_white.svg';
import JobShop_logo_white from '../../images/JobShop_logo_white.png';
import UTCN_logo_white from '../../images/UTCN_logo_white.png';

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
    coreColor: [number, number, number];
    edgeColor: [number, number, number];
    auraColor: [number, number, number];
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
const AURA_OPACITY = 1.0;
const SIZE_SCALE = 1.04;
const SPEED_SCALE = 1.0;
const TURN_RATE = 1.45;

const entered = ref(false);

const countdown = reactive({
    days: '00',
    hours: '00',
    minutes: '00',
    seconds: '00',
});

// Brand palette colors normalized to [0..1]
const PALETTE = {
    indigo: {
        core: [0.243, 0.357, 1.0] as [number, number, number], // #3E5BFF
        edge: [0.078, 0.161, 0.722] as [number, number, number], // #1429B8
        aura: [0.041, 0.078, 0.3] as [number, number, number], // #2342FF @ 0.30
    },
    rose: {
        core: [0.922, 0.396, 0.635] as [number, number, number], // #EB65A2
        edge: [0.604, 0.149, 0.365] as [number, number, number], // #9A265D
        aura: [0.235, 0.078, 0.149] as [number, number, number], // #D64788 @ 0.28
    },
    lilac: {
        core: [0.608, 0.482, 0.847] as [number, number, number], // #9B7BD8
        edge: [0.302, 0.204, 0.502] as [number, number, number], // #4D3480
        aura: [0.128, 0.093, 0.195] as [number, number, number], // #7958B8 @ 0.27
    },
    prussian: {
        core: [0.137, 0.259, 1.0] as [number, number, number], // #2342FF
        edge: [0.059, 0.082, 0.227] as [number, number, number], // #0F153A
        aura: [0.027, 0.052, 0.2] as [number, number, number], // #2342FF @ 0.20
    },
};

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
        coreColor: PALETTE.indigo.core,
        edgeColor: PALETTE.indigo.edge,
        auraColor: PALETTE.indigo.aura,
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
        coreColor: PALETTE.rose.core,
        edgeColor: PALETTE.rose.edge,
        auraColor: PALETTE.rose.aura,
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
        coreColor: PALETTE.lilac.core,
        edgeColor: PALETTE.lilac.edge,
        auraColor: PALETTE.lilac.aura,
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
        coreColor: PALETTE.prussian.core,
        edgeColor: PALETTE.prussian.edge,
        auraColor: PALETTE.prussian.aura,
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
        coreColor: PALETTE.rose.core,
        edgeColor: PALETTE.rose.edge,
        auraColor: PALETTE.rose.aura,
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
        coreColor: PALETTE.lilac.core,
        edgeColor: PALETTE.lilac.edge,
        auraColor: PALETTE.lilac.aura,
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
        coreColor: PALETTE.indigo.core,
        edgeColor: PALETTE.indigo.edge,
        auraColor: PALETTE.indigo.aura,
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
        coreColor: PALETTE.rose.core,
        edgeColor: PALETTE.rose.edge,
        auraColor: PALETTE.rose.aura,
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
        coreColor: PALETTE.lilac.core,
        edgeColor: PALETTE.lilac.edge,
        auraColor: PALETTE.lilac.aura,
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
        coreColor: PALETTE.indigo.core,
        edgeColor: PALETTE.indigo.edge,
        auraColor: PALETTE.indigo.aura,
    },
];

const blobCanvasRef = ref<HTMLCanvasElement | null>(null);
const wordmarkSvgRef = ref<SVGSVGElement | null>(null);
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

const VERTEX_SHADER = `
attribute vec2 a_position;
void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 u_resolution;
uniform float u_auraOpacity;
uniform vec4 u_blobPosRad[10];
uniform vec2 u_blobScale[10];
uniform vec3 u_coreColors[10];
uniform vec3 u_edgeColors[10];
uniform vec3 u_auraColors[4];

void main() {
    float minRes = min(u_resolution.x, u_resolution.y);
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution) / minRes;
    uv.y = -uv.y;

    float totalField = 0.0;
    vec3 weightedColor = vec3(0.0);
    float totalColorWeight = 0.0;
    vec3 auraAccum = vec3(0.0);

    for (int i = 0; i < 10; i++) {
        vec4 pr = u_blobPosRad[i];
        vec2 sc = u_blobScale[i];

        vec2 d = uv - pr.xy;
        float c = cos(pr.w);
        float s = sin(pr.w);
        vec2 rd = vec2(d.x * c + d.y * s, -d.x * s + d.y * c) / sc;

        float r = pr.z;
        float distSq = dot(rd, rd);
        float normDistSq = distSq / (r * r);

        // Ambient glow for the 4 hero blobs in the same pass
        if (i < 4) {
            float auraNorm = sqrt(normDistSq) / 1.85;
            float auraFalloff = max(0.0, 1.0 - auraNorm);
            auraAccum += u_auraColors[i] * (auraFalloff * auraFalloff);
        }

        // Gaussian field equivalent to SVG blur + alpha threshold
        if (normDistSq < 4.5) {
            float w = exp(-2.35 * normDistSq);
            totalField += w;

            // Subtle top-left specular shading inside each blob
            vec2 gradUv = rd / r - vec2(-0.24, -0.26);
            float radialT = clamp(length(gradUv) * 0.72, 0.0, 1.0);
            vec3 blobCol = mix(u_coreColors[i], u_edgeColors[i], radialT);

            float cw = w * w;
            weightedColor += blobCol * cw;
            totalColorWeight += cw;
        }
    }

    vec3 bg = auraAccum * u_auraOpacity;
    vec3 liquidCol = totalColorWeight > 0.00001
        ? (weightedColor / totalColorWeight)
        : vec3(0.0);

    // Threshold 0.0953 = exp(-2.35) so isolated blobs match exact radius r
    float alpha = smoothstep(0.082, 0.112, totalField);
    vec3 finalCol = mix(bg, liquidCol, alpha);

    gl_FragColor = vec4(finalCol, 1.0);
}
`;

function compileShader(
    gl: WebGLRenderingContext,
    type: number,
    source: string,
): WebGLShader | null {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
    }
    return shader;
}

onMounted(() => {
    updateCountdown();
    countdownTimer = window.setInterval(updateCountdown, 1000);

    const canvas = blobCanvasRef.value;
    const wordmarkSvg = wordmarkSvgRef.value;
    if (!canvas || !wordmarkSvg) return;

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

    // WebGL state
    const gl = canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
    });

    let program: WebGLProgram | null = null;
    let posBuffer: WebGLBuffer | null = null;
    let uResolutionLoc: WebGLUniformLocation | null = null;
    let uAuraOpacityLoc: WebGLUniformLocation | null = null;
    let uBlobPosRadLoc: WebGLUniformLocation | null = null;
    let uBlobScaleLoc: WebGLUniformLocation | null = null;

    const posRadData = new Float32Array(10 * 4);
    const scaleData = new Float32Array(10 * 2);
    const coreColorData = new Float32Array(10 * 3);
    const edgeColorData = new Float32Array(10 * 3);
    const auraColorData = new Float32Array(4 * 3);

    for (let i = 0; i < 10; i++) {
        coreColorData.set(blobConfigs[i].coreColor, i * 3);
        edgeColorData.set(blobConfigs[i].edgeColor, i * 3);
        if (i < 4) {
            auraColorData.set(blobConfigs[i].auraColor, i * 3);
        }
    }

    function initWebGL(): boolean {
        if (!gl) return false;
        const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
        const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
        if (!vs || !fs) return false;

        program = gl.createProgram();
        if (!program) return false;
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);

        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            gl.deleteProgram(program);
            program = null;
            return false;
        }

        gl.useProgram(program);

        posBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
        gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 3, -1, -1, 3]),
            gl.STATIC_DRAW,
        );

        const aPosLoc = gl.getAttribLocation(program, 'a_position');
        gl.enableVertexAttribArray(aPosLoc);
        gl.vertexAttribPointer(aPosLoc, 2, gl.FLOAT, false, 0, 0);

        uResolutionLoc = gl.getUniformLocation(program, 'u_resolution');
        uAuraOpacityLoc = gl.getUniformLocation(program, 'u_auraOpacity');
        uBlobPosRadLoc = gl.getUniformLocation(program, 'u_blobPosRad');
        uBlobScaleLoc = gl.getUniformLocation(program, 'u_blobScale');

        const uCoreColorsLoc = gl.getUniformLocation(program, 'u_coreColors');
        const uEdgeColorsLoc = gl.getUniformLocation(program, 'u_edgeColors');
        const uAuraColorsLoc = gl.getUniformLocation(program, 'u_auraColors');

        gl.uniform1f(uAuraOpacityLoc, AURA_OPACITY);
        gl.uniform3fv(uCoreColorsLoc, coreColorData);
        gl.uniform3fv(uEdgeColorsLoc, edgeColorData);
        gl.uniform3fv(uAuraColorsLoc, auraColorData);

        return true;
    }

    const webglReady = initWebGL();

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

        // Cap DPR at 1.5 so 3x Retina iPhones render 4x fewer pixels with identical smoothness
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const canvasW = Math.max(1, Math.round(viewWidth * dpr));
        const canvasH = Math.max(1, Math.round(viewHeight * dpr));

        if (canvas!.width !== canvasW || canvas!.height !== canvasH) {
            canvas!.width = canvasW;
            canvas!.height = canvasH;
        }

        if (gl && program) {
            gl.viewport(0, 0, canvasW, canvasH);
            gl.uniform2f(uResolutionLoc, canvasW, canvasH);
        }

        const minDim = Math.max(1, Math.min(viewWidth, viewHeight));
        const vbWidth = (viewWidth / minDim) * UNIT_SCALE;
        const vbHeight = (viewHeight / minDim) * UNIT_SCALE;

        wordmarkSvg!.setAttribute(
            'viewBox',
            `${(-vbWidth * 0.5).toFixed(2)} ${(-vbHeight * 0.5).toFixed(2)} ${vbWidth.toFixed(2)} ${vbHeight.toFixed(2)}`,
        );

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

    const onContextLost = (e: Event) => {
        e.preventDefault();
        stopLoop();
    };

    const onContextRestored = () => {
        if (initWebGL()) {
            resizeStage();
            renderBlobs();
            startLoop();
        }
    };

    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    window.addEventListener('resize', resizeStage, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedMotionQuery?.addEventListener('change', onReducedMotionChange);

    if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => resizeStage());
        resizeObserver.observe(wordmarkSvg);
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
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);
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
        if (!gl || !program) return;

        for (let i = 0; i < 10; i++) {
            const b = blobs[i];
            const pIdx = i * 4;
            posRadData[pIdx] = b.x;
            posRadData[pIdx + 1] = b.y;
            posRadData[pIdx + 2] = b.radius;
            posRadData[pIdx + 3] = (b.visualAngleDeg * Math.PI) / 180;

            const stretchRatio = 1 + b.visualStretch;
            const sIdx = i * 2;
            scaleData[sIdx] = stretchRatio;
            scaleData[sIdx + 1] = 1 / Math.sqrt(stretchRatio);
        }

        gl.uniform4fv(uBlobPosRadLoc, posRadData);
        gl.uniform2fv(uBlobScaleLoc, scaleData);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    resizeStage();
    if (webglReady) {
        renderBlobs();
    }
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

    if (webglReady) {
        startLoop();
    }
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
            <div class="navbar-inner">
                <a
                    href="/"
                    class="navbar-link jobshop-link"
                    aria-label="JobShop"
                >
                    <img
                        :src="JobShop_logo_white"
                        alt="JobShop®"
                        class="brand-logo jobshop-logo"
                    />
                </a>

                <span class="partner-divider" aria-hidden="true"></span>

                <a
                    href="https://bestcj.ro"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="navbar-link best-link"
                    aria-label="BEST Cluj-Napoca"
                >
                    <img
                        :src="BESTCJ_signature_white"
                        alt="BEST Cluj-Napoca"
                        class="brand-logo best-logo"
                    />
                </a>

                <span class="partner-divider" aria-hidden="true"></span>

                <a
                    href="https://www.utcluj.ro"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="navbar-link utcn-link"
                    aria-label="Universitatea Tehnică din Cluj-Napoca"
                >
                    <img
                        :src="UTCN_logo_white"
                        alt="Universitatea Tehnică din Cluj-Napoca"
                        class="brand-logo utcn-logo"
                    />
                </a>
            </div>
        </header>

        <!-- GPU WebGL Liquid Metaball Stage -->
        <canvas
            ref="blobCanvasRef"
            class="liquid-canvas"
            aria-hidden="true"
        ></canvas>

        <!-- Filter-Free Vector Liquid Glass Wordmark Overlay -->
        <svg
            ref="wordmarkSvgRef"
            class="wordmark-stage"
            viewBox="-500 -500 1000 1000"
            preserveAspectRatio="xMidYMid slice"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <defs>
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
            </defs>

            <!-- Liquid glass JOBSHOP® wordmark & circular ® disc -->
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
    background:
        radial-gradient(
            circle at 36% 42%,
            rgba(35, 66, 255, 0.24),
            transparent 52%
        ),
        radial-gradient(
            circle at 64% 58%,
            rgba(214, 71, 136, 0.22),
            transparent 52%
        ),
        #000000;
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

/* Top Navbar — Frosted Glass Pill Dock */
.top-navbar {
    --best-logo-h: clamp(35px, 3.8vw, 40px);
    position: fixed;
    top: clamp(12px, 2.2vh, 24px);
    left: 0;
    right: 0;
    margin-inline: auto;
    z-index: 6;
    width: fit-content;
    max-width: calc(100% - 24px);
    border-radius: 999px;
    background: linear-gradient(
        180deg,
        rgba(255, 255, 255, 0.16) 0%,
        rgba(18, 22, 52, 0.44) 48%,
        rgba(10, 14, 38, 0.64) 100%
    );
    backdrop-filter: blur(22px) saturate(145%);
    -webkit-backdrop-filter: blur(22px) saturate(145%);
    border: 1px solid rgba(255, 255, 255, 0.22);
    box-shadow:
        inset 0 1px 1px rgba(255, 255, 255, 0.34),
        inset 0 -1px 1px rgba(255, 255, 255, 0.08),
        0 16px 40px rgba(0, 0, 0, 0.48);
    opacity: 0;
    transform: translateY(-10px);
    transition:
        opacity 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.1s,
        transform 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.1s,
        border-color 0.2s ease;
}

.top-navbar:hover,
.top-navbar:focus-within {
    border-color: rgba(255, 255, 255, 0.3);
}

.coming-soon-root.is-entered .top-navbar {
    opacity: 1;
    transform: translateY(0);
}

.navbar-inner {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: calc(var(--best-logo-h) * 0.42);
    padding: clamp(12px, 1.2vw, 16px) clamp(24px, 3.2vw, 40px);
}

.navbar-link {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    border-radius: 6px;
    transition: transform 0.2s ease;
}

.navbar-link:hover,
.navbar-link:focus-visible {
    transform: translateY(-1px);
    outline: none;
}

.navbar-link:focus-visible {
    outline: 2px solid rgba(255, 255, 255, 0.45);
    outline-offset: 6px;
}

.partner-divider {
    width: 1px;
    height: calc(var(--best-logo-h) * 0.82);
    background: linear-gradient(
        to bottom,
        rgba(255, 255, 255, 0),
        rgba(255, 255, 255, 0.26),
        rgba(255, 255, 255, 0)
    );
    flex-shrink: 0;
}

.brand-logo {
    display: block;
    width: auto;
    max-width: none;
    flex-shrink: 0;
    object-fit: contain;
    opacity: 1;
    filter: none;
}

.jobshop-logo {
    height: calc(var(--best-logo-h) * 0.72);
}

.best-logo {
    height: var(--best-logo-h);
    min-height: 35px;
}

.utcn-logo {
    height: calc(var(--best-logo-h) * 1.24);
}

/* WebGL Liquid Metaball Stage */
.liquid-canvas,
.wordmark-stage {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
    pointer-events: none;
}

.liquid-canvas {
    opacity: 0;
    transform: scale(1.04) translateZ(0);
    transition:
        opacity 1.35s cubic-bezier(0.22, 1, 0.36, 1),
        transform 1.65s cubic-bezier(0.22, 1, 0.36, 1);
}

.coming-soon-root.is-entered .liquid-canvas {
    opacity: 1;
    transform: scale(1) translateZ(0);
}

.wordmark-stage {
    z-index: 1;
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
    font-size: clamp(3.35rem, 15vw, 9.5rem);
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
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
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

/* Avoid live backdrop-filter compositing passes on iOS / mobile touch screens */
@media (max-width: 768px), (hover: none) {
    .social-bar {
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
        background: rgba(14, 18, 42, 0.72);
    }

    .top-navbar {
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
        background: linear-gradient(
            180deg,
            rgba(255, 255, 255, 0.18) 0%,
            rgba(24, 30, 68, 0.72) 55%,
            rgba(10, 14, 38, 0.86) 100%
        );
    }

    .countdown-glass {
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
        background: radial-gradient(
            140% 120% at 50% 18%,
            rgba(255, 255, 255, 0.22),
            rgba(28, 34, 72, 0.62) 60%,
            rgba(12, 16, 44, 0.78) 100%
        );
    }
}

@media (max-width: 480px) {
    .navbar-inner {
        gap: 11px;
        padding: 10px 20px;
    }

    .jobshop-logo {
        height: 22px;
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

@media (max-width: 350px) {
    .navbar-inner {
        gap: 9px;
        padding: 10px 16px;
    }

    .jobshop-logo {
        height: 20px;
    }

    .hero-overlay {
        padding: 0 14px;
    }
}

@media (prefers-reduced-motion: reduce) {
    .top-navbar,
    .liquid-canvas,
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
