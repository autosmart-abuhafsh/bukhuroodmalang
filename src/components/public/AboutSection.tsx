import React from 'react';
import { useApp } from '../../context/AppContext';
import { getTranslations } from '../../data/translations';
import { ASSETS } from '../../data/seedData';
import { GeometricDivider, LuxuryImage } from '../BrandMark';

export function AboutSection() {
  const { lang, state } = useApp();
  const t = getTranslations(lang);
  const { companyProfile } = state;

  const pillars = [
    { num: '01', label: t.about.focusLabel, text: companyProfile.productionFocus[lang] },
    { num: '02', label: t.about.qualityLabel, text: companyProfile.qualityCommitment[lang] },
    { num: '03', label: t.about.partnershipLabel, text: companyProfile.partnershipCommitment[lang] },
  ];

  return (
    <section id="tentang-kami" className="py-20 lg:py-28 bg-[#F8F5ED] text-[#202522]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="max-w-3xl mb-14">
          <p className="text-sm font-semibold text-[#0B3027] mb-2">{t.about.kicker}</p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B3027] leading-tight">
            {t.about.title}
          </h2>
          <GeometricDivider />
        </div>

        {/* Asymmetric Editorial Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between gap-6">
            <div className="overflow-hidden rounded-lg border border-[#0B3027]/12 bg-[#0B3027] aspect-[4/3] lg:aspect-auto lg:flex-1">
              <LuxuryImage
                src={ASSETS.productionCraft}
                alt={t.about.originLabel}
                className="w-full h-full object-cover"
                fallbackTitle={t.brand}
              />
            </div>

            <div className="bg-[#0B3027] text-[#F8F5ED] p-6 sm:p-7 rounded-lg">
              <h3 className="font-display text-lg font-semibold text-[#DCC18A] mb-2">
                {t.about.originLabel}
              </h3>
              <p className="text-sm leading-relaxed text-[#F8F5ED]/85">
                {companyProfile.origin[lang]}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between gap-8">
            <div className="space-y-6 bg-white p-7 sm:p-9 rounded-lg border border-[#0B3027]/10">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#0B3027] mb-2.5">
                  {t.about.profileLabel}
                </h3>
                <p className="text-[15px] leading-relaxed text-[#202522]/85">
                  {companyProfile.summary[lang]}
                </p>
              </div>

              <div className="h-px bg-[#0B3027]/10" />

              <div>
                <h3 className="font-display text-xl font-semibold text-[#0B3027] mb-2.5">
                  {t.about.historyLabel}
                </h3>
                <p className="text-[15px] leading-relaxed text-[#202522]/85">
                  {companyProfile.history[lang]}
                </p>
              </div>

              <div className="h-px bg-[#0B3027]/10" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-display text-base font-semibold text-[#0B3027] mb-2">
                    {t.about.visionLabel}
                  </h4>
                  <p className="text-sm leading-relaxed text-[#202522]/80">
                    {companyProfile.vision[lang]}
                  </p>
                </div>
                <div>
                  <h4 className="font-display text-base font-semibold text-[#0B3027] mb-2">
                    {t.about.missionLabel}
                  </h4>
                  <p className="text-sm leading-relaxed text-[#202522]/80">
                    {companyProfile.mission[lang]}
                  </p>
                </div>
              </div>
            </div>

            {/* Production, Quality & Long-Term Commitment Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {pillars.map((item) => (
                <div
                  key={item.num}
                  className="bg-white p-6 rounded-lg border border-[#0B3027]/10 flex flex-col gap-2"
                >
                  <span className="text-xs font-semibold tabular-nums text-[#C6A15B]">
                    {item.num}.
                  </span>
                  <h4 className="font-display text-base font-semibold text-[#0B3027]">
                    {item.label}
                  </h4>
                  <p className="text-sm leading-relaxed text-[#202522]/75">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
