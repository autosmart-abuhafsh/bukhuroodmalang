import React from 'react';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTranslations } from '../../data/translations';
import { LuxuryImage } from '../BrandMark';
import { HeroSmokeOverlay } from './LivingAtmosphere';

export function HeroSection() {
  const { lang, state, navigate } = useApp();
  const t = getTranslations(lang);
  const { hero } = state;
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <section
      id="beranda"
      className="relative overflow-hidden bg-[#0B3027] text-[#F8F5ED] bg-arabesque-subtle"
    >
      {/* Ambient Hero Photograph with Measured Scrim */}
      <div className="absolute inset-0 pointer-events-none">
        <LuxuryImage
          src={hero.imageUrl}
          alt={hero.brandTitle[lang]}
          className="w-full h-full object-cover object-center opacity-50"
          fallbackTitle={hero.brandTitle[lang]}
        />
        <div
          className={
            lang === 'ar'
              ? 'absolute inset-0 bg-gradient-to-l from-[#0B3027] via-[#0B3027]/85 to-[#0B3027]/35'
              : 'absolute inset-0 bg-gradient-to-r from-[#0B3027] via-[#0B3027]/85 to-[#0B3027]/35'
          }
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B3027] via-transparent to-[#0B3027]/40" />
        <HeroSmokeOverlay />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Editorial Copy Column */}
          <div className="lg:col-span-7 space-y-6 animate-fade-up">
            <p className="text-xs sm:text-sm font-medium tracking-wide text-[#DCC18A]">
              {hero.originNote[lang]}
            </p>

            <div className="space-y-3">
              <p className="font-display text-lg sm:text-xl font-semibold tracking-[0.12em] text-[#C6A15B]">
                {hero.brandTitle[lang]}
              </p>
              <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.35rem] font-semibold leading-[1.14] text-[#FFFFFF]">
                {hero.headline[lang]}
              </h1>
            </div>

            <p className="text-base sm:text-lg leading-relaxed text-[#F8F5ED]/85 max-w-2xl">
              {hero.description[lang]}
            </p>

            {/* Action Hierarchy: 1 primary CTA, 1 secondary outline, 1 clean text link */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('/', 'produk')}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold bg-[#C6A15B] text-[#0B3027] rounded-md hover:bg-[#DCC18A] transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>{t.hero.exploreProducts}</span>
                <ArrowIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/', 'formulir-kerja-sama')}
                className="inline-flex items-center justify-center px-6 py-3.5 text-sm font-medium text-[#F8F5ED] border border-[#C6A15B]/55 rounded-md hover:bg-[#123D31] hover:border-[#DCC18A] transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15B]"
              >
                {t.hero.startPartnership}
              </button>

              <button
                type="button"
                onClick={() => navigate('/', 'kontak')}
                className="inline-flex items-center justify-center px-4 py-3 text-sm font-medium text-[#DCC18A] hover:text-white underline underline-offset-4 decoration-[#C6A15B]/50 transition-colors duration-150 whitespace-nowrap"
              >
                {t.hero.contactUs}
              </button>
            </div>
          </div>

          {/* Framed Luxury Product Showcase Card */}
          <div className="lg:col-span-5 animate-fade-up-delayed">
            <div className="relative p-2.5 border border-[#C6A15B]/35 bg-[#123D31]/65 rounded-lg">
              <div className="aspect-[4/3] overflow-hidden rounded-md bg-[#0B3027]">
                <LuxuryImage
                  src={hero.imageUrl}
                  alt={hero.headline[lang]}
                  className="w-full h-full object-cover"
                  fallbackTitle={hero.brandTitle[lang]}
                />
              </div>
              <div className="pt-4 pb-2 px-2 flex flex-col gap-1 border-t border-[#C6A15B]/20 mt-3">
                <span className="text-xs font-medium text-[#DCC18A]">
                  {t.hero.saudiRegionsLabel}
                </span>
                <span className="text-sm text-[#F8F5ED]/90">
                  {t.hero.saudiRegions}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
