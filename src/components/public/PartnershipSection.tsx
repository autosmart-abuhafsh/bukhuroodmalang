import React, { useEffect, useState } from 'react';
import { CheckCircle2, MapPin } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTranslations } from '../../data/translations';
import {
  type PartnershipFormErrors,
  type PartnershipFormValues,
  validatePartnershipForm,
} from '../../utils/validators';
import { GeometricDivider } from '../BrandMark';

const EMPTY_FORM: PartnershipFormValues = {
  fullName: '',
  companyName: '',
  country: 'Arab Saudi',
  city: '',
  email: '',
  whatsapp: '',
  businessType: '',
  productInterest: '',
  estimatedOrder: '',
  partnershipType: '',
  message: '',
};

export function PartnershipSection() {
  const { lang, state, preselectedProduct, setPreselectedProduct, submitInquiry } = useApp();
  const t = getTranslations(lang);
  const [values, setValues] = useState<PartnershipFormValues>({
    ...EMPTY_FORM,
    country: lang === 'ar' ? 'المملكة العربية السعودية' : 'Arab Saudi',
  });
  const [errors, setErrors] = useState<PartnershipFormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setValues((prev) => {
      if (prev.country === 'Arab Saudi' || prev.country === 'المملكة العربية السعودية') {
        return { ...prev, country: lang === 'ar' ? 'المملكة العربية السعودية' : 'Arab Saudi' };
      }
      return prev;
    });
  }, [lang]);

  useEffect(() => {
    if (preselectedProduct) {
      setValues((prev) => ({ ...prev, productInterest: preselectedProduct }));
      setSubmitted(false);
    }
  }, [preselectedProduct]);

  const handleChange = (field: keyof PartnershipFormValues, val: string) => {
    setValues((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validatePartnershipForm(values, t.form.errors);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      await submitInquiry({
        ...values,
        language: lang,
      });
      setSubmitted(true);
      setPreselectedProduct('');
      setValues({
        ...EMPTY_FORM,
        country: lang === 'ar' ? 'المملكة العربية السعودية' : 'Arab Saudi',
      });
      setErrors({});
    } catch {
      // Error toast is surfaced by AppContext
    } finally {
      setSubmitting(false);
    }
  };

  const publishedProducts = state.products.filter((p) => p.published);

  return (
    <section id="kerja-sama" className="py-20 lg:py-28 bg-white text-[#202522] border-t border-[#0B3027]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* Part 1: International Partnership Overview & Saudi Focus */}
        <div>
          <div className="max-w-3xl mb-12">
            <p className="text-sm font-semibold text-[#0B3027] mb-2">{t.partnership.kicker}</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B3027]">
              {t.partnership.title}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#202522]/75 leading-relaxed">
              {t.partnership.subtitle}
            </p>
            <GeometricDivider />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Saudi Regions & Target Partner Profiles */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-[#0B3027] text-[#F8F5ED] p-7 rounded-lg bg-arabesque-subtle border border-[#C6A15B]/30">
                <h3 className="font-display text-xl font-semibold text-[#DCC18A] mb-4">
                  {t.partnership.targetRegionsTitle}
                </h3>
                <ul className="space-y-3">
                  {t.partnership.regions.map((region) => (
                    <li
                      key={region}
                      className="flex items-center gap-3 text-sm text-[#F8F5ED] pb-3 border-b border-[#C6A15B]/15 last:border-b-0 last:pb-0"
                    >
                      <MapPin className="w-4 h-4 text-[#C6A15B] shrink-0" aria-hidden="true" />
                      <span>{region}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-[#F8F5ED] p-7 rounded-lg border border-[#0B3027]/12">
                <h3 className="font-display text-xl font-semibold text-[#0B3027] mb-4">
                  {t.partnership.partnerTypesTitle}
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#202522]">
                  {t.partnership.partnerTypes.map((partner, idx) => (
                    <li
                      key={partner}
                      className="flex items-baseline gap-2 py-2 border-b border-[#0B3027]/10"
                    >
                      <span className="text-xs font-semibold tabular-nums text-[#C6A15B]">
                        0{idx + 1}.
                      </span>
                      <span>{partner}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 6 Partnership Models */}
            <div className="lg:col-span-7">
              <h3 className="font-display text-xl font-semibold text-[#0B3027] mb-5">
                {t.partnership.modelsTitle}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {t.partnership.models.map((model, idx) => (
                  <div
                    key={model.title}
                    className="p-6 rounded-lg bg-[#F8F5ED] border border-[#0B3027]/10 flex flex-col gap-2"
                  >
                    <span className="text-xs font-semibold tabular-nums text-[#C6A15B]">
                      0{idx + 1}.
                    </span>
                    <h4 className="font-display text-base font-semibold text-[#0B3027]">
                      {model.title}
                    </h4>
                    <p className="text-sm leading-relaxed text-[#202522]/75">
                      {model.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Part 2: 8-Step Visual Partnership Process */}
        <div className="bg-[#F8F5ED] p-8 sm:p-10 rounded-lg border border-[#0B3027]/12">
          <div className="max-w-2xl mb-8">
            <p className="text-sm font-semibold text-[#0B3027] mb-1.5">{t.partnership.processKicker}</p>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B3027]">
              {t.partnership.processTitle}
            </h3>
          </div>

          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.partnership.steps.map((stepText, idx) => (
              <li
                key={stepText}
                className="bg-white p-5 rounded-md border border-[#0B3027]/10 flex flex-col gap-2.5"
              >
                <span className="text-lg font-display font-semibold tabular-nums text-[#C6A15B]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <p className="text-sm font-medium text-[#0B3027] leading-snug">
                  {stepText}
                </p>
              </li>
            ))}
          </ol>
        </div>

        {/* Part 3: Full 11-Field Bilingual Partnership Inquiry Form */}
        <div
          id="formulir-kerja-sama"
          className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
        >
          <div className="lg:col-span-4 space-y-4">
            <p className="text-sm font-semibold text-[#0B3027]">{t.form.kicker}</p>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B3027]">
              {t.form.title}
            </h3>
            <p className="text-sm leading-relaxed text-[#202522]/75">
              {t.form.subtitle}
            </p>
            <GeometricDivider />
            <p className="text-xs leading-relaxed text-[#0B3027]/75">
              {lang === 'ar'
                ? 'تُحفظ جميع طلبات الشراكة بسرية تامة ويتابعها فريق الأعمال الدولية لدينا مباشرة.'
                : 'Setiap pengajuan kerja sama dicatat langsung ke sistem internal kami untuk ditindaklanjuti secara profesional.'}
            </p>
          </div>

          <div className="lg:col-span-8 bg-[#F8F5ED] p-6 sm:p-8 rounded-lg border border-[#0B3027]/12">
            {submitted ? (
              <div className="py-10 px-4 text-center space-y-4" role="status" aria-live="polite">
                <CheckCircle2 className="w-12 h-12 text-[#0B3027] mx-auto" aria-hidden="true" />
                <h4 className="font-display text-2xl font-semibold text-[#0B3027]">
                  {t.form.successTitle}
                </h4>
                <p className="text-sm text-[#202522]/80 max-w-xl mx-auto leading-relaxed">
                  {t.form.successBody}
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-2 px-6 py-2.5 text-sm font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md hover:bg-[#123D31] transition-colors"
                >
                  {t.form.sendAnother}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Full Name */}
                  <div>
                    <label htmlFor="inq-fullName" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                      {t.form.fullName} *
                    </label>
                    <input
                      id="inq-fullName"
                      type="text"
                      value={values.fullName}
                      onChange={(e) => handleChange('fullName', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                    />
                    {errors.fullName && <p className="mt-1 text-xs text-red-700">{errors.fullName}</p>}
                  </div>

                  {/* Company Name */}
                  <div>
                    <label htmlFor="inq-companyName" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                      {t.form.companyName} *
                    </label>
                    <input
                      id="inq-companyName"
                      type="text"
                      value={values.companyName}
                      onChange={(e) => handleChange('companyName', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                    />
                    {errors.companyName && <p className="mt-1 text-xs text-red-700">{errors.companyName}</p>}
                  </div>

                  {/* Country */}
                  <div>
                    <label htmlFor="inq-country" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                      {t.form.country} *
                    </label>
                    <input
                      id="inq-country"
                      type="text"
                      value={values.country}
                      onChange={(e) => handleChange('country', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                    />
                    {errors.country && <p className="mt-1 text-xs text-red-700">{errors.country}</p>}
                  </div>

                  {/* City */}
                  <div>
                    <label htmlFor="inq-city" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                      {t.form.city} *
                    </label>
                    <input
                      id="inq-city"
                      type="text"
                      value={values.city}
                      onChange={(e) => handleChange('city', e.target.value)}
                      placeholder={lang === 'ar' ? 'الرياض / مكة / المدينة' : 'Riyadh / Makkah / Madinah'}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                    />
                    {errors.city && <p className="mt-1 text-xs text-red-700">{errors.city}</p>}
                  </div>

                  {/* Email */}
                  <div>
                    <label htmlFor="inq-email" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                      {t.form.email} *
                    </label>
                    <input
                      id="inq-email"
                      type="email"
                      value={values.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                    />
                    {errors.email && <p className="mt-1 text-xs text-red-700">{errors.email}</p>}
                  </div>

                  {/* WhatsApp */}
                  <div>
                    <label htmlFor="inq-whatsapp" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                      {t.form.whatsapp} *
                    </label>
                    <input
                      id="inq-whatsapp"
                      type="tel"
                      dir="ltr"
                      value={values.whatsapp}
                      onChange={(e) => handleChange('whatsapp', e.target.value)}
                      placeholder="+966 5X XXX XXXX"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                    />
                    {errors.whatsapp && <p className="mt-1 text-xs text-red-700">{errors.whatsapp}</p>}
                  </div>

                  {/* Business Type */}
                  <div>
                    <label htmlFor="inq-businessType" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                      {t.form.businessType} *
                    </label>
                    <select
                      id="inq-businessType"
                      value={values.businessType}
                      onChange={(e) => handleChange('businessType', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                    >
                      <option value="">{t.form.selectPlaceholder}</option>
                      {t.form.businessOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    {errors.businessType && <p className="mt-1 text-xs text-red-700">{errors.businessType}</p>}
                  </div>

                  {/* Partnership Type */}
                  <div>
                    <label htmlFor="inq-partnershipType" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                      {t.form.partnershipType} *
                    </label>
                    <select
                      id="inq-partnershipType"
                      value={values.partnershipType}
                      onChange={(e) => handleChange('partnershipType', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                    >
                      <option value="">{t.form.selectPlaceholder}</option>
                      {t.form.partnershipOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    {errors.partnershipType && <p className="mt-1 text-xs text-red-700">{errors.partnershipType}</p>}
                  </div>

                  {/* Product Interest */}
                  <div>
                    <label htmlFor="inq-productInterest" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                      {t.form.productInterest} *
                    </label>
                    <input
                      id="inq-productInterest"
                      list="bukhur-product-options"
                      type="text"
                      value={values.productInterest}
                      onChange={(e) => handleChange('productInterest', e.target.value)}
                      placeholder={t.form.selectPlaceholder}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                    />
                    <datalist id="bukhur-product-options">
                      {publishedProducts.map((p) => (
                        <option
                          key={p.id}
                          value={`${lang === 'ar' ? p.nameAr : p.nameId} (${p.code})`}
                        />
                      ))}
                    </datalist>
                    {errors.productInterest && <p className="mt-1 text-xs text-red-700">{errors.productInterest}</p>}
                  </div>

                  {/* Estimated Order Quantity */}
                  <div>
                    <label htmlFor="inq-estimatedOrder" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                      {t.form.estimatedOrder} *
                    </label>
                    <input
                      id="inq-estimatedOrder"
                      type="text"
                      value={values.estimatedOrder}
                      onChange={(e) => handleChange('estimatedOrder', e.target.value)}
                      placeholder={lang === 'ar' ? 'مثال: 20 كجم / طلب عينات أولية' : 'Contoh: 20 kg / paket sampel awal'}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                    />
                    {errors.estimatedOrder && <p className="mt-1 text-xs text-red-700">{errors.estimatedOrder}</p>}
                  </div>
                </div>

                {/* Additional Message */}
                <div>
                  <label htmlFor="inq-message" className="block text-xs font-semibold text-[#0B3027] mb-1.5">
                    {t.form.message}
                  </label>
                  <textarea
                    id="inq-message"
                    rows={4}
                    value={values.message}
                    onChange={(e) => handleChange('message', e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#0B3027]/20 rounded-md focus:outline-none focus:border-[#0B3027]"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto px-8 py-3.5 text-sm font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md hover:bg-[#123D31] disabled:opacity-60 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15B]"
                  >
                    {submitting
                      ? lang === 'ar'
                        ? 'جاري الإرسال...'
                        : 'Mengirim...'
                      : t.form.submitButton}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
