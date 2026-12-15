import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Film,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { ASSETS } from '../../../data/seedData';
import { getTranslations } from '../../../data/translations';
import { fileToBase64 } from '../../../services/apiClient';
import type { GalleryCategory, MediaAsset, Product, ProductCategory, ProductionStage } from '../../../types/site';
import { canRolePerform } from '../../../utils/agreementUtils';
import { LuxuryImage } from '../../BrandMark';

const NEW_PRODUCT_TEMPLATE: Omit<Product, 'id' | 'updatedAt'> = {
  code: 'BM-NEW-005',
  nameId: '',
  nameAr: '',
  category: 'bukhur_kalimantan',
  imageUrl: ASSETS.productRoyal,
  description: { id: '', ar: '' },
  specifications: { id: '', ar: '' },
  origin: { id: 'Kalimantan, Indonesia', ar: 'كاليمانتان، إندونيسيا' },
  aromaProfile: { id: '', ar: '' },
  packagingSize: { id: '', ar: '' },
  moq: { id: '', ar: '' },
  published: true,
  isDemo: false,
};

export function ProductsManagerPanel() {
  const { lang, state, adminSession, addProduct, updateProduct, deleteProduct, uploadMediaFile } = useApp();
  const t = getTranslations(lang);
  const canPublish = canRolePerform(adminSession?.role || 'editor', 'publish_product');

  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [draft, setDraft] = useState<Omit<Product, 'id' | 'updatedAt'>>(NEW_PRODUCT_TEMPLATE);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory | 'all'>('all');
  const [publishFilter, setPublishFilter] = useState<'all' | 'published' | 'draft'>('all');

  const filteredProducts = state.products.filter((p) => {
    if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
    if (publishFilter === 'published' && !p.published) return false;
    if (publishFilter === 'draft' && p.published) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return [p.nameId, p.nameAr, p.code, p.aromaProfile.id, p.origin.id].join(' ').toLowerCase().includes(q);
  });

  const startNew = () => {
    setDraft({
      ...structuredClone(NEW_PRODUCT_TEMPLATE),
      code: `BM-KLM-00${state.products.length + 1}`,
      published: canPublish,
    });
    setEditingId('new');
  };

  const startEdit = (product: Product) => {
    const { id: _id, updatedAt: _u, ...rest } = product;
    setDraft(structuredClone(rest));
    setEditingId(product.id);
  };

  const handleProductPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const base64Data = await fileToBase64(file);
      const uploaded = await uploadMediaFile({
        fileName: file.name,
        mimeType: file.type,
        base64Data,
      });
      setDraft((prev) => ({ ...prev, imageUrl: uploaded.url }));
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.nameId.trim() || !draft.code.trim()) return;
    setSaving(true);
    try {
      if (editingId === 'new') {
        await addProduct({
          ...draft,
          nameAr: draft.nameAr.trim() || draft.nameId.trim(),
          description: {
            id: draft.description.id.trim() || '-',
            ar: draft.description.ar.trim() || draft.description.id.trim() || '-',
          },
        });
      } else if (editingId) {
        const existing = state.products.find((p) => p.id === editingId);
        if (existing) {
          await updateProduct({ ...existing, ...draft });
        }
      }
      setEditingId(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#0B3027]">
            {t.admin.menu.products} ({filteredProducts.length}/{state.products.length})
          </h3>
          <p className="text-xs text-[#202522]/70 mt-0.5">
            {lang === 'ar'
              ? 'أضف المنتجات أو عدّلها أو غيّر حالة النشر لتظهر مباشرة في الكتالوج العام.'
              : 'Tambah, edit, hapus, atau publikasikan produk — perubahan tersimpan permanen dan langsung tampil di website publik.'}
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md hover:bg-[#123D31]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{lang === 'ar' ? 'إضافة منتج جديد' : 'Tambah Produk'}</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-lg border border-[#0B3027]/12 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#0B3027]/45 absolute start-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === 'ar' ? 'ابحث باسم المنتج أو الرمز...' : 'Cari nama produk, kode, atau aroma...'}
            className="w-full ps-9 pe-3 py-2 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md focus:outline-none focus:border-[#0B3027]"
          />
        </div>
        <select
          aria-label="Filter kategori produk"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as ProductCategory | 'all')}
          className="px-3 py-2 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
        >
          <option value="all">{lang === 'ar' ? 'جميع الفئات' : 'Semua Kategori'}</option>
          <option value="bukhur_kalimantan">{t.catalog.categories.bukhur_kalimantan}</option>
          <option value="oud_chips">{t.catalog.categories.oud_chips}</option>
          <option value="bukhur_blend">{t.catalog.categories.bukhur_blend}</option>
          <option value="bulk_b2b">{t.catalog.categories.bulk_b2b}</option>
        </select>
        <select
          aria-label="Filter status publikasi"
          value={publishFilter}
          onChange={(e) => setPublishFilter(e.target.value as 'all' | 'published' | 'draft')}
          className="px-3 py-2 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
        >
          <option value="all">{lang === 'ar' ? 'كل الحالات' : 'Semua Status'}</option>
          <option value="published">{lang === 'ar' ? 'منشور' : 'Dipublikasikan'}</option>
          <option value="draft">{lang === 'ar' ? 'مسودة' : 'Draf'}</option>
        </select>
      </div>

      {editingId && (
        <form onSubmit={handleSave} className="bg-white p-6 rounded-lg border border-[#C6A15B]/50 space-y-4">
          <h4 className="font-display text-lg font-semibold text-[#0B3027]">
            {editingId === 'new'
              ? lang === 'ar'
                ? 'منتج جديد'
                : 'Tambah Produk Baru'
              : lang === 'ar'
                ? 'تعديل المنتج'
                : 'Edit Produk'}
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prod-nameId" className="block text-xs font-semibold text-[#0B3027] mb-1">
                Nama Produk (ID) *
              </label>
              <input
                id="prod-nameId"
                required
                type="text"
                value={draft.nameId}
                onChange={(e) => setDraft({ ...draft, nameId: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/20 rounded-md"
              />
            </div>

            <div>
              <label htmlFor="prod-nameAr" className="block text-xs font-semibold text-[#0B3027] mb-1">
                اسم المنتج (AR)
              </label>
              <input
                id="prod-nameAr"
                type="text"
                dir="rtl"
                value={draft.nameAr}
                onChange={(e) => setDraft({ ...draft, nameAr: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/20 rounded-md font-arabic"
              />
            </div>

            <div>
              <label htmlFor="prod-code" className="block text-xs font-semibold text-[#0B3027] mb-1">
                Kode Produk *
              </label>
              <input
                id="prod-code"
                required
                type="text"
                value={draft.code}
                onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/20 rounded-md font-mono"
              />
            </div>

            <div>
              <label htmlFor="prod-cat" className="block text-xs font-semibold text-[#0B3027] mb-1">
                Kategori
              </label>
              <select
                id="prod-cat"
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.value as ProductCategory })}
                className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/20 rounded-md"
              >
                <option value="bukhur_kalimantan">{t.catalog.categories.bukhur_kalimantan}</option>
                <option value="oud_chips">{t.catalog.categories.oud_chips}</option>
                <option value="bukhur_blend">{t.catalog.categories.bukhur_blend}</option>
                <option value="bulk_b2b">{t.catalog.categories.bulk_b2b}</option>
              </select>
            </div>

            <div>
              <label htmlFor="prod-image" className="block text-xs font-semibold text-[#0B3027] mb-1">
                Foto Produk (Pilih atau Unggah Baru)
              </label>
              <div className="flex gap-2">
                <select
                  id="prod-image"
                  value={draft.imageUrl}
                  onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })}
                  className="flex-1 min-w-0 px-2.5 py-2 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/20 rounded-md"
                >
                  {state.mediaLibrary
                    .filter((m) => m.type === 'image')
                    .map((asset) => (
                      <option key={asset.id} value={asset.url}>
                        {asset.name}
                      </option>
                    ))}
                </select>
                <label className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold bg-[#F8F5ED] border border-[#0B3027]/25 rounded-md cursor-pointer hover:bg-[#EFEAE0] shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingPhoto ? '...' : 'Unggah'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleProductPhotoUpload}
                    disabled={uploadingPhoto}
                  />
                </label>
              </div>
            </div>

            <div>
              <label htmlFor="prod-moq" className="block text-xs font-semibold text-[#0B3027] mb-1">
                Minimum Pemesanan (ID)
              </label>
              <input
                id="prod-moq"
                type="text"
                value={draft.moq.id}
                onChange={(e) =>
                  setDraft({ ...draft, moq: { id: e.target.value, ar: draft.moq.ar || e.target.value } })
                }
                placeholder="Sesuai kesepakatan B2B"
                className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/20 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B3027] mb-1">Asal Bahan (ID)</label>
              <input
                type="text"
                value={draft.origin.id}
                onChange={(e) => setDraft({ ...draft, origin: { ...draft.origin, id: e.target.value } })}
                className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/20 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B3027] mb-1">Karakteristik Aroma (ID)</label>
              <input
                type="text"
                value={draft.aromaProfile.id}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    aromaProfile: { id: e.target.value, ar: draft.aromaProfile.ar || e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/20 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B3027] mb-1">Ukuran & Kemasan (ID)</label>
              <input
                type="text"
                value={draft.packagingSize.id}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    packagingSize: { id: e.target.value, ar: draft.packagingSize.ar || e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/20 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prod-descId" className="block text-xs font-semibold text-[#0B3027] mb-1">
                Deskripsi (ID)
              </label>
              <textarea
                id="prod-descId"
                rows={3}
                value={draft.description.id}
                onChange={(e) => setDraft({ ...draft, description: { ...draft.description, id: e.target.value } })}
                className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/20 rounded-md"
              />
            </div>
            <div>
              <label htmlFor="prod-descAr" className="block text-xs font-semibold text-[#0B3027] mb-1">
                الوصف (AR)
              </label>
              <textarea
                id="prod-descAr"
                rows={3}
                dir="rtl"
                value={draft.description.ar}
                onChange={(e) => setDraft({ ...draft, description: { ...draft.description, ar: e.target.value } })}
                className="w-full px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/20 rounded-md font-arabic"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0B3027]">
              <input
                type="checkbox"
                checked={canPublish ? draft.published : false}
                disabled={!canPublish}
                onChange={(e) => setDraft({ ...draft, published: e.target.checked })}
              />
              <span>
                {canPublish
                  ? lang === 'ar'
                    ? 'نشر في الكتالوج العام'
                    : 'Publikasikan di Website Publik'
                  : 'Simpan sebagai Draf (Publikasi khusus Admin/Super Admin)'}
              </span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0B3027]">
              <input
                type="checkbox"
                checked={draft.isDemo}
                onChange={(e) => setDraft({ ...draft, isDemo: e.target.checked })}
              />
              <span>{lang === 'ar' ? 'وسم كبيانات مثال' : 'Tandai sebagai data contoh'}</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="px-4 py-2 text-xs font-medium text-[#0B3027] border border-[#0B3027]/20 rounded-md"
            >
              {lang === 'ar' ? 'إلغاء' : 'Batal'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md hover:bg-[#123D31] disabled:opacity-60"
            >
              {saving ? '...' : lang === 'ar' ? 'حفظ المنتج' : 'Simpan Produk'}
            </button>
          </div>
        </form>
      )}

      {/* Product Table */}
      <div className="bg-white rounded-lg border border-[#0B3027]/12 overflow-x-auto">
        <table className="w-full text-start border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#0B3027]/10 bg-[#F8F5ED]/70 text-xs text-[#0B3027]">
              <th className="py-3 px-4 text-start font-semibold">{lang === 'ar' ? 'المنتج' : 'Produk'}</th>
              <th className="py-3 px-4 text-start font-semibold">{lang === 'ar' ? 'الرمز' : 'Kode'}</th>
              <th className="py-3 px-4 text-start font-semibold">{lang === 'ar' ? 'الحالة' : 'Status'}</th>
              <th className="py-3 px-4 text-end font-semibold">{lang === 'ar' ? 'إجراءات' : 'Aksi'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#0B3027]/10">
            {filteredProducts.map((p) => (
              <tr key={p.id} className="hover:bg-[#F8F5ED]/40">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <LuxuryImage src={p.imageUrl} alt={p.nameId} className="w-12 h-9 object-cover rounded shrink-0" />
                    <div>
                      <p className="font-semibold text-[#0B3027]">{p.nameId}</p>
                      <p className="text-xs text-[#202522]/65 font-arabic">{p.nameAr}</p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#202522]">{p.code}</td>
                <td className="py-3 px-4 text-xs">
                  <span className={p.published ? 'text-[#0B3027] font-semibold' : 'text-[#202522]/55'}>
                    {p.published
                      ? lang === 'ar'
                        ? 'منشور'
                        : 'Dipublikasikan'
                      : lang === 'ar'
                        ? 'مسودة'
                        : 'Draf'}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center justify-end gap-2">
                    {canPublish && (
                      <button
                        type="button"
                        onClick={() => void updateProduct({ ...p, published: !p.published })}
                        aria-label={`${p.published ? 'Unpublish' : 'Publish'} ${p.nameId}`}
                        className="p-2 text-[#0B3027] hover:bg-[#F8F5ED] rounded"
                        title={p.published ? 'Jadikan Draf' : 'Publikasikan'}
                      >
                        {p.published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startEdit(p)}
                      aria-label={`Edit ${p.nameId}`}
                      className="p-2 text-[#0B3027] hover:bg-[#F8F5ED] rounded"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {canPublish && (
                      <button
                        type="button"
                        onClick={() => void deleteProduct(p.id)}
                        aria-label={`Delete ${p.nameId}`}
                        className="p-2 text-red-700 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ProductionManagerPanel() {
  const { lang, state, saveProductionStages } = useApp();
  const t = getTranslations(lang);
  const [stages, setStages] = useState<ProductionStage[]>(() => structuredClone(state.productionStages));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setStages(structuredClone(state.productionStages));
  }, [state.productionStages]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProductionStages(stages);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="bg-white p-6 rounded-lg border border-[#0B3027]/12 space-y-6">
      <div className="flex items-center justify-between border-b border-[#0B3027]/10 pb-4">
        <h3 className="font-display text-xl font-semibold text-[#0B3027]">{t.admin.menu.production}</h3>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md disabled:opacity-60"
        >
          {saved && <Check className="w-4 h-4 text-[#C6A15B]" />}
          <span>{saving ? '...' : t.admin.saveChanges}</span>
        </button>
      </div>

      <div className="space-y-5">
        {stages.map((stage, idx) => (
          <div key={stage.id} className="p-4 rounded-md bg-[#F8F5ED]/60 border border-[#0B3027]/10 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#0B3027]">
                Tahap 0{stage.order} — Judul (ID)
              </label>
              <input
                type="text"
                value={stage.title.id}
                onChange={(e) => {
                  const next = [...stages];
                  next[idx] = { ...stage, title: { ...stage.title, id: e.target.value } };
                  setStages(next);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-[#0B3027]/15 rounded-md"
              />
              <textarea
                rows={2}
                value={stage.description.id}
                onChange={(e) => {
                  const next = [...stages];
                  next[idx] = { ...stage, description: { ...stage.description, id: e.target.value } };
                  setStages(next);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-[#0B3027]/15 rounded-md"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#0B3027]">
                المرحلة 0{stage.order} — العنوان (AR)
              </label>
              <input
                type="text"
                dir="rtl"
                value={stage.title.ar}
                onChange={(e) => {
                  const next = [...stages];
                  next[idx] = { ...stage, title: { ...stage.title, ar: e.target.value } };
                  setStages(next);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-[#0B3027]/15 rounded-md font-arabic"
              />
              <textarea
                rows={2}
                dir="rtl"
                value={stage.description.ar}
                onChange={(e) => {
                  const next = [...stages];
                  next[idx] = { ...stage, description: { ...stage.description, ar: e.target.value } };
                  setStages(next);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-[#0B3027]/15 rounded-md font-arabic"
              />
            </div>
          </div>
        ))}
      </div>
    </form>
  );
}

export function GalleryManagerPanel() {
  const { lang, state, addGalleryItem, deleteGalleryItem, uploadMediaFile } = useApp();
  const t = getTranslations(lang);
  const [titleId, setTitleId] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [category, setCategory] = useState<GalleryCategory>('product_photo');
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [url, setUrl] = useState<string>(ASSETS.productRoyal);
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const base64Data = await fileToBase64(file);
      const uploaded = await uploadMediaFile({
        fileName: file.name,
        mimeType: file.type,
        base64Data,
      });
      setUrl(uploaded.url);
      if (uploaded.type === 'video') setMediaType('video');
      if (uploaded.type === 'image') setMediaType('image');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleId.trim()) return;
    await addGalleryItem({
      category,
      mediaType,
      title: { id: titleId.trim(), ar: titleAr.trim() || titleId.trim() },
      caption: { id: 'Dokumentasi resmi BUKHUR MALANG.', ar: 'توثيق رسمي من بخور مالانج.' },
      url,
      posterUrl: mediaType === 'video' ? ASSETS.hero : undefined,
      isDemo: false,
    });
    setTitleId('');
    setTitleAr('');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-white p-6 rounded-lg border border-[#0B3027]/12 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#0B3027]">
          {lang === 'ar' ? 'إضافة عنصر جديد إلى المعرض' : 'Tambah Item Galeri Foto / Video'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Judul (ID)"
            value={titleId}
            onChange={(e) => setTitleId(e.target.value)}
            className="px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
          />
          <input
            type="text"
            dir="rtl"
            placeholder="العنوان (AR)"
            value={titleAr}
            onChange={(e) => setTitleAr(e.target.value)}
            className="px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md font-arabic"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as GalleryCategory)}
            className="px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
          >
            <option value="product_photo">{t.gallery.categories.product_photo}</option>
            <option value="production_doc">{t.gallery.categories.production_doc}</option>
            <option value="packaging">{t.gallery.categories.packaging}</option>
            <option value="company_activity">{t.gallery.categories.company_activity}</option>
            <option value="official_video">{t.gallery.categories.official_video}</option>
          </select>
          <select
            value={mediaType}
            onChange={(e) => setMediaType(e.target.value as 'image' | 'video')}
            className="px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
          >
            <option value="image">Foto</option>
            <option value="video">Video</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          <input
            type="text"
            dir="ltr"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="URL Foto / Video atau unggah langsung"
            className="flex-1 min-w-[220px] px-3 py-2 text-sm bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md font-mono"
          />
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#0B3027]/25 text-[#0B3027] rounded-md cursor-pointer hover:bg-[#F8F5ED]">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? 'Mengunggah...' : 'Unggah Foto/Video'}</span>
            <input
              type="file"
              accept="image/*,video/mp4,video/webm"
              className="hidden"
              onChange={handleFileUpload}
              disabled={uploading}
            />
          </label>
          <button type="submit" className="px-5 py-2 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md">
            {lang === 'ar' ? 'إضافة للمعرض' : 'Tambahkan'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {state.gallery.map((item) => (
          <div key={item.id} className="bg-white rounded-lg border border-[#0B3027]/12 overflow-hidden">
            <div className="aspect-[4/3] bg-[#0B3027]">
              {item.mediaType === 'video' && item.url.startsWith('/uploads/') ? (
                <video src={item.url} controls className="w-full h-full object-cover" />
              ) : (
                <LuxuryImage src={item.posterUrl || item.url} alt={item.title[lang]} className="w-full h-full object-cover" />
              )}
            </div>
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-[#946F2D]">{t.gallery.categories[item.category]}</p>
                <p className="text-sm font-semibold text-[#0B3027] truncate">{item.title[lang]}</p>
              </div>
              <button
                type="button"
                aria-label={`Delete ${item.title.id}`}
                onClick={() => void deleteGalleryItem(item.id)}
                className="p-2 text-red-700 hover:bg-red-50 rounded shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MediaLibraryPanel() {
  const { lang, state, adminSession, uploadMediaFile, replaceMediaFile, deleteMediaAsset } = useApp();
  const canDelete = canRolePerform(adminSession?.role || 'editor', 'publish_product');

  const [uploading, setUploading] = useState(false);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'video' | 'document'>('all');

  const filteredMedia = state.mediaLibrary.filter((m) => {
    if (typeFilter !== 'all' && m.type !== typeFilter) return false;
    if (!searchQuery.trim()) return true;
    return m.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
  });

  const handleUploadNew = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const base64Data = await fileToBase64(file);
      await uploadMediaFile({
        fileName: file.name,
        mimeType: file.type,
        base64Data,
      });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleReplace = async (assetId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReplacingId(assetId);
    try {
      const base64Data = await fileToBase64(file);
      await replaceMediaFile(assetId, {
        fileName: file.name,
        mimeType: file.type,
        base64Data,
      });
    } finally {
      setReplacingId(null);
      e.target.value = '';
    }
  };

  const handleCopy = (id: string, assetUrl: string) => {
    navigator.clipboard?.writeText(assetUrl).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg border border-[#0B3027]/12 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#0B3027]">
              {lang === 'ar' ? 'إدارة الصور والفيديو والملفات' : 'Pengelolaan Foto, Video & Dokumen'}
            </h3>
            <p className="text-xs text-[#202522]/70 mt-1">
              {lang === 'ar'
                ? 'ارفع الصور (JPG/PNG/WEBP) أو الفيديوهات (MP4/WEBM) أو ملفات PDF، وعاينها واستبدلها أو احذفها.'
                : 'Unggah foto (JPG/PNG/WEBP), video (MP4/WEBM), atau PDF secara permanen ke server. Mendukung pratinjau, ganti berkas, dan hapus.'}
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#0B3027] text-[#F8F5ED] rounded-md cursor-pointer hover:bg-[#123D31]">
            <Upload className="w-4 h-4 text-[#C6A15B]" aria-hidden="true" />
            <span>{uploading ? 'Mengunggah...' : lang === 'ar' ? 'رفع صورة / فيديو / PDF' : 'Unggah Foto / Video / PDF'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,application/pdf"
              className="hidden"
              onChange={handleUploadNew}
              disabled={uploading}
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-3 pt-2 border-t border-[#0B3027]/10">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#0B3027]/45 absolute start-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === 'ar' ? 'ابحث في مكتبة الوسائط...' : 'Cari nama berkas media...'}
              className="w-full ps-9 pe-3 py-2 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
            />
          </div>
          <select
            aria-label="Filter tipe media"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | 'image' | 'video' | 'document')}
            className="px-3 py-2 text-xs bg-[#F8F5ED]/70 border border-[#0B3027]/15 rounded-md"
          >
            <option value="all">Semua Tipe ({state.mediaLibrary.length})</option>
            <option value="image">Foto</option>
            <option value="video">Video</option>
            <option value="document">Dokumen PDF</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredMedia.map((asset) => (
          <div key={asset.id} className="bg-white rounded-lg border border-[#0B3027]/12 overflow-hidden flex flex-col">
            <div className="aspect-[4/3] bg-[#0B3027] relative flex items-center justify-center">
              {asset.type === 'image' ? (
                <LuxuryImage src={asset.url} alt={asset.name} className="w-full h-full object-cover" />
              ) : asset.type === 'video' ? (
                <video src={asset.url} controls className="w-full h-full object-cover" />
              ) : (
                <div className="text-center text-[#F8F5ED] p-4 space-y-2">
                  <FileText className="w-10 h-10 text-[#C6A15B] mx-auto" />
                  <p className="text-xs font-mono truncate max-w-[200px]">{asset.name}</p>
                </div>
              )}
              <span className="absolute top-2.5 start-2.5 px-2 py-0.5 text-[10px] font-semibold uppercase bg-[#0B3027]/85 text-[#DCC18A] rounded">
                {asset.type === 'video' ? (
                  <span className="inline-flex items-center gap-1">
                    <Film className="w-3 h-3" /> Video
                  </span>
                ) : asset.type === 'document' ? (
                  'PDF'
                ) : (
                  'Foto'
                )}
              </span>
            </div>

            <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0B3027] truncate">{asset.name}</p>
                <p className="text-[11px] text-[#202522]/60 tabular-nums">
                  {asset.createdAt} · {asset.source === 'uploaded_server' ? 'Unggahan Server' : 'Aset Bawaan'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#0B3027]/10">
                <button
                  type="button"
                  onClick={() => setPreviewAsset(asset)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium border border-[#0B3027]/20 rounded text-[#0B3027] hover:bg-[#F8F5ED]"
                >
                  <Eye className="w-3 h-3" />
                  <span>Pratinjau</span>
                </button>
                <label className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium border border-[#0B3027]/20 rounded text-[#0B3027] hover:bg-[#F8F5ED] cursor-pointer">
                  <RefreshCw className="w-3 h-3" />
                  <span>{replacingId === asset.id ? '...' : 'Ganti'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,application/pdf"
                    className="hidden"
                    onChange={(e) => void handleReplace(asset.id, e)}
                    disabled={replacingId === asset.id}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => handleCopy(asset.id, asset.url)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] border border-[#0B3027]/20 rounded text-[#0B3027] hover:bg-[#F8F5ED]"
                >
                  {copiedId === asset.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedId === asset.id ? 'OK' : 'URL'}</span>
                </button>
                {canDelete && (
                  <button
                    type="button"
                    aria-label={`Hapus ${asset.name}`}
                    onClick={() => void deleteMediaAsset(asset.id)}
                    className="ms-auto p-1.5 text-red-700 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Preview Modal */}
      {previewAsset && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setPreviewAsset(null)}
        >
          <div
            className="bg-white rounded-lg max-w-3xl w-full overflow-hidden border border-[#C6A15B]/50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#0B3027] text-white flex items-center justify-between gap-4">
              <p className="text-sm font-semibold truncate">{previewAsset.name}</p>
              <button
                type="button"
                onClick={() => setPreviewAsset(null)}
                aria-label="Tutup pratinjau"
                className="p-1 rounded hover:bg-[#123D31]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-[#F8F5ED] flex items-center justify-center max-h-[75vh] overflow-auto">
              {previewAsset.type === 'image' ? (
                <img src={previewAsset.url} alt={previewAsset.name} className="max-h-[65vh] w-auto rounded" />
              ) : previewAsset.type === 'video' ? (
                <video src={previewAsset.url} controls autoPlay className="max-h-[65vh] w-full rounded" />
              ) : (
                <div className="py-10 text-center space-y-3">
                  <FileText className="w-12 h-12 text-[#0B3027] mx-auto" />
                  <p className="text-sm font-semibold text-[#0B3027]">{previewAsset.name}</p>
                  <a
                    href={previewAsset.url}
                    download={previewAsset.name}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#0B3027] text-white rounded-md"
                  >
                    Unduh Dokumen PDF
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
