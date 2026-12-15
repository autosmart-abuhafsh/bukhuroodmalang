import React, { useState } from 'react';

export function resolvePublicAssetUrl(src: string): string {
  if (!src) return '';
  if (
    src.startsWith('http://') ||
    src.startsWith('https://') ||
    src.startsWith('data:') ||
    src.startsWith('blob:')
  ) {
    return src;
  }
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  if (src.startsWith('/src/assets/') || src.startsWith('/uploads/')) {
    return base ? `${base}${src}` : src;
  }
  return src;
}

export function BrandEmblem({
  className = 'w-8 h-8',
  animatedSmoke = false,
}: {
  className?: string;
  animatedSmoke?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bmGoldGrad" x1="10" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0D8A3" />
          <stop offset="50%" stopColor="#C6A15B" />
          <stop offset="100%" stopColor="#9E7735" />
        </linearGradient>
        <linearGradient id="bmSmokeGrad" x1="32" y1="26" x2="32" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0D8A3" stopOpacity="0.95" />
          <stop offset="65%" stopColor="#DCC18A" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#DCC18A" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Outer Rub el Hizb 8-point luxury Arabian crest */}
      <rect
        x="11"
        y="11"
        width="42"
        height="42"
        rx="2"
        stroke="url(#bmGoldGrad)"
        strokeWidth="1.5"
        strokeOpacity="0.88"
      />
      <rect
        x="11"
        y="11"
        width="42"
        height="42"
        rx="2"
        transform="rotate(45 32 32)"
        stroke="url(#bmGoldGrad)"
        strokeWidth="1.5"
        strokeOpacity="0.88"
      />
      <circle cx="32" cy="32" r="22.5" stroke="#C6A15B" strokeWidth="0.7" strokeOpacity="0.35" />

      {/* Rising Aromatic Oud Smoke Wisps */}
      <g className={animatedSmoke ? 'bm-logo-smoke' : undefined}>
        <path
          d="M32 28C32 24.5 28.8 23.2 29.4 19.6C30 16.4 33.4 15.2 32.3 11.2"
          stroke="url(#bmSmokeGrad)"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M27.2 29C26.4 26.2 24.3 25 25.1 21.8C25.7 19.4 27.6 18.2 27 15.6"
          stroke="url(#bmSmokeGrad)"
          strokeWidth="1.25"
          strokeLinecap="round"
          opacity="0.82"
        />
        <path
          d="M36.8 29C37.6 26.2 39.7 25 38.9 21.8C38.3 19.4 36.4 18.2 37 15.6"
          stroke="url(#bmSmokeGrad)"
          strokeWidth="1.25"
          strokeLinecap="round"
          opacity="0.82"
        />
      </g>

      {/* Glowing Oud Wood Ember inside Mabkhara Bowl */}
      <ellipse cx="32" cy="31.2" rx="4.4" ry="1.8" fill="#F0D8A3" opacity="0.92" />

      {/* Ornate Arabian Mabkhara (Bukhur Incense Burner) */}
      {/* Upper Crown Rim */}
      <path
        d="M22.5 31.5H41.5L39.2 38.5H24.8L22.5 31.5Z"
        fill="url(#bmGoldGrad)"
        fillOpacity="0.18"
        stroke="url(#bmGoldGrad)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Corner Finials */}
      <circle cx="22.3" cy="30.8" r="1.3" fill="#DCC18A" />
      <circle cx="41.7" cy="30.8" r="1.3" fill="#DCC18A" />
      {/* Sculpted Waist & Stem */}
      <path
        d="M27.2 38.5L29.5 42.5H34.5L36.8 38.5"
        stroke="url(#bmGoldGrad)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Diamond Accent on Mabkhara Body */}
      <path d="M32 33.2L34 35.1L32 37L30 35.1L32 33.2Z" fill="#DCC18A" />
      {/* Pedestal Base */}
      <path
        d="M25.2 47.2L29.4 42.5H34.6L38.8 47.2H25.2Z"
        fill="url(#bmGoldGrad)"
        fillOpacity="0.22"
        stroke="url(#bmGoldGrad)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <line x1="23" y1="49.2" x2="41" y2="49.2" stroke="url(#bmGoldGrad)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function GeometricDivider({ dark = false }: { dark?: boolean }) {
  return (
    <div className="flex items-center gap-3 my-4" aria-hidden="true">
      <div className={`h-px flex-1 ${dark ? 'bg-[#C6A15B]/30' : 'bg-[#0B3027]/15'}`} />
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path
          d="M8 1L10.2 5.8L15 8L10.2 10.2L8 15L5.8 10.2L1 8L5.8 5.8L8 1Z"
          stroke="#C6A15B"
          strokeWidth="1"
        />
      </svg>
      <div className={`h-px flex-1 ${dark ? 'bg-[#C6A15B]/30' : 'bg-[#0B3027]/15'}`} />
    </div>
  );
}

interface LuxuryImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function LuxuryImage({ src, alt, className = '', fallbackTitle }: LuxuryImageProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolvePublicAssetUrl(src);

  if (!resolvedSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0B3027] via-[#123D31] to-[#0B3027] text-[#DCC18A] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <BrandEmblem className="w-12 h-12 mb-3 opacity-85" />
        <span className="font-display text-sm tracking-wide text-[#F8F5ED]">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
