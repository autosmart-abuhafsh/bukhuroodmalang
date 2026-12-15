import React from 'react';
import { ArrowLeft, ArrowRight, FileCheck2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTranslations } from '../../data/translations';
import { GeometricDivider, LuxuryImage } from '../BrandMark';

export function StrengthsAndProductionSection() {
  const { lang, state, navigate } = useApp();
  const t = getTranslations(lang);
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <>
      {/* Company Strengths (Authentic, Non-Fabricated Claims) */}
      <section className="py-20 lg:py-24 bg-[#0B3027] text-[#F8F5ED] bg-arabesque-subtle">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-14">
            <p className="text-sm font-semibold text-[#DCC18A] mb-2">{t.strengths.kicker}</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              {t.strengths.title}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#F8F5ED]/80 leading-relaxed">
              {t.strengths.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {t.strengths.items.map((item) => (
              <div
                key={item.num}
                className="p-7 rounded-lg bg-[#123D31]/80 border border-[#C6A15B]/25 flex flex-col gap-3"
              >
                <span className="text-xs font-semibold tabular-nums text-[#C6A15B]">
                  {item.num}.
                </span>
                <h3 className="font-display text-xl font-semibold text-[#F8F5ED]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#F8F5ED]/80">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Production Process */}
      <section id="produksi" className="py-20 lg:py-28 bg-[#F8F5ED] text-[#202522]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-12">
            <p className="text-sm font-semibold text-[#0B3027] mb-2">{t.production.kicker}</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B3027]">
              {t.production.title}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#202522]/75 leading-relaxed">
              {t.production.subtitle}
            </p>
            <GeometricDivider />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {state.productionStages
              .slice()
              .sort((a, b) => a.order - b.order)
              .map((stage) => (
                <article
                  key={stage.id}
                  className="bg-white rounded-lg border border-[#0B3027]/12 overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#0B3027]">
                    <LuxuryImage
                      src={stage.imageUrl}
                      alt={stage.title[lang]}
                      className="w-full h-full object-cover"
                      fallbackTitle={stage.title[lang]}
                    />
                  </div>
                  <div className="p-6 flex flex-col gap-2 flex-1">
                    <span className="text-xs font-semibold tabular-nums text-[#C6A15B]">
                      {String(stage.order).padStart(2, '0')}.
                    </span>
                    <h3 className="font-display text-lg font-semibold text-[#0B3027]">
                      {stage.title[lang]}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#202522]/75">
                      {stage.description[lang]}
                    </p>
                  </div>
                </article>
              ))}
          </div>

          {/* Legality & Official Documents Bridge Band */}
          <div className="mt-16 p-8 sm:p-10 rounded-lg bg-[#0B3027] text-[#F8F5ED] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border border-[#C6A15B]/30">
            <div className="max-w-2xl space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#DCC18A]">
                <FileCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.legalityPreview.kicker}</span>
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                {t.legalityPreview.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#F8F5ED]/80">
                {t.legalityPreview.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/legalitas')}
              className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold bg-[#C6A15B] text-[#0B3027] rounded-md hover:bg-[#DCC18A] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{t.legalityPreview.cta}</span>
              <ArrowIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
