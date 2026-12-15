import React, { useState } from 'react';
import {
  Activity,
  Building2,
  Database,
  ExternalLink,
  Factory,
  FileCheck2,
  FileSignature,
  FileText,
  FolderOpen,
  Globe,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Phone,
  Settings,
  Shield,
  Users,
  UserSquare2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTranslations } from '../../data/translations';
import type { AdminRole } from '../../types/site';
import { canRolePerform } from '../../utils/agreementUtils';
import { BrandEmblem } from '../BrandMark';
import { AgreementManager } from './agreements/AgreementManager';
import {
  type AdminModuleId,
  CompanyProfilePanel,
  DashboardOverviewPanel,
  WebsiteContentPanel,
} from './sections/OverviewAndProfile';
import {
  GalleryManagerPanel,
  MediaLibraryPanel,
  ProductionManagerPanel,
  ProductsManagerPanel,
} from './sections/CatalogAndProduction';
import { LegalityManagerPanel, PartnerLeadsPanel } from './sections/LegalityAndPartners';
import {
  ActivityLogPanel,
  ContactManagerPanel,
  SettingsManagerPanel,
  UsersManagerPanel,
} from './sections/SystemAndContacts';

const ROLE_LABELS: Record<AdminRole, { id: string; ar: string }> = {
  super_admin: { id: 'Super Admin', ar: 'مشرف عام (Super Admin)' },
  admin: { id: 'Admin', ar: 'مدير (Admin)' },
  editor: { id: 'Editor', ar: 'محرر (Editor)' },
};

export function AdminDashboard() {
  const { lang, toggleLang, navigate, adminSession, signOutAdmin, state } = useApp();
  const t = getTranslations(lang);
  const [activeModule, setActiveModule] = useState<AdminModuleId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const role: AdminRole = adminSession?.role || 'editor';
  const canManageUsers = canRolePerform(role, 'manage_users');
  const canManageSettings = canRolePerform(role, 'manage_settings');
  const canManageLegality = canRolePerform(role, 'manage_legality');

  const menuItems: Array<{
    id: AdminModuleId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    visible?: boolean;
  }> = [
    { id: 'dashboard', label: t.admin.menu.dashboard, icon: LayoutDashboard, visible: true },
    { id: 'agreements', label: t.admin.menu.agreements, icon: FileSignature, badge: state.agreements.length, visible: true },
    { id: 'profile', label: t.admin.menu.profile, icon: Building2, visible: true },
    { id: 'products', label: t.admin.menu.products, icon: Package, badge: state.products.length, visible: true },
    { id: 'production', label: t.admin.menu.production, icon: Factory, visible: true },
    { id: 'media', label: t.admin.menu.media, icon: FolderOpen, badge: state.mediaLibrary.length, visible: true },
    { id: 'gallery', label: t.admin.menu.gallery, icon: Images, visible: true },
    { id: 'legality', label: t.admin.menu.legality, icon: FileCheck2, visible: canManageLegality },
    { id: 'leads', label: t.admin.menu.leads, icon: UserSquare2, badge: state.inquiries.length, visible: true },
    { id: 'content', label: t.admin.menu.content, icon: FileText, visible: true },
    { id: 'contact', label: t.admin.menu.contact, icon: Phone, visible: canManageLegality },
    { id: 'settings', label: t.admin.menu.settings, icon: Settings, visible: canManageSettings },
    { id: 'users', label: t.admin.menu.users, icon: Users, badge: state.users.length, visible: canManageUsers },
    { id: 'activity', label: t.admin.menu.activity, icon: Activity, visible: true },
  ];

  const visibleMenu = menuItems.filter((item) => item.visible !== false);

  const handleSelectModule = (id: AdminModuleId) => {
    setActiveModule(id);
    setSidebarOpen(false);
  };

  const activeLabel = visibleMenu.find((m) => m.id === activeModule)?.label ?? t.admin.menu.dashboard;

  return (
    <div className="min-h-screen flex bg-[#F8F5ED] text-[#202522]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Deep Emerald Admin Sidebar */}
      <aside
        aria-label="Admin Navigation"
        className={`no-print fixed inset-y-0 z-50 w-68 bg-[#0B3027] text-[#F8F5ED] border-e border-[#C6A15B]/20 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen
            ? 'translate-x-0'
            : lang === 'ar'
              ? 'translate-x-full lg:translate-x-0'
              : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#C6A15B]/20 shrink-0">
          <div className="flex items-center gap-2.5">
            <BrandEmblem className="w-6 h-6" />
            <span className="font-display text-sm font-semibold tracking-[0.08em] text-white whitespace-nowrap">
              {t.brand}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded hover:bg-[#123D31]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {visibleMenu.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectModule(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-xs font-medium rounded-md transition-colors ${
                  active
                    ? 'bg-[#123D31] text-[#DCC18A] border border-[#C6A15B]/35'
                    : 'text-[#F8F5ED]/80 hover:bg-[#123D31]/60 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0 text-[#C6A15B]" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && (
                  <span className="text-[11px] tabular-nums text-[#DCC18A]/85 shrink-0">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#C6A15B]/20 space-y-2.5 shrink-0">
          <div className="px-2 space-y-0.5">
            <p className="text-xs font-semibold text-white truncate">
              {adminSession?.name}
            </p>
            <p className="text-[11px] text-[#DCC18A]/80 truncate">
              {adminSession?.email}
            </p>
            <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#C6A15B] pt-0.5">
              <Shield className="w-3 h-3" aria-hidden="true" />
              <span>{ROLE_LABELS[role][lang]}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signOutAdmin()}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#F8F5ED] border border-[#C6A15B]/30 rounded-md hover:bg-[#123D31]"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.admin.logout}</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Workspace Header */}
        <header className="no-print sticky top-0 z-30 h-16 bg-white border-b border-[#0B3027]/12 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-md border border-[#0B3027]/15 text-[#0B3027]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] text-[#202522]/60 truncate">
                Admin · {ROLE_LABELS[role][lang]} / {activeLabel}
              </p>
              <h1 className="font-display text-lg font-semibold text-[#0B3027] truncate">
                {activeLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0B3027] border border-[#0B3027]/20 rounded-md hover:bg-[#F8F5ED] whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'id' ? t.nav.switchToArabic : t.nav.switchToIndonesian}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md hover:bg-[#123D31] whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#C6A15B]" aria-hidden="true" />
              <span>{t.admin.viewPublicSite}</span>
            </button>
          </div>
        </header>

        <main className="agreement-a4-shell flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* Persistent Backend Notice */}
          <div className="no-print bg-white border border-[#C6A15B]/45 rounded-lg px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5 text-xs text-[#202522]/85">
              <Database className="w-4 h-4 text-[#0B3027] shrink-0" aria-hidden="true" />
              <span>
                <strong className="text-[#0B3027]">
                  {lang === 'ar' ? 'التخزين الدائم نشط:' : 'Backend Penyimpanan Permanen Aktif:'}
                </strong>{' '}
                {lang === 'ar'
                  ? 'التعديلات المنشورة تظهر مباشرة في الموقع العام، بينما تبقى الاتفاقيات والوثائق الموقّعة خاصة بالمشرفين فقط.'
                  : 'Perubahan yang dipublikasikan langsung tampil di website publik. Perjanjian kerja sama dan dokumen bertanda tangan bersifat privat dan tidak dapat diakses pengunjung.'}
              </span>
            </div>
          </div>

          {activeModule === 'dashboard' && <DashboardOverviewPanel onSelectModule={handleSelectModule} />}
          {activeModule === 'agreements' && <AgreementManager />}
          {activeModule === 'profile' && <CompanyProfilePanel />}
          {activeModule === 'products' && <ProductsManagerPanel />}
          {activeModule === 'production' && <ProductionManagerPanel />}
          {activeModule === 'gallery' && <GalleryManagerPanel />}
          {activeModule === 'media' && <MediaLibraryPanel />}
          {activeModule === 'legality' && canManageLegality && <LegalityManagerPanel />}
          {activeModule === 'leads' && <PartnerLeadsPanel />}
          {activeModule === 'content' && <WebsiteContentPanel />}
          {activeModule === 'contact' && canManageLegality && <ContactManagerPanel />}
          {activeModule === 'settings' && canManageSettings && <SettingsManagerPanel />}
          {activeModule === 'users' && canManageUsers && <UsersManagerPanel />}
          {activeModule === 'activity' && <ActivityLogPanel />}
        </main>
      </div>
    </div>
  );
}
