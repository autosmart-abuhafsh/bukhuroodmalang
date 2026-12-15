import React, { useState } from 'react';
import { Globe, Menu, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTranslations } from '../../data/translations';
import { BrandEmblem } from '../BrandMark';

export function Navbar() {
  const { lang, toggleLang, route, navigate } = useApp();
  const t = getTranslations(lang);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ label: string; action: () => void; active?: boolean }> = [
    { label: t.nav.home, action: () => navigate('/', 'beranda'), active: route === '/' },
    { label: t.nav.about, action: () => navigate('/', 'tentang-kami') },
    { label: t.nav.products, action: () => navigate('/', 'produk') },
    { label: t.nav.production, action: () => navigate('/', 'produksi') },
    { label: t.nav.legality, action: () => navigate('/legalitas'), active: route === '/legalitas' },
    { label: t.nav.partnership, action: () => navigate('/', 'kerja-sama') },
    { label: t.nav.contact, action: () => navigate('/', 'kontak') },
  ];

  const handleNavClick = (fn: () => void) => {
    setMobileOpen(false);
    fn();
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0B3027]/95 backdrop-blur-md border-b border-[#C6A15B]/20 text-[#F8F5ED]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick(() => navigate('/', 'beranda'))}
          className="flex items-center gap-2.5 text-start whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15B] rounded"
        >
          <BrandEmblem className="w-7 h-7 shrink-0" />
          <span className="font-display text-base sm:text-lg font-semibold tracking-[0.06em] text-[#F8F5ED]">
            {t.brand}
          </span>
        </button>

        {/* Zone 2: Primary Desktop Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden xl:flex items-center gap-6 text-[13px] font-medium text-[#F8F5ED]/85"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNavClick(item.action)}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#DCC18A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15B] rounded ${
                item.active ? 'text-[#DCC18A]' : ''
              }`}
            >
              {item.label}
              {item.active && (
                <span className="absolute inset-x-0 -bottom-0.5 h-px bg-[#C6A15B]" aria-hidden="true" />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Language Switcher + Primary Contact Action */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            aria-label={lang === 'id' ? 'Ubah bahasa ke Arab' : 'تغيير اللغة إلى الإندونيسية'}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#DCC18A] border border-[#C6A15B]/35 rounded-md hover:bg-[#123D31] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15B]"
          >
            <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{lang === 'id' ? t.nav.switchToArabic : t.nav.switchToIndonesian}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavClick(() => navigate('/', 'formulir-kerja-sama'))}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold bg-[#C6A15B] text-[#0B3027] rounded-md hover:bg-[#DCC18A] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {t.nav.contactCta}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={mobileOpen}
            className="xl:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#C6A15B]/30 text-[#F8F5ED] hover:bg-[#123D31] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#C6A15B]/20 bg-[#0B3027] px-4 py-4">
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item.action)}
                className={`w-full text-start px-3 py-3 text-sm font-medium rounded-md transition-colors ${
                  item.active
                    ? 'bg-[#123D31] text-[#DCC18A]'
                    : 'text-[#F8F5ED]/90 hover:bg-[#123D31]/70 hover:text-[#DCC18A]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-3 mt-2 border-t border-[#C6A15B]/15">
              <button
                type="button"
                onClick={() => handleNavClick(() => navigate('/', 'formulir-kerja-sama'))}
                className="w-full py-3 px-4 text-sm font-semibold bg-[#C6A15B] text-[#0B3027] rounded-md hover:bg-[#DCC18A] transition-colors"
              >
                {t.nav.contactCta}
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
