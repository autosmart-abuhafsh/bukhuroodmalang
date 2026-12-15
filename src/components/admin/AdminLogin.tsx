import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Globe, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTranslations } from '../../data/translations';
import { BrandEmblem } from '../BrandMark';

export function AdminLogin() {
  const { lang, toggleLang, navigate, authStatus, setupFirstAdmin, loginAdmin } = useApp();
  const t = getTranslations(lang);
  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  const isFirstRunSetup = Boolean(authStatus?.needsSetup);

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (isFirstRunSetup) {
      if (name.trim().length < 2) {
        setErrorMsg(lang === 'ar' ? 'يرجى إدخال الاسم الكامل.' : 'Nama lengkap minimal 2 karakter.');
        return;
      }
      const cleanId = username.trim();
      if (cleanId.length > 0 && cleanId.length < 3) {
        setErrorMsg(lang === 'ar' ? 'معرّف المشرف يجب أن يكون 3 أحرف على الأقل.' : 'Admin ID minimal 3 karakter.');
        return;
      }
      if (password.length < 8) {
        setErrorMsg(
          lang === 'ar' ? 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.' : 'Kata sandi minimal 8 karakter.'
        );
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg(lang === 'ar' ? 'تأكيد كلمة المرور غير متطابق.' : 'Konfirmasi kata sandi tidak cocok.');
        return;
      }
      setSubmitting(true);
      try {
        await setupFirstAdmin({
          name: name.trim(),
          username: cleanId || undefined,
          email: email.trim(),
          password,
        });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat akun Super Admin.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!identifier.trim() || !password) {
      setErrorMsg(
        lang === 'ar'
          ? 'معرّف المشرف أو البريد الإلكتروني وكلمة المرور مطلوبة.'
          : 'Admin ID / Email dan kata sandi wajib diisi.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await loginAdmin({ identifier: identifier.trim(), password });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Login gagal. Periksa kembali ID/Email dan kata sandi Anda.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B3027] bg-arabesque-subtle flex flex-col justify-between p-4 sm:p-8 text-[#F8F5ED]">
      {/* Top Bar */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#DCC18A] hover:text-white"
        >
          <BackIcon className="w-4 h-4" aria-hidden="true" />
          <span>{t.admin.backToSite}</span>
        </button>

        <button
          type="button"
          onClick={toggleLang}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#DCC18A] border border-[#C6A15B]/35 rounded-md hover:bg-[#123D31]"
        >
          <Globe className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{lang === 'id' ? t.nav.switchToArabic : t.nav.switchToIndonesian}</span>
        </button>
      </div>

      {/* Centered Auth Card */}
      <main className="w-full max-w-md mx-auto my-8 bg-[#F8F5ED] text-[#202522] rounded-lg border border-[#C6A15B]/45 overflow-hidden shadow-2xl">
        <div className="bg-[#123D31] text-[#F8F5ED] px-6 sm:px-7 py-6 space-y-2 border-b border-[#C6A15B]/30">
          <div className="flex items-center gap-2.5">
            <BrandEmblem className="w-9 h-9" animatedSmoke />
            <span className="font-display text-base font-semibold tracking-[0.08em]">
              {t.brand}
            </span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-white">
            {isFirstRunSetup
              ? lang === 'ar'
                ? 'تفعيل حساب المشرف العام الأول'
                : 'Aktivasi Akun Super Admin Pertama'
              : t.admin.loginTitle}
          </h1>
          <p className="text-xs text-[#F8F5ED]/80 leading-relaxed">
            {isFirstRunSetup
              ? lang === 'ar'
                ? 'أنشئ معرّف المشرف (Admin ID) وكلمة المرور لمرة واحدة لتأمين لوحة التحكم وتعديل جميع محتويات الموقع.'
                : 'Buat Admin ID, email, dan kata sandi Super Admin pertama Anda untuk mengedit seluruh konten website, produk, media, dan perjanjian.'
              : lang === 'ar'
                ? 'سجّل الدخول باستخدام معرّف المشرف (Admin ID) أو البريد الإلكتروني وكلمة المرور لتعديل الموقع.'
                : 'Masuk dengan Admin ID (username) atau Email dan kata sandi untuk mengelola seluruh isi website.'}
          </p>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          {isFirstRunSetup ? (
            <div className="p-4 rounded-md bg-white border border-[#C6A15B]/55 flex items-start gap-2.5">
              <KeyRound className="w-4 h-4 text-[#946F2D] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#0B3027]">
                  {lang === 'ar' ? 'إعداد الأمان الأولي' : 'Klaim Awal Super Admin'}
                </p>
                <p className="text-[11px] leading-relaxed text-[#202522]/75">
                  {lang === 'ar'
                    ? 'بعد إنشاء الحساب الأول، سيُغلق هذا النموذج تلقائياً ويمكنك إضافة حسابات Admin و Editor من داخل لوحة التحكم.'
                    : 'Setelah akun Super Admin dibuat, Anda bisa login menggunakan Admin ID atau Email + Kata Sandi kapan saja untuk mengedit isi website.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-md bg-white border border-[#0B3027]/12 flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-[#0B3027] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[11px] leading-relaxed text-[#202522]/75">
                {lang === 'ar'
                  ? 'الدخول محمي بصلاحيات Super Admin و Admin و Editor مع حفظ دائم للبيانات.'
                  : 'Autentikasi terlindungi (Super Admin, Admin, Editor) — gunakan Admin ID atau Email resmi Anda.'}
              </p>
            </div>
          )}

          {errorMsg && (
            <div role="alert" className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isFirstRunSetup ? (
              <>
                <div>
                  <label htmlFor="admin-name" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                    {t.admin.nameLabel}
                  </label>
                  <input
                    id="admin-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={lang === 'ar' ? 'اسم المشرف العام' : 'Nama Lengkap Super Admin'}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                  />
                </div>

                <div>
                  <label htmlFor="admin-username" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                    {lang === 'ar' ? 'معرّف المشرف (Admin ID)' : 'Admin ID (Username Login)'}
                  </label>
                  <input
                    id="admin-username"
                    type="text"
                    required
                    minLength={3}
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="contoh: admin_bukhur"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                  />
                </div>

                <div>
                  <label htmlFor="admin-email" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                    {t.admin.emailLabel}
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@bukhurmalang.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                  />
                </div>
              </>
            ) : (
              <div>
                <label htmlFor="admin-identifier" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                  {lang === 'ar' ? 'معرّف المشرف (Admin ID) أو البريد الإلكتروني' : 'Admin ID atau Email'}
                </label>
                <input
                  id="admin-identifier"
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin_bukhur atau admin@bukhurmalang.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                />
              </div>
            )}

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                {lang === 'ar' ? 'كلمة المرور' : 'Kata Sandi'}
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={isFirstRunSetup ? 8 : 1}
                  autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isFirstRunSetup ? 'Minimal 8 karakter' : '••••••••'}
                  className="w-full ps-3.5 pe-10 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 p-1 text-[#0B3027]/60 hover:text-[#0B3027]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isFirstRunSetup && (
              <div>
                <label htmlFor="admin-password-confirm" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                  {lang === 'ar' ? 'تأكيد كلمة المرور' : 'Konfirmasi Kata Sandi'}
                </label>
                <input
                  id="admin-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md hover:bg-[#123D31] disabled:opacity-60 transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-[#C6A15B]" aria-hidden="true" />
              <span>
                {submitting
                  ? lang === 'ar'
                    ? 'جاري التحقق...'
                    : 'Memproses...'
                  : isFirstRunSetup
                    ? lang === 'ar'
                      ? 'إنشاء وتفعيل حساب Super Admin'
                      : 'Aktifkan Akun Super Admin'
                    : lang === 'ar'
                      ? 'تسجيل الدخول إلى لوحة التحكم'
                      : 'Masuk ke Dashboard Admin'}
              </span>
            </button>
          </form>
        </div>
      </main>

      <div className="text-center text-[11px] text-[#F8F5ED]/60">
        {t.footer.copyright}
      </div>
    </div>
  );
}
