import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';
import { mount } from '@vue/test-utils';
import ComingSoon from '../ComingSoon.vue'; // Adjust path to your component
import { nextTick } from 'vue';

// Mock Inertia's <Head> component so it doesn't require a full Inertia app context
vi.mock('@inertiajs/vue3', () => ({
    Head: {
        name: 'Head',
        props: ['title'],
        template:
            '<div data-testid="inertia-head" :data-title="title"><slot /></div>',
    },
}));

describe('JOBSHOP Coming Soon Page', () => {
    beforeEach(() => {
        vi.useFakeTimers();

        if (typeof globalThis.SVGEllipseElement === 'undefined') {
            vi.stubGlobal(
                'SVGEllipseElement',
                globalThis.SVGElement ?? globalThis.Element,
            );
        }
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('renders the page title, wordmark, and timer semantics', () => {
        vi.setSystemTime(new Date('2027-02-28T20:58:55+02:00'));

        const wrapper = mount(ComingSoon);

        expect(
            wrapper
                .find('[data-testid="inertia-head"]')
                .attributes('data-title'),
        ).toBe('JOBSHOP® — Coming Soon');
        expect(wrapper.find('h1').text()).toContain('JOBSHOP');
        expect(
            wrapper.find('section[role="timer"]').attributes('aria-label'),
        ).toBe('Countdown to March 2, 2027');
    });

    it('calculates the countdown accurately before the target date', async () => {
        vi.setSystemTime(new Date('2027-02-28T20:58:55+02:00'));

        const wrapper = mount(ComingSoon);
        await nextTick();

        const values = wrapper
            .findAll('.countdown-value')
            .map((el) => el.text());

        expect(values).toEqual(['01', '03', '01', '05']);
    });

    it('updates the countdown every second', async () => {
        vi.setSystemTime(new Date('2027-03-01T23:59:55+02:00'));

        const wrapper = mount(ComingSoon);
        await nextTick();

        expect(
            wrapper.findAll('.countdown-value').map((el) => el.text()),
        ).toEqual(['00', '00', '00', '05']);

        await vi.advanceTimersByTimeAsync(2000);
        await nextTick();

        expect(
            wrapper.findAll('.countdown-value').map((el) => el.text()),
        ).toEqual(['00', '00', '00', '03']);
    });
    it('clamps all countdown units to 00 once the target date has passed', () => {
        vi.setSystemTime(new Date('2027-03-05T12:00:00+02:00'));

        const wrapper = mount(ComingSoon);
        const values = wrapper
            .findAll('.countdown-value')
            .map((el) => el.text());

        expect(values).toEqual(['00', '00', '00', '00']);
    });

    it('renders the BEST Cluj-Napoca brand link and all 4 social links safely', () => {
        const wrapper = mount(ComingSoon);

        const brandLink = wrapper.find('a.brand-pill');
        expect(brandLink.attributes('href')).toBe('https://bestcj.ro');
        expect(brandLink.attributes('target')).toBe('_blank');
        expect(brandLink.attributes('rel')).toBe('noopener noreferrer');
        expect(brandLink.find('img.brand-logo').attributes('alt')).toBe(
            'BEST Cluj-Napoca',
        );

        const expectedSocials = [
            {
                label: 'Instagram',
                href: 'https://www.instagram.com/best_clujnapoca',
            },
            { label: 'Facebook', href: 'https://www.facebook.com/BESTcluj' },
            {
                label: 'LinkedIn',
                href: 'https://www.linkedin.com/company/best-cluj-napoca/',
            },
            {
                label: 'TikTok',
                href: 'https://www.tiktok.com/@best.clujnapoca',
            },
        ];

        const socialLinks = wrapper.findAll('nav.social-bar a.social-link');
        expect(socialLinks).toHaveLength(expectedSocials.length);

        expectedSocials.forEach((expected, index) => {
            const link = socialLinks[index];
            expect(link.attributes('aria-label')).toBe(expected.label);
            expect(link.attributes('href')).toBe(expected.href);
            expect(link.attributes('target')).toBe('_blank');
            expect(link.attributes('rel')).toBe('noopener noreferrer');
        });
    });

    it('renders all 10 animated blobs in both aura and goo SVG layers', () => {
        const wrapper = mount(ComingSoon);

        expect(wrapper.findAll('#aura-layer ellipse')).toHaveLength(10);
        expect(wrapper.findAll('#goo-layer ellipse')).toHaveLength(10);
    });

    it('respects prefers-reduced-motion by not starting the physics animation loop', () => {
        vi.stubGlobal(
            'matchMedia',
            vi.fn().mockImplementation((query: string) => ({
                matches: query === '(prefers-reduced-motion: reduce)',
                media: query,
                addEventListener: vi.fn(),
                removeEventListener: vi.fn(),
            })),
        );

        const rafSpy = vi.spyOn(window, 'requestAnimationFrame');

        mount(ComingSoon);

        // triggerEntrance calls requestAnimationFrame once; the physics loop should not start
        expect(rafSpy).toHaveBeenCalledTimes(1);
    });

    it('cleans up timers and event listeners on unmount', () => {
        const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval');
        const removeWinListenerSpy = vi.spyOn(window, 'removeEventListener');
        const removeDocListenerSpy = vi.spyOn(document, 'removeEventListener');

        const wrapper = mount(ComingSoon);
        wrapper.unmount();

        expect(clearIntervalSpy).toHaveBeenCalled();
        expect(removeWinListenerSpy).toHaveBeenCalledWith(
            'resize',
            expect.any(Function),
        );
        expect(removeDocListenerSpy).toHaveBeenCalledWith(
            'visibilitychange',
            expect.any(Function),
        );
    });

    it('handles 3-digit day counts without truncating', async () => {
        // 2026-10-01 to 2027-03-02 is exactly 152 days
        vi.setSystemTime(new Date('2026-10-01T00:00:00+02:00'));

        const wrapper = mount(ComingSoon);
        await nextTick();

        const values = wrapper
            .findAll('.countdown-value')
            .map((el) => el.text());
        expect(values).toEqual(['152', '00', '00', '00']);
    });

    it('stops at 00 and never goes negative when crossing the target time', async () => {
        vi.setSystemTime(new Date('2027-03-01T23:59:59+02:00'));

        const wrapper = mount(ComingSoon);
        await nextTick();
        expect(
            wrapper.findAll('.countdown-value').map((el) => el.text()),
        ).toEqual(['00', '00', '00', '01']);

        await vi.advanceTimersByTimeAsync(1000);
        await nextTick();
        expect(
            wrapper.findAll('.countdown-value').map((el) => el.text()),
        ).toEqual(['00', '00', '00', '00']);

        await vi.advanceTimersByTimeAsync(5000);
        await nextTick();
        expect(
            wrapper.findAll('.countdown-value').map((el) => el.text()),
        ).toEqual(['00', '00', '00', '00']);
    });

    it('applies the entrance class after two animation frames', async () => {
        const wrapper = mount(ComingSoon);

        expect(wrapper.find('.coming-soon-root').classes()).not.toContain(
            'is-entered',
        );

        await vi.advanceTimersByTimeAsync(50);
        await nextTick();

        expect(wrapper.find('.coming-soon-root').classes()).toContain(
            'is-entered',
        );
    });

    it('pauses the animation loop when the page is hidden and resumes when visible', () => {
        const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame');
        const rafSpy = vi.spyOn(window, 'requestAnimationFrame');

        mount(ComingSoon);
        const callsBeforeHide = rafSpy.mock.calls.length;

        Object.defineProperty(document, 'hidden', {
            configurable: true,
            value: true,
        });
        document.dispatchEvent(new Event('visibilitychange'));

        expect(cancelSpy).toHaveBeenCalled();

        Object.defineProperty(document, 'hidden', {
            configurable: true,
            value: false,
        });
        document.dispatchEvent(new Event('visibilitychange'));

        expect(rafSpy.mock.calls.length).toBeGreaterThan(callsBeforeHide);
    });

    it('recalculates the SVG viewBox on viewport resize', () => {
        Object.defineProperty(window, 'innerWidth', {
            configurable: true,
            value: 1600,
        });
        Object.defineProperty(window, 'innerHeight', {
            configurable: true,
            value: 800,
        });

        const wrapper = mount(ComingSoon);
        const svg = wrapper.find('svg.liquid-stage');

        // Landscape 2:1 -> width = 2000, height = 1000
        expect(svg.attributes('viewBox')).toBe(
            '-1000.00 -500.00 2000.00 1000.00',
        );

        Object.defineProperty(window, 'innerWidth', {
            configurable: true,
            value: 400,
        });
        Object.defineProperty(window, 'innerHeight', {
            configurable: true,
            value: 800,
        });
        window.dispatchEvent(new Event('resize'));

        // Portrait 1:2 -> width = 1000, height = 2000
        expect(svg.attributes('viewBox')).toBe(
            '-500.00 -1000.00 1000.00 2000.00',
        );
    });

    it('syncs the SVG liquid-glass wordmark layout when placeholder bounds are non-zero', async () => {
        vi.spyOn(
            HTMLElement.prototype,
            'getBoundingClientRect',
        ).mockReturnValue({
            x: 200,
            y: 250,
            width: 400,
            height: 100,
            top: 250,
            right: 600,
            bottom: 350,
            left: 200,
            toJSON: () => ({}),
        });

        const wrapper = mount(ComingSoon);
        await vi.advanceTimersByTimeAsync(50);
        await nextTick();

        const group = wrapper.find('.svg-wordmark-group');
        expect(group.classes()).toContain('is-visible');
        expect(group.attributes('style')).not.toContain('display: none');
    });

    it('assigns valid numeric geometry to all rendered blobs without NaN', () => {
        const wrapper = mount(ComingSoon);
        const blobs = wrapper.findAll('#goo-layer ellipse');

        blobs.forEach((blob) => {
            const rx = Number(blob.attributes('rx'));
            const ry = Number(blob.attributes('ry'));
            const transform = blob.attributes('transform') ?? '';

            expect(Number.isFinite(rx) && rx > 0).toBe(true);
            expect(Number.isFinite(ry) && ry > 0).toBe(true);
            expect(transform).toContain('translate(');
            expect(transform).not.toContain('NaN');
        });
    });
});
