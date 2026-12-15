import React, { useMemo, useState } from 'react';
import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Play, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTranslations } from '../../data/translations';
import type { GalleryCategory, GalleryItem } from '../../types/site';
import { filterGalleryItems } from '../../utils/validators';
import { GeometricDivider, LuxuryImage } from '../BrandMark';

export function GalleryAndContactSection() {
  const { lang, state } = useApp();
  const t = getTranslations(lang);
  const [activeCat, setActiveCat] = useState<GalleryCategory | 'all'>('all');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const visibleGallery = useMemo(
    () => filterGalleryItems(state.gallery, activeCat),
    [state.gallery, activeCat]
  );

  const galleryTabs: Array<{ id: GalleryCategory | 'all'; label: string }> = [
    { id: 'all', label: t.gallery.all },
    { id: 'product_photo', label: t.gallery.categories.product_photo },
    { id: 'production_doc', label: t.gallery.categories.production_doc },
    { id: 'packaging', label: t.gallery.categories.packaging },
    { id: 'company_activity', label: t.gallery.categories.company_activity },
    { id: 'official_video', label: t.gallery.categories.official_video },
  ];

  const { contact } = state;

  return (
    <>
      {/* Photo & Video Gallery */}
      <section id="galeri" className="py-20 lg:py-28 bg-[#F8F5ED] text-[#202522] border-t border-[#0B3027]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-10">
            <p className="text-sm font-semibold text-[#0B3027] mb-2">{t.gallery.kicker}</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B3027]">
              {t.gallery.title}
            </h2>
            <GeometricDivider />
          </div>

          <div
            role="tablist"
            aria-label={t.gallery.kicker}
            className="flex flex-wrap items-center gap-2 p-1.5 bg-white border border-[#0B3027]/10 rounded-lg mb-8"
          >
            {galleryTabs.map((tab) => {
              const active = activeCat === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCat(tab.id)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0B3027] text-[#F8F5ED]'
                      : 'text-[#202522]/75 hover:text-[#0B3027] hover:bg-[#F8F5ED]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleGallery.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxItem(item)}
                className="group text-start bg-white rounded-lg border border-[#0B3027]/12 overflow-hidden flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15B]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0B3027]">
                  <LuxuryImage
                    src={item.mediaType === 'video' ? item.posterUrl || item.url : item.url}
                    alt={item.title[lang]}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    fallbackTitle={item.title[lang]}
                  />
                  {item.mediaType === 'video' && (
                    <div className="absolute inset-0 bg-[#0B3027]/45 flex items-center justify-center">
                      <span className="w-14 h-14 rounded-full bg-[#C6A15B] text-[#0B3027] flex items-center justify-center">
                        <Play className="w-6 h-6 fill-current" aria-hidden="true" />
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-5 space-y-1.5">
                  <p className="text-xs text-[#0B3027]/70">
                    {t.gallery.categories[item.category]}
                    {item.isDemo && state.settings.showDemoMarkers ? ' · DEMO' : ''}
                  </p>
                  <h3 className="font-display text-base font-semibold text-[#0B3027]">
                    {item.title[lang]}
                  </h3>
                  <p className="text-xs text-[#202522]/75 leading-relaxed">
                    {item.caption[lang]}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Lightbox Modal */}
        {lightboxItem && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lightboxItem.title[lang]}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
            onClick={() => setLightboxItem(null)}
          >
            <div
              className="bg-[#0B3027] text-[#F8F5ED] w-full max-w-3xl rounded-lg overflow-hidden border border-[#C6A15B]/35"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-[#C6A15B]/20">
                <div>
                  <p className="text-xs text-[#DCC18A]">
                    {t.gallery.categories[lightboxItem.category]}
                  </p>
                  <h4 className="font-display text-lg font-semibold">
                    {lightboxItem.title[lang]}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxItem(null)}
                  aria-label={t.gallery.closeLightbox}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-md hover:bg-[#123D31]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                {lightboxItem.mediaType === 'video' ? (
                  lightboxItem.url ? (
                    <video
                      controls
                      poster={lightboxItem.posterUrl}
                      className="w-full aspect-video rounded-md bg-black"
                      src={lightboxItem.url}
                    />
                  ) : (
                    <div className="relative aspect-video rounded-md overflow-hidden bg-[#123D31] flex flex-col items-center justify-center text-center p-8">
                      <LuxuryImage
                        src={lightboxItem.posterUrl || ''}
                        alt={lightboxItem.title[lang]}
                        className="absolute inset-0 w-full h-full object-cover opacity-30"
                      />
                      <div className="relative z-10 max-w-md space-y-3">
                        <Play className="w-10 h-10 text-[#C6A15B] mx-auto" />
                        <p className="text-sm text-[#F8F5ED] leading-relaxed">
                          {t.gallery.videoPreviewNote}
                        </p>
                      </div>
                    </div>
                  )
                ) : (
                  <div className="aspect-[16/10] overflow-hidden rounded-md bg-[#123D31]">
                    <LuxuryImage
                      src={lightboxItem.url}
                      alt={lightboxItem.title[lang]}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <p className="text-sm text-[#F8F5ED]/80">{lightboxItem.caption[lang]}</p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Official Contact Section (Admin-Configurable Placeholders) */}
      <section id="kontak" className="py-20 lg:py-28 bg-white text-[#202522] border-t border-[#0B3027]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-10">
            <p className="text-sm font-semibold text-[#0B3027] mb-2">{t.contact.kicker}</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B3027]">
              {t.contact.title}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#202522]/75">
              {t.contact.subtitle}
            </p>
            {contact.isPlaceholder && state.settings.showDemoMarkers && (
              <p className="mt-4 p-4 rounded-md bg-[#F8F5ED] border border-[#C6A15B]/45 text-xs text-[#0B3027]">
                {t.contact.placeholderNotice}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="p-6 rounded-lg bg-[#F8F5ED] border border-[#0B3027]/10 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0B3027]">
                <MessageCircle className="w-4 h-4 text-[#C6A15B]" aria-hidden="true" />
                <span>{t.contact.whatsappLabel}</span>
              </div>
              <p className="text-sm font-medium text-[#202522] break-words">{contact.whatsapp}</p>
            </div>

            <div className="p-6 rounded-lg bg-[#F8F5ED] border border-[#0B3027]/10 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0B3027]">
                <Mail className="w-4 h-4 text-[#C6A15B]" aria-hidden="true" />
                <span>{t.contact.emailLabel}</span>
              </div>
              <p className="text-sm font-medium text-[#202522] break-words">{contact.email}</p>
            </div>

            <div className="p-6 rounded-lg bg-[#F8F5ED] border border-[#0B3027]/10 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0B3027]">
                <Clock className="w-4 h-4 text-[#C6A15B]" aria-hidden="true" />
                <span>{t.contact.hoursLabel}</span>
              </div>
              <p className="text-sm text-[#202522]">{contact.operatingHours[lang]}</p>
            </div>

            <div className="p-6 rounded-lg bg-[#F8F5ED] border border-[#0B3027]/10 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0B3027]">
                <MapPin className="w-4 h-4 text-[#C6A15B]" aria-hidden="true" />
                <span>{t.contact.companyAddressLabel}</span>
              </div>
              <p className="text-sm text-[#202522] leading-relaxed">{contact.companyAddress[lang]}</p>
            </div>

            <div className="p-6 rounded-lg bg-[#F8F5ED] border border-[#0B3027]/10 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0B3027]">
                <MapPin className="w-4 h-4 text-[#C6A15B]" aria-hidden="true" />
                <span>{t.contact.productionAddressLabel}</span>
              </div>
              <p className="text-sm text-[#202522] leading-relaxed">{contact.productionAddress[lang]}</p>
            </div>

            <div className="p-6 rounded-lg bg-[#F8F5ED] border border-[#0B3027]/10 space-y-3">
              <div className="text-xs font-semibold text-[#0B3027]">{t.contact.socialLabel}</div>
              <ul className="space-y-1.5 text-sm text-[#202522]">
                <li>Instagram: {contact.instagram}</li>
                <li>Facebook: {contact.facebook}</li>
                <li>LinkedIn: {contact.linkedin}</li>
              </ul>
              <a
                href={contact.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3027] underline underline-offset-4 hover:text-[#946F2D]"
              >
                <span>{t.contact.openMaps}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
