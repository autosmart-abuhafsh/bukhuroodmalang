import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTranslations } from '../../data/translations';
import type { Product, ProductCategory } from '../../types/site';
import { filterPublicProducts } from '../../utils/validators';
import { GeometricDivider, LuxuryImage } from '../BrandMark';

export function CatalogSection() {
  const { lang, state, setPreselectedProduct, navigate } = useApp();
  const t = getTranslations(lang);
  const [activeCategory, setActiveCategory] = useState<ProductCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const visibleProducts = useMemo(
    () => filterPublicProducts(state.products, activeCategory, searchQuery),
    [state.products, activeCategory, searchQuery]
  );

  const categories: Array<{ id: ProductCategory | 'all'; label: string }> = [
    { id: 'all', label: t.catalog.allCategories },
    { id: 'bukhur_kalimantan', label: t.catalog.categories.bukhur_kalimantan },
    { id: 'oud_chips', label: t.catalog.categories.oud_chips },
    { id: 'bukhur_blend', label: t.catalog.categories.bukhur_blend },
    { id: 'bulk_b2b', label: t.catalog.categories.bulk_b2b },
  ];

  const handleRequestQuote = (product: Product) => {
    const label = lang === 'ar' ? product.nameAr : product.nameId;
    setPreselectedProduct(`${label} (${product.code})`);
    setSelectedProduct(null);
    navigate('/', 'formulir-kerja-sama');
  };

  return (
    <section id="produk" className="py-20 lg:py-28 bg-white text-[#202522] border-y border-[#0B3027]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header & Search/Filter Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#0B3027] mb-2">{t.catalog.kicker}</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B3027]">
              {t.catalog.title}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#202522]/75 leading-relaxed">
              {t.catalog.subtitle}
            </p>
          </div>

          <div className="w-full lg:w-80">
            <label htmlFor="catalog-search" className="sr-only">
              {t.catalog.searchPlaceholder}
            </label>
            <div className="relative">
              <Search
                className={`w-4 h-4 text-[#0B3027]/50 absolute top-1/2 -translate-y-1/2 ${
                  lang === 'ar' ? 'right-3.5' : 'left-3.5'
                }`}
                aria-hidden="true"
              />
              <input
                id="catalog-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.catalog.searchPlaceholder}
                className={`w-full py-2.5 text-sm bg-[#F8F5ED] border border-[#0B3027]/15 rounded-md focus:outline-none focus:border-[#0B3027] ${
                  lang === 'ar' ? 'pr-10 pl-4' : 'pl-10 pr-4'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Interactive Category Segmented Filter Bar */}
        <div
          role="tablist"
          aria-label={t.catalog.kicker}
          className="flex flex-wrap items-center gap-2 p-1.5 bg-[#F8F5ED] border border-[#0B3027]/10 rounded-lg mb-10"
        >
          {categories.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors duration-150 whitespace-nowrap ${
                  active
                    ? 'bg-[#0B3027] text-[#F8F5ED]'
                    : 'text-[#202522]/75 hover:text-[#0B3027] hover:bg-white/70'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        {visibleProducts.length === 0 ? (
          <div className="py-16 text-center bg-[#F8F5ED] rounded-lg border border-[#0B3027]/10">
            <p className="text-base text-[#202522]/75 mb-4">{t.catalog.emptyResult}</p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all');
                setSearchQuery('');
              }}
              className="px-5 py-2.5 text-sm font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md hover:bg-[#123D31] transition-colors"
            >
              {t.catalog.resetSearch}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8" data-testid="catalog-grid">
            {visibleProducts.map((product) => (
              <article
                key={product.id}
                className="group bg-[#F8F5ED] rounded-lg border border-[#0B3027]/12 overflow-hidden flex flex-col"
              >
                {/* Large 4:3 Product Photography */}
                <div className="aspect-[4/3] overflow-hidden bg-[#0B3027]">
                  <LuxuryImage
                    src={product.imageUrl}
                    alt={lang === 'ar' ? product.nameAr : product.nameId}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    fallbackTitle={product.nameId}
                  />
                </div>

                {/* Clean Editorial Card Body (Zero-Pill Metadata Discipline) */}
                <div className="p-6 sm:p-7 flex flex-col flex-1 justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#0B3027]/75 tabular-nums">
                      <span className="font-semibold text-[#0B3027]">{product.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{t.catalog.categories[product.category]}</span>
                      {product.isDemo && state.settings.showDemoMarkers && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#946F2D]">{t.catalog.demoLabel}</span>
                        </>
                      )}
                    </div>

                    <div>
                      <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#0B3027]">
                        {lang === 'ar' ? product.nameAr : product.nameId}
                      </h3>
                      <p className="text-sm text-[#0B3027]/65 mt-0.5 font-arabic">
                        {lang === 'ar' ? product.nameId : product.nameAr}
                      </p>
                    </div>

                    <p className="text-sm leading-relaxed text-[#202522]/80">
                      {product.description[lang]}
                    </p>

                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#0B3027]/10 text-xs">
                      <div>
                        <dt className="font-semibold text-[#0B3027]/70 mb-0.5">{t.catalog.originLabel}</dt>
                        <dd className="text-[#202522]">{product.origin[lang]}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#0B3027]/70 mb-0.5">{t.catalog.aromaLabel}</dt>
                        <dd className="text-[#202522]">{product.aromaProfile[lang]}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#0B3027]/70 mb-0.5">{t.catalog.packagingLabel}</dt>
                        <dd className="text-[#202522]">{product.packagingSize[lang]}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#0B3027]/70 mb-0.5">{t.catalog.moqLabel}</dt>
                        <dd className="text-[#202522] tabular-nums">{product.moq[lang]}</dd>
                      </div>
                    </dl>
                  </div>

                  {/* Card Actions */}
                  <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#0B3027]/10">
                    <button
                      type="button"
                      onClick={() => handleRequestQuote(product)}
                      className="flex-1 min-w-[180px] py-2.5 px-4 text-xs sm:text-sm font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md hover:bg-[#123D31] transition-colors duration-150 whitespace-nowrap"
                    >
                      {t.catalog.requestQuote}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(product)}
                      className="py-2.5 px-4 text-xs sm:text-sm font-medium text-[#0B3027] border border-[#0B3027]/25 rounded-md hover:bg-white transition-colors duration-150 whitespace-nowrap"
                    >
                      {t.catalog.viewDetails}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Product Specification Modal */}
      {selectedProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="bg-[#F8F5ED] text-[#202522] w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-lg border border-[#C6A15B]/40"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#0B3027] text-[#F8F5ED]">
              <div>
                <p className="text-xs text-[#DCC18A] tabular-nums">{selectedProduct.code}</p>
                <h3 id="product-modal-title" className="font-display text-lg sm:text-xl font-semibold">
                  {lang === 'ar' ? selectedProduct.nameAr : selectedProduct.nameId}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label={t.catalog.closeModal}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#F8F5ED] hover:bg-[#123D31]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="aspect-[16/9] overflow-hidden rounded-md bg-[#0B3027]">
                <LuxuryImage
                  src={selectedProduct.imageUrl}
                  alt={selectedProduct.nameId}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-[#0B3027]/75 font-arabic">
                  {lang === 'ar' ? selectedProduct.nameId : selectedProduct.nameAr}
                </p>
                <p className="text-sm leading-relaxed text-[#202522]/85">
                  {selectedProduct.description[lang]}
                </p>
              </div>

              <GeometricDivider />

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="bg-white p-4 rounded-md border border-[#0B3027]/10">
                  <dt className="text-xs font-semibold text-[#0B3027] mb-1">{t.catalog.specsLabel}</dt>
                  <dd className="text-[#202522]/85">{selectedProduct.specifications[lang]}</dd>
                </div>
                <div className="bg-white p-4 rounded-md border border-[#0B3027]/10">
                  <dt className="text-xs font-semibold text-[#0B3027] mb-1">{t.catalog.originLabel}</dt>
                  <dd className="text-[#202522]/85">{selectedProduct.origin[lang]}</dd>
                </div>
                <div className="bg-white p-4 rounded-md border border-[#0B3027]/10">
                  <dt className="text-xs font-semibold text-[#0B3027] mb-1">{t.catalog.aromaLabel}</dt>
                  <dd className="text-[#202522]/85">{selectedProduct.aromaProfile[lang]}</dd>
                </div>
                <div className="bg-white p-4 rounded-md border border-[#0B3027]/10">
                  <dt className="text-xs font-semibold text-[#0B3027] mb-1">
                    {t.catalog.packagingLabel} / {t.catalog.moqLabel}
                  </dt>
                  <dd className="text-[#202522]/85">
                    {selectedProduct.packagingSize[lang]} — {selectedProduct.moq[lang]}
                  </dd>
                </div>
              </dl>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="px-4 py-2.5 text-sm font-medium text-[#0B3027] border border-[#0B3027]/20 rounded-md hover:bg-white"
                >
                  {t.catalog.closeModal}
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestQuote(selectedProduct)}
                  className="px-5 py-2.5 text-sm font-semibold bg-[#C6A15B] text-[#0B3027] rounded-md hover:bg-[#DCC18A]"
                >
                  {t.catalog.requestQuote}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
