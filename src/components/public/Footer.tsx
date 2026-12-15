import React, { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTranslations } from '../../data/translations';
import { BrandEmblem } from '../BrandMark';

export function Footer() {
  const { lang, state, navigate } = useApp();
  const t = getTranslations(lang);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const featuredProducts = state.products.filter((p) => p.published).slice(0, 4);

  return (
    <footer className="bg-[#0B3027] text-[#F8F5ED] border-t border-[#C6A15B]/25">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#C6A15B]/20">
          {/* Brand & Short Profile */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2.5">
              <BrandEmblem className="w-7 h-7" />
              <span className="font-display text-lg font-semibold tracking-[0.08em] text-white">
                {t.brand}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-[#F8F5ED]/75">
              {state.hero.description[lang]}
            </p>
            <p className="text-xs text-[#DCC18A]">
              {t.hero.saudiRegions}
            </p>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold text-[#DCC18A]">{t.footer.navTitle}</h3>
            <ul className="space-y-2 text-sm text-[#F8F5ED]/80">
              <li>
                <button type="button" onClick={() => navigate('/', 'beranda')} className="hover:text-[#DCC18A]">
                  {t.nav.home}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/', 'tentang-kami')} className="hover:text-[#DCC18A]">
                  {t.nav.about}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/', 'produksi')} className="hover:text-[#DCC18A]">
                  {t.nav.production}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/legalitas')} className="hover:text-[#DCC18A]">
                  {t.nav.legality}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/', 'galeri')} className="hover:text-[#DCC18A]">
                  {t.gallery.kicker}
                </button>
              </li>
            </ul>
          </div>

          {/* Products */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold text-[#DCC18A]">{t.footer.productsTitle}</h3>
            <ul className="space-y-2 text-sm text-[#F8F5ED]/80">
              {featuredProducts.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => navigate('/', 'produk')}
                    className="text-start hover:text-[#DCC18A]"
                  >
                    {lang === 'ar' ? p.nameAr : p.nameId}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Partnership & Official Contact */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold text-[#DCC18A]">{t.footer.contactTitle}</h3>
            <div className="space-y-2 text-xs text-[#F8F5ED]/80 leading-relaxed">
              <p>{state.contact.email}</p>
              <p>{state.contact.whatsapp}</p>
              <p>{state.contact.companyAddress[lang]}</p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/', 'formulir-kerja-sama')}
                className="text-xs font-semibold text-[#C6A15B] hover:text-[#DCC18A] underline underline-offset-4"
              >
                {t.hero.startPartnership}
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Discreet Admin Link */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#F8F5ED]/65">
          <p>{t.footer.copyright}</p>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="hover:text-[#DCC18A] transition-colors"
            >
              {t.footer.privacyPolicy}
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/login')}
              className="inline-flex items-center gap-1.5 hover:text-[#DCC18A] transition-colors"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.footer.adminPortal}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Privacy Policy Modal */}
      {privacyOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPrivacyOpen(false)}
        >
          <div
            className="bg-[#F8F5ED] text-[#202522] w-full max-w-lg rounded-lg border border-[#C6A15B]/40 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#0B3027] text-[#F8F5ED]">
              <h3 id="privacy-modal-title" className="font-display text-lg font-semibold">
                {t.footer.privacyModalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setPrivacyOpen(false)}
                aria-label="Close"
                className="w-8 h-8 inline-flex items-center justify-center rounded hover:bg-[#123D31]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm leading-relaxed text-[#202522]/85">
                {t.footer.privacyModalBody}
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setPrivacyOpen(false)}
                  className="px-4 py-2 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
