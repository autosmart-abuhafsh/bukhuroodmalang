import React, { useEffect, useState } from 'react';
import type { Language } from '../types/site';

interface EntranceLoaderProps {
  lang: Language;
  disabled?: boolean;
}

// Plays once per fresh page load (including browser refresh), but will not replay
// when navigating between public SPA routes like "/" and "/legalitas".
let hasPlayedThisPageLoad = false;

const ACTIVE_DURATION_MS = 4000; // 4.0s choreographed reveal + 600ms luxury dissolve = ~4.6s (within 3-5s)
const FADE_DURATION_MS = 600;

function AnimatedBukhurCrest() {
  return (
    <div className="relative flex items-center justify-center w-44 h-44 sm:w-52 sm:h-52">
      {/* Warm Radial Oud Aura Behind Crest */}
      <div
        className="absolute inset-0 rounded-full pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(circle, rgba(220,193,138,0.26) 0%, rgba(198,161,91,0.10) 42%, rgba(11,48,39,0) 70%)',
        }}
      />

      {/* Soft Expanding Champagne Ring */}
      <div
        className="bm-aura-ripple absolute inset-2 rounded-full border border-[#DCC18A]/35 pointer-events-none"
        aria-hidden="true"
      />

      {/* High-Precision Animated Mabkhara & Arabian 8-Point Crest SVG */}
      <svg
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 w-full h-full drop-shadow-[0_12px_34px_rgba(198,161,91,0.28)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="bmLoaderGold" x1="28" y1="22" x2="172" y2="178" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F6E4BA" />
            <stop offset="45%" stopColor="#D6B16A" />
            <stop offset="100%" stopColor="#9E7735" />
          </linearGradient>

          <linearGradient id="bmLoaderGoldSoft" x1="100" y1="30" x2="100" y2="170" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F6E4BA" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#C6A15B" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#8A6427" stopOpacity="0.25" />
          </linearGradient>

          <linearGradient id="bmLoaderSmokeMain" x1="100" y1="98" x2="100" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F7E7C0" stopOpacity="0.96" />
            <stop offset="50%" stopColor="#DCC18A" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#F8F5ED" stopOpacity="0" />
          </linearGradient>

          <radialGradient id="bmLoaderEmberGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF4D6" stopOpacity="1" />
            <stop offset="45%" stopColor="#E7BC6A" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#C6A15B" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Outer Slowly Rotating Royal Compass Ring & 8 Cardinal Ticks */}
        <g className="bm-orbit-slow">
          <circle
            cx="100"
            cy="100"
            r="89"
            stroke="#C6A15B"
            strokeOpacity="0.28"
            strokeWidth="0.9"
            strokeDasharray="3 5"
          />
          <circle cx="100" cy="100" r="82" stroke="url(#bmLoaderGoldSoft)" strokeWidth="0.85" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 100 100)`}>
              <line
                x1="100"
                y1="10"
                x2="100"
                y2="17"
                stroke="#E8CE96"
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.72"
              />
              <circle cx="100" cy="21" r="1.2" fill="#DCC18A" opacity="0.65" />
            </g>
          ))}
        </g>

        {/* Counter-Rotating Inner Filigree Ring */}
        <g className="bm-orbit-reverse">
          <circle
            cx="100"
            cy="100"
            r="73"
            stroke="#DCC18A"
            strokeOpacity="0.24"
            strokeWidth="0.8"
            strokeDasharray="12 6 2 6"
          />
        </g>

        {/* Act 1: Hand-Drawn 8-Point Arabian Rub el Hizb Crest */}
        <rect
          x="44"
          y="44"
          width="112"
          height="112"
          rx="5"
          stroke="url(#bmLoaderGold)"
          strokeWidth="2.1"
          className="bm-draw-crest"
        />
        <rect
          x="44"
          y="44"
          width="112"
          height="112"
          rx="5"
          transform="rotate(45 100 100)"
          stroke="url(#bmLoaderGold)"
          strokeWidth="2.1"
          className="bm-draw-crest-rot"
        />
        {/* Inner Architectural Corner Dots */}
        <g className="bm-mabkhara-fill">
          <circle cx="100" cy="29" r="2.2" fill="#F0D8A3" />
          <circle cx="100" cy="171" r="2.2" fill="#F0D8A3" />
          <circle cx="29" cy="100" r="2.2" fill="#F0D8A3" />
          <circle cx="171" cy="100" r="2.2" fill="#F0D8A3" />
        </g>

        {/* Act 3: Rising Fragrant Bukhur Smoke Ribbons */}
        <g className="bm-smoke-ribbon-wrap">
          {/* Central S-curve primary plume */}
          <path
            d="M100 97 C100 84, 88 79, 91 66 C94 54, 108 49, 102 36 C99 29, 95 25, 99 20"
            stroke="url(#bmLoaderSmokeMain)"
            strokeWidth="3.2"
            strokeLinecap="round"
            className="bm-smoke-ribbon-1"
          />
          {/* Left aromatic wisp */}
          <path
            d="M87 99 C83 89, 75 83, 79 71 C82 61, 89 56, 86 44"
            stroke="url(#bmLoaderSmokeMain)"
            strokeWidth="2.1"
            strokeLinecap="round"
            opacity="0.88"
            className="bm-smoke-ribbon-2"
          />
          {/* Right aromatic wisp */}
          <path
            d="M113 99 C117 89, 125 83, 121 71 C118 61, 111 56, 114 44"
            stroke="url(#bmLoaderSmokeMain)"
            strokeWidth="2.1"
            strokeLinecap="round"
            opacity="0.88"
            className="bm-smoke-ribbon-3"
          />
          {/* Delicate gossamer secondary curl */}
          <path
            d="M95 95 C92 86, 105 78, 101 66 C98 58, 92 53, 95 45"
            stroke="#F6E4BA"
            strokeOpacity="0.45"
            strokeWidth="1.25"
            strokeLinecap="round"
            className="bm-smoke-ribbon-2"
          />
        </g>

        {/* Delicate Rising Oud Sparks */}
        <circle cx="94" cy="92" r="1.6" fill="#FFF1CE" className="bm-spark-1" />
        <circle cx="107" cy="90" r="1.4" fill="#F0D8A3" className="bm-spark-2" />
        <circle cx="100" cy="87" r="1.2" fill="#FFF4D6" className="bm-spark-3" />

        {/* Glowing Oud Wood Ember inside Mabkhara Bowl */}
        <g className="bm-ember-core">
          <ellipse cx="100" cy="102" rx="22" ry="9" fill="url(#bmLoaderEmberGlow)" opacity="0.65" />
          <ellipse cx="100" cy="103" rx="13" ry="4.5" fill="#F6E4BA" opacity="0.96" />
          <path d="M93 103 L98 99 L104 100 L107 103 Z" fill="#FFF7E2" opacity="0.92" />
        </g>

        {/* Act 2: Sculpted Golden Arabian Mabkhara (Incense Burner) */}
        {/* Subtle Gold Fill Reveal */}
        <g className="bm-mabkhara-fill">
          <path
            d="M70 105 H130 L122.5 126 H77.5 L70 105 Z"
            fill="url(#bmLoaderGold)"
            fillOpacity="0.16"
          />
          <path
            d="M78 152 L91 138 H109 L122 152 H78 Z"
            fill="url(#bmLoaderGold)"
            fillOpacity="0.22"
          />
          {/* Center Carved Diamond Ornament */}
          <path d="M100 110 L106 115.8 L100 121.6 L94 115.8 L100 110 Z" fill="#F0D8A3" />
          {/* Side Finial Crowns */}
          <circle cx="69" cy="102.5" r="3.2" fill="#E8CE96" />
          <circle cx="131" cy="102.5" r="3.2" fill="#E8CE96" />
          <circle cx="84.5" cy="103" r="1.8" fill="#C6A15B" />
          <circle cx="115.5" cy="103" r="1.8" fill="#C6A15B" />
        </g>

        {/* Crisp Line-Art Drawing of Mabkhara */}
        <path
          d="M70 105 H130 L122.5 126 H77.5 L70 105 Z"
          stroke="url(#bmLoaderGold)"
          strokeWidth="2.4"
          strokeLinejoin="round"
          className="bm-draw-mabkhara"
        />
        {/* Sculpted Waist & Stem */}
        <path
          d="M84 126 L91.5 138 H108.5 L116 126"
          stroke="url(#bmLoaderGold)"
          strokeWidth="2.2"
          strokeLinejoin="round"
          className="bm-draw-mabkhara"
        />
        {/* Pedestal Foot */}
        <path
          d="M78 152 L91 138 H109 L122 152 H78 Z"
          stroke="url(#bmLoaderGold)"
          strokeWidth="2.3"
          strokeLinejoin="round"
          className="bm-draw-mabkhara"
        />
        {/* Royal Base Plinth */}
        <line
          x1="71"
          y1="158"
          x2="129"
          y2="158"
          stroke="url(#bmLoaderGold)"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="bm-draw-mabkhara"
        />
      </svg>
    </div>
  );
}

export function EntranceLoader({ lang, disabled = false }: EntranceLoaderProps) {
  const [visible, setVisible] = useState<boolean>(() => {
    if (disabled || hasPlayedThisPageLoad || typeof window === 'undefined') return false;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('skipLoader') === '1') return false;
      if (window.location.pathname.startsWith('/admin')) return false;
      return true;
    } catch {
      return true;
    }
  });
  const [fading, setFading] = useState(false);
  const [stage, setStage] = useState<0 | 1 | 2>(0);

  const barRef = React.useRef<HTMLDivElement | null>(null);
  const percentRef = React.useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!visible) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const activeMs = prefersReducedMotion ? 1200 : ACTIVE_DURATION_MS;
    const fadeMs = prefersReducedMotion ? 220 : FADE_DURATION_MS;

    const start = performance.now();
    let rafId = 0;
    let fadeTimer = 0;
    let lastStage: 0 | 1 | 2 = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / activeMs);
      // Smooth cubic deceleration curve for poised luxury pacing
      const eased = 1 - Math.pow(1 - ratio, 2.35);
      const pct = Math.round(eased * 100);

      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${eased.toFixed(4)})`;
      }
      if (percentRef.current) {
        percentRef.current.textContent = `${pct}%`;
      }

      const nextStage: 0 | 1 | 2 = pct < 40 ? 0 : pct < 82 ? 1 : 2;
      if (nextStage !== lastStage) {
        lastStage = nextStage;
        setStage(nextStage);
      }

      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        hasPlayedThisPageLoad = true;
        setFading(true);
        fadeTimer = window.setTimeout(() => {
          setVisible(false);
        }, fadeMs);
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    rafId = window.requestAnimationFrame(tick);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(fadeTimer);
    };
  }, [visible]);

  const handleSkip = () => {
    hasPlayedThisPageLoad = true;
    setFading(true);
    window.setTimeout(() => setVisible(false), 260);
  };

  if (!visible) return null;

  const stageCaption =
    lang === 'ar'
      ? stage === 0
        ? 'إشعال جمر العود الإندونيسي...'
        : stage === 1
          ? 'تجهيز كتالوج البخور والشراكة الدولية...'
          : 'أهلاً بكم في بخور مالانج'
      : stage === 0
        ? 'Menghidupkan aroma Oud Kalimantan...'
        : stage === 1
          ? 'Menyiapkan katalog & profil B2B internasional...'
          : 'Selamat datang di Bukhur Malang';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={lang === 'ar' ? 'جاري تحميل موقع بخور مالانج' : 'Memuat website BUKHUR MALANG'}
      data-testid="entrance-loader"
      className={`fixed inset-0 z-[90] bg-[#0B3027] text-[#F8F5ED] flex flex-col items-center justify-center px-6 overflow-hidden transition-[opacity,transform] duration-[600ms] ease-out ${
        fading ? 'opacity-0 scale-[1.02] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Rich Layered Emerald Radial Depth & Subtle Arabesque Backdrop */}
      <div
        className="absolute inset-0 bg-arabesque-subtle opacity-80 pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(18,61,49,0.22) 0%, rgba(11,48,39,0.78) 62%, rgba(6,28,22,0.96) 100%)',
        }}
      />

      {/* Architectural Champagne-Gold Viewport Corner Filigree */}
      <div
        className="pointer-events-none absolute inset-4 sm:inset-7 border border-[#C6A15B]/18 rounded-sm"
        aria-hidden="true"
      >
        <span className="absolute -top-px -start-px w-6 h-6 border-t-2 border-s-2 border-[#DCC18A]/70" />
        <span className="absolute -top-px -end-px w-6 h-6 border-t-2 border-e-2 border-[#DCC18A]/70" />
        <span className="absolute -bottom-px -start-px w-6 h-6 border-b-2 border-s-2 border-[#DCC18A]/70" />
        <span className="absolute -bottom-px -end-px w-6 h-6 border-b-2 border-e-2 border-[#DCC18A]/70" />
      </div>

      {/* Living Rising Oud Smoke Plumes Inside Preloader (smooth radial gradients, zero heavy blur lag) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className="bm-smoke-layer-a absolute left-1/2 -translate-x-1/2 bottom-[-14%] w-[640px] h-[640px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(220,193,138,0.22) 0%, rgba(198,161,91,0.08) 38%, rgba(11,48,39,0) 68%)',
          }}
        />
        <div
          className="bm-smoke-layer-b absolute left-1/3 bottom-[-18%] w-[560px] h-[560px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(248,245,237,0.14) 0%, rgba(198,161,91,0.06) 40%, rgba(11,48,39,0) 68%)',
          }}
        />
        <div
          className="bm-smoke-layer-c absolute right-1/4 bottom-[-16%] w-[500px] h-[500px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(220,193,138,0.17) 0%, rgba(18,61,49,0.06) 45%, rgba(11,48,39,0) 68%)',
          }}
        />
      </div>

      {/* Discreet Skip Control (touch-friendly >= 40px height) */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-6 end-6 sm:top-9 sm:end-9 z-20 min-h-[40px] px-4 py-2 text-xs font-medium text-[#DCC18A]/90 hover:text-white border border-[#C6A15B]/35 hover:border-[#DCC18A]/70 rounded-md bg-[#123D31]/75 transition-colors cursor-pointer whitespace-nowrap"
      >
        {lang === 'ar' ? 'تخطي' : 'Lewati'}
      </button>

      {/* Center Choreographed Emblem & Brand Lockup */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-lg w-full">
        <AnimatedBukhurCrest />

        {/* Arabic Calligraphy Title */}
        <p className="bm-loader-arabic font-arabic text-xl sm:text-2xl font-semibold text-[#E8CE96] mt-2">
          بخور مالانج
        </p>

        {/* Expanding Ornamental Diamond Hairline */}
        <div
          className="bm-loader-divider flex items-center justify-center gap-3 w-52 sm:w-64 my-3"
          aria-hidden="true"
        >
          <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#C6A15B]/75 to-[#E8CE96]" />
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path d="M5 0L10 5L5 10L0 5L5 0Z" fill="#E8CE96" />
          </svg>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#C6A15B]/75 to-[#E8CE96]" />
        </div>

        {/* Main Wordmark with Metallic Gold Sheen Sweep */}
        <div className="bm-loader-brand relative overflow-hidden px-3 py-0.5 max-w-full">
          <h1 className="font-display text-xl sm:text-4xl font-semibold tracking-[0.16em] sm:tracking-[0.22em] text-white whitespace-nowrap">
            BUKHUR MALANG
          </h1>
          <div
            className="bm-gold-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3"
            aria-hidden="true"
            style={{
              background:
                'linear-gradient(90deg, rgba(246,228,186,0) 0%, rgba(246,228,186,0.45) 50%, rgba(246,228,186,0) 100%)',
            }}
          />
        </div>

        {/* Heritage Tagline */}
        <p className="bm-loader-sub mt-2.5 text-xs sm:text-sm text-[#F8F5ED]/80 tracking-wide max-w-xs sm:max-w-md text-balance leading-relaxed">
          {lang === 'ar'
            ? 'منتج بخور كاليمانتان والعود الفاخر · إندونيسيا — المملكة العربية السعودية'
            : 'Produsen Bukhur Kalimantan (Oud) · Indonesia — Arab Saudi'}
        </p>

        {/* Precision Champagne-Gold Progress Bar (Compositor-Only scaleX driven via ref) */}
        <div className="w-full max-w-xs mt-7 space-y-2.5">
          <div className="relative h-[3px] w-full bg-[#123D31] rounded-full overflow-hidden border border-[#C6A15B]/25">
            <div
              ref={barRef}
              className="h-full w-full origin-left rtl:origin-right bg-gradient-to-r rtl:bg-gradient-to-l from-[#9E7735] via-[#D6B16A] to-[#F6E4BA]"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
          <div className="flex items-center justify-between gap-3 text-[11px] text-[#DCC18A]/85 tabular-nums">
            <span className="truncate">{stageCaption}</span>
            <span ref={percentRef} className="font-medium shrink-0">
              0%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
