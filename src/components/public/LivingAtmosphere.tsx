import React, { useEffect, useRef, useState } from 'react';

/**
 * Multi-layered GPU-composited rising Bukhur oud incense smoke plumes + soft gold embers
 * designed specifically for the dark emerald Hero canvas.
 */
export function HeroSmokeOverlay() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
      {/* Primary rising silk incense smoke plumes */}
      <svg
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-75"
      >
        <defs>
          <radialGradient id="heroSmokeGold" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F0D8A3" stopOpacity="0.28" />
            <stop offset="45%" stopColor="#C6A15B" stopOpacity="0.11" />
            <stop offset="100%" stopColor="#0B3027" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="heroSmokeIvory" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F8F5ED" stopOpacity="0.22" />
            <stop offset="50%" stopColor="#DCC18A" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#0B3027" stopOpacity="0" />
          </radialGradient>
          <filter id="smokeSoftBlur">
            <feGaussianBlur stdDeviation="24" />
          </filter>
        </defs>

        <g filter="url(#smokeSoftBlur)">
          <ellipse
            cx="280"
            cy="560"
            rx="240"
            ry="180"
            fill="url(#heroSmokeGold)"
            className="bm-smoke-layer-a"
          />
          <ellipse
            cx="820"
            cy="540"
            rx="280"
            ry="200"
            fill="url(#heroSmokeIvory)"
            className="bm-smoke-layer-b"
          />
          <ellipse
            cx="560"
            cy="610"
            rx="310"
            ry="190"
            fill="url(#heroSmokeGold)"
            className="bm-smoke-layer-c"
          />
        </g>

        {/* Fine calligraphic curling oud vapor ribbons */}
        <g fill="none" strokeLinecap="round" opacity="0.26">
          <path
            d="M210 700 C 170 560, 290 480, 230 330 C 180 210, 270 130, 240 10"
            stroke="#DCC18A"
            strokeWidth="3"
            className="bm-smoke-layer-a"
          />
          <path
            d="M890 710 C 940 570, 810 470, 880 320 C 930 200, 830 120, 870 20"
            stroke="#F8F5ED"
            strokeWidth="2.5"
            className="bm-smoke-layer-b"
          />
          <path
            d="M620 720 C 570 590, 670 490, 610 350 C 560 220, 650 130, 610 15"
            stroke="#C6A15B"
            strokeWidth="2"
            className="bm-smoke-layer-c"
          />
        </g>
      </svg>

      {/* Soft rising golden embers */}
      <span
        className="bm-ember absolute left-[16%] bottom-[12%] w-1.5 h-1.5 rounded-full bg-[#F0D8A3]/80 shadow-[0_0_8px_#C6A15B]"
        style={{ animationDelay: '0s', animationDuration: '8.5s' }}
      />
      <span
        className="bm-ember absolute left-[38%] bottom-[8%] w-1 h-1 rounded-full bg-[#DCC18A]/75 shadow-[0_0_6px_#C6A15B]"
        style={{ animationDelay: '2.4s', animationDuration: '10.5s' }}
      />
      <span
        className="bm-ember absolute left-[64%] bottom-[14%] w-1.5 h-1.5 rounded-full bg-[#F0D8A3]/75 shadow-[0_0_8px_#C6A15B]"
        style={{ animationDelay: '1.3s', animationDuration: '9.2s' }}
      />
      <span
        className="bm-ember absolute left-[82%] bottom-[10%] w-1 h-1 rounded-full bg-[#C6A15B]/80 shadow-[0_0_6px_#C6A15B]"
        style={{ animationDelay: '4.1s', animationDuration: '11.4s' }}
      />
    </div>
  );
}

/**
 * Fixed scroll-reactive ambient bukhur incense wisps + champagne-gold scroll progress line
 * that keeps the background subtly alive as the visitor scrolls down the entire website.
 */
export function ScrollAmbientOverlay() {
  const [scrollRatio, setScrollRatio] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const updateScrollVars = () => {
      rafId = 0;
      const docEl = document.documentElement;
      const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
      const y = window.scrollY || 0;
      const ratio = Math.min(1, Math.max(0, y / maxScroll));
      setScrollRatio(ratio);
      docEl.style.setProperty('--scroll-progress', ratio.toFixed(4));
      docEl.style.setProperty('--scroll-shift', `${(-y * 0.08).toFixed(1)}px`);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScrollVars);
      }
    };

    updateScrollVars();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      {/* Sleek Champagne-Gold Reading Progress Hairline beneath Sticky Navbar */}
      <div
        aria-hidden="true"
        className="no-print fixed top-20 inset-x-0 z-40 h-[2px] pointer-events-none bg-transparent"
      >
        <div
          className="h-full bg-gradient-to-r from-[#9E7735] via-[#C6A15B] to-[#F0D8A3] origin-left transition-transform duration-75"
          style={{ transform: `scaleX(${scrollRatio})` }}
        />
      </div>

      {/* Scroll-Reactive Living Ambient Bukhur Smoke & Golden Embers */}
      <div
        aria-hidden="true"
        data-testid="living-smoke-ambient"
        className="no-print fixed inset-0 z-[5] pointer-events-none overflow-hidden"
      >
        {/* Left soft drifting incense cloud shifting gently with scroll */}
        <div
          className="bm-ambient-smoke absolute -left-24 top-[22%] w-[420px] h-[420px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(198,161,91,0.13) 0%, rgba(198,161,91,0.04) 48%, rgba(198,161,91,0) 74%)',
            transform: `translate3d(0, ${Math.round(scrollRatio * -90)}px, 0)`,
          }}
        />
        {/* Right counter-drifting warm oud smoke cloud */}
        <div
          className="bm-ambient-smoke-slow absolute -right-28 top-[46%] w-[460px] h-[460px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(220,193,138,0.14) 0%, rgba(11,48,39,0.04) 50%, rgba(198,161,91,0) 76%)',
            transform: `translate3d(0, ${Math.round(scrollRatio * 75)}px, 0)`,
          }}
        />
        {/* Subtle bottom-center ascending oud mist visible while scrolling */}
        <div
          className="bm-ambient-smoke absolute left-1/2 -translate-x-1/2 bottom-[-140px] w-[540px] h-[300px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse, rgba(198,161,91,0.12) 0%, rgba(220,193,138,0.04) 55%, rgba(198,161,91,0) 78%)',
          }}
        />
      </div>
    </>
  );
}

/**
 * Lightweight IntersectionObserver scroll-reveal wrapper so sections glide into place smoothly
 * as the user scrolls down the page.
 */
export function ScrollReveal({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -60px 0px', threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`bm-reveal ${visible ? 'bm-reveal-visible' : ''} ${className}`}>
      {children}
    </div>
  );
}
