/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LayoutDashboard, LogOut } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/public/Navbar';
import { HeroSection } from './components/public/HeroSection';
import { AboutSection } from './components/public/AboutSection';
import { CatalogSection } from './components/public/CatalogSection';
import { StrengthsAndProductionSection } from './components/public/StrengthsAndProductionSection';
import { PartnershipSection } from './components/public/PartnershipSection';
import { GalleryAndContactSection } from './components/public/GalleryAndContactSection';
import { Footer } from './components/public/Footer';
import { LegalityPage } from './components/public/LegalityPage';
import { AdminLogin } from './components/admin/AdminLogin';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { ToastContainer } from './components/ToastContainer';
import { EntranceLoader } from './components/EntranceLoader';
import { ScrollAmbientOverlay, ScrollReveal } from './components/public/LivingAtmosphere';

function AdminQuickEditBar() {
  const { adminSession, navigate, signOutAdmin, lang } = useApp();
  if (!adminSession) return null;

  return (
    <div className="no-print fixed bottom-4 end-4 z-50 bg-[#0B3027]/95 text-[#F8F5ED] border border-[#C6A15B]/55 rounded-lg shadow-2xl px-3.5 py-2.5 flex items-center gap-3 backdrop-blur-md">
      <div className="text-xs leading-tight hidden sm:block">
        <p className="font-semibold text-[#DCC18A]">{adminSession.name}</p>
        <p className="text-[11px] text-[#F8F5ED]/70">
          {lang === 'ar' ? 'وضع الإدارة نشط' : 'Mode Admin Aktif'}
        </p>
      </div>
      <button
        type="button"
        onClick={() => navigate('/admin/dashboard')}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#C6A15B] text-[#0B3027] rounded-md hover:bg-[#DCC18A] transition-colors"
      >
        <LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{lang === 'ar' ? 'تعديل الموقع' : 'Edit Website'}</span>
      </button>
      <button
        type="button"
        onClick={() => void signOutAdmin()}
        aria-label={lang === 'ar' ? 'تسجيل الخروج' : 'Keluar Admin'}
        className="p-1.5 text-[#F8F5ED]/75 hover:text-white rounded-md hover:bg-[#123D31]"
      >
        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

function AppRouter() {
  const { route, adminSession, lang } = useApp();

  if (route === '/admin/login') {
    return <AdminLogin />;
  }

  if (route === '/admin/dashboard') {
    if (!adminSession) {
      return <AdminLogin />;
    }
    return <AdminDashboard />;
  }

  if (route === '/legalitas') {
    return (
      <div className="min-h-screen flex flex-col relative">
        <EntranceLoader lang={lang} disabled={Boolean(adminSession)} />
        <ScrollAmbientOverlay />
        <Navbar />
        <LegalityPage />
        <Footer />
        <AdminQuickEditBar />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative">
      <EntranceLoader lang={lang} disabled={Boolean(adminSession)} />
      <ScrollAmbientOverlay />
      <Navbar />
      <main className="flex-1 relative z-10">
        <HeroSection />
        <ScrollReveal>
          <AboutSection />
        </ScrollReveal>
        <ScrollReveal>
          <CatalogSection />
        </ScrollReveal>
        <ScrollReveal>
          <StrengthsAndProductionSection />
        </ScrollReveal>
        <ScrollReveal>
          <PartnershipSection />
        </ScrollReveal>
        <ScrollReveal>
          <GalleryAndContactSection />
        </ScrollReveal>
      </main>
      <Footer />
      <AdminQuickEditBar />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
      <ToastContainer />
    </AppProvider>
  );
}
