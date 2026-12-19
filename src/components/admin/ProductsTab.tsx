import { type ChangeEvent, type FormEvent, useMemo, useState } from 'react';
import { Eye, EyeOff, ImagePlus, Plus, Star, Trash2, Upload, X } from 'lucide-react';
import { getDisplayPrice } from '../../lib/format';
import { productFormSchema, slugify } from '../../lib/validation/admin';
import {
  addProductImageRecord,
  addProductVariant,
  deleteProduct,
  deleteProductImage,
  deleteProductVariant,
  saveProduct,
  setPrimaryProductImage,
  toggleVariantAvailability,
  updateProductFlags,
  uploadProductImageFile,
  type AdminCategory,
  type AdminCollection,
  type AdminProduct,
} from '../../services/admin';
import type { InventoryMode, PricingType } from '../../lib/supabase/database.types';
import { BrandImage } from '../ui/BrandImage';

interface ProductsTabProps {
  products: AdminProduct[];
  categories: AdminCategory[];
  collections: AdminCollection[];
  onRefresh: () => Promise<void>;
}

export function ProductsTab({ products, categories, collections, onRefresh }: ProductsTabProps) {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [editorSection, setEditorSection] = useState<'details' | 'images' | 'variants'>('details');

  // Product form state
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [collectionId, setCollectionId] = useState('');
  const [pricingType, setPricingType] = useState<PricingType>('price_on_request');
  const [basePrice, setBasePrice] = useState('');
  const [currency, setCurrency] = useState('GMD');
  const [inventoryMode, setInventoryMode] = useState<InventoryMode>('manual');
  const [manualAvailable, setManualAvailable] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(false);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  // Image controls
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [imageAltInput, setImageAltInput] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  // Variant controls
  const [varSize, setVarSize] = useState('');
  const [varColor, setVarColor] = useState('');
  const [varSku, setVarSku] = useState('');
  const [varPriceOverride, setVarPriceOverride] = useState('');
  const [addingVariant, setAddingVariant] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.category?.name ?? '').toLowerCase().includes(q) ||
        (p.collection?.name ?? '').toLowerCase().includes(q),
    );
  }, [products, search]);

  const activeProduct = editing ? products.find((p) => p.id === editing.id) ?? editing : null;

  const openNew = () => {
    setEditing(null);
    setEditorSection('details');
    setName('');
    setSlug('');
    setSlugTouched(false);
    setDescription('');
    setCategoryId('');
    setCollectionId('');
    setPricingType('price_on_request');
    setBasePrice('');
    setCurrency('GMD');
    setInventoryMode('manual');
    setManualAvailable(true);
    setIsFeatured(false);
    setIsPublished(false);
    setFormError(null);
    setFormNotice(null);
    setShowEditor(true);
  };

  const openEdit = (product: AdminProduct) => {
    setEditing(product);
    setEditorSection('details');
    setName(product.name);
    setSlug(product.slug);
    setSlugTouched(true);
    setDescription(product.description ?? '');
    setCategoryId(product.category_id ?? '');
    setCollectionId(product.collection_id ?? '');
    setPricingType(product.pricing_type);
    setBasePrice(product.base_price !== null ? String(product.base_price) : '');
    setCurrency(product.currency || 'GMD');
    setInventoryMode(product.inventory_mode);
    setManualAvailable(product.manual_available);
    setIsFeatured(product.is_featured);
    setIsPublished(product.is_published);
    setFormError(null);
    setFormNotice(null);
    setShowEditor(true);
  };

  const handleSaveDetails = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;
    setFormError(null);
    setFormNotice(null);

    const parsed = productFormSchema.safeParse({
      name,
      slug,
      description,
      categoryId: categoryId || null,
      collectionId: collectionId || null,
      pricingType,
      basePrice,
      currency,
      inventoryMode,
      manualAvailable,
      isFeatured,
      isPublished,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Please check the product fields.');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveProduct({
        id: activeProduct?.id,
        name: parsed.data.name,
        slug: parsed.data.slug,
        description: parsed.data.description || null,
        category_id: parsed.data.categoryId || null,
        collection_id: parsed.data.collectionId || null,
        pricing_type: parsed.data.pricingType,
        base_price: parsed.data.pricingType === 'fixed' ? Number(parsed.data.basePrice) : null,
        currency: parsed.data.currency,
        inventory_mode: parsed.data.inventoryMode,
        manual_available: parsed.data.manualAvailable,
        is_featured: parsed.data.isFeatured,
        is_published: parsed.data.isPublished,
      });

      await onRefresh();
      if (!activeProduct) {
        setEditing({
          ...saved,
          category: null,
          collection: null,
          images: [],
          variants: [],
        });
        setFormNotice('Product created. You can now add images and variants.');
      } else {
        setFormNotice('Product details saved.');
      }
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeProduct) return;

    setFormError(null);
    setFormNotice(null);
    setUploadingImage(true);
    try {
      const path = await uploadProductImageFile(activeProduct.id, file);
      await addProductImageRecord({
        product_id: activeProduct.id,
        storage_path: path,
        alt_text: imageAltInput.trim() || `${activeProduct.name} photograph`,
        sort_order: activeProduct.images.length,
        is_primary: activeProduct.images.length === 0,
      });
      setImageAltInput('');
      await onRefresh();
      setFormNotice('Image uploaded and attached.');
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddImageUrl = async () => {
    if (!activeProduct || !imageUrlInput.trim()) return;
    setFormError(null);
    setFormNotice(null);
    setUploadingImage(true);
    try {
      await addProductImageRecord({
        product_id: activeProduct.id,
        storage_path: imageUrlInput.trim(),
        alt_text: imageAltInput.trim() || `${activeProduct.name} photograph`,
        sort_order: activeProduct.images.length,
        is_primary: activeProduct.images.length === 0,
      });
      setImageUrlInput('');
      setImageAltInput('');
      await onRefresh();
      setFormNotice('Image reference added.');
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Could not add image.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddVariant = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeProduct || addingVariant) return;
    if (!varSize.trim() && !varColor.trim()) {
      setFormError('Enter at least a size or a colour for the variant.');
      return;
    }

    setFormError(null);
    setFormNotice(null);
    const parsedOverride = varPriceOverride.trim() ? Number(varPriceOverride.trim()) : null;
    if (parsedOverride !== null && (!Number.isFinite(parsedOverride) || parsedOverride < 0)) {
      setFormError('Price override must be a non-negative number.');
      return;
    }

    setAddingVariant(true);
    try {
      await addProductVariant({
        product_id: activeProduct.id,
        size: varSize.trim() || null,
        color: varColor.trim() || null,
        sku: varSku.trim() || null,
        price_override: parsedOverride,
        is_available: true,
      });
      setVarSize('');
      setVarColor('');
      setVarSku('');
      setVarPriceOverride('');
      await onRefresh();
      setFormNotice('Variant added.');
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Could not add variant.');
    } finally {
      setAddingVariant(false);
    }
  };

  const handleDeleteProduct = async (product: AdminProduct) => {
    setFormError(null);
    try {
      await deleteProduct(product.id);
      if (activeProduct?.id === product.id) setShowEditor(false);
      await onRefresh();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Could not delete product.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#222222] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
            Catalogue Management
          </p>
          <h2 className="mt-2 font-editorial text-3xl font-medium text-white sm:text-4xl">
            Products
          </h2>
          <p className="mt-2 text-xs text-[#8E8E8E]">
            Only published products appear on the public storefront. Drafts remain private until
            published.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 bg-[#D6A52D] px-5 py-2.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#080808] hover:bg-[#E5B742]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Product
        </button>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Filter products by name, slug, category, or collection..."
        className="h-11 w-full max-w-md border border-[#2E2E2E] bg-[#111111] px-4 text-sm text-white placeholder-[#6D6D6D] focus:border-[#D6A52D] focus:outline-none"
      />

      {filtered.length === 0 ? (
        <div className="border border-[#262626] bg-[#111111] p-10 text-center">
          <p className="text-sm text-[#C7C7C7]">No products in your catalogue yet.</p>
          <p className="mt-2 text-xs text-[#8E8E8E]">
            Click &ldquo;Add Product&rdquo; to publish real AD HOUSE pieces with confirmed titles,
            pricing, sizes, and photos.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border-t border-[#222222]">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#222222] text-[11px] font-semibold tracking-[0.12em] uppercase text-[#8E8E8E]">
                <th className="py-3.5 pr-4">Product</th>
                <th className="py-3.5 pr-4">Taxonomy</th>
                <th className="py-3.5 pr-4">Price</th>
                <th className="py-3.5 pr-4">Visibility</th>
                <th className="py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F1F1F]">
              {filtered.map((product) => (
                <tr key={product.id} className="hover:bg-[#101010]">
                  <td className="py-4 pr-4">
                    <div className="flex items-center gap-3">
                      <div className="h-14 w-11 shrink-0 bg-[#181818]">
                        <BrandImage
                          src={product.images[0]?.url ?? ''}
                          alt={product.name}
                          fallbackLabel={product.name}
                          containerClassName="h-full w-full"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-white">{product.name}</p>
                        <p className="truncate font-mono text-xs text-[#8E8E8E]">/{product.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 pr-4 text-xs text-[#C7C7C7]">
                    <p>{product.category?.name ?? '—'}</p>
                    <p className="text-[#8E8E8E]">{product.collection?.name ?? ''}</p>
                  </td>
                  <td className="py-4 pr-4 text-xs tabular-nums text-[#D6A52D]">
                    {getDisplayPrice(product.pricing_type, product.base_price, product.currency)}
                  </td>
                  <td className="py-4 pr-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void updateProductFlags(product.id, {
                            is_published: !product.is_published,
                          }).then(onRefresh)
                        }
                        title={product.is_published ? 'Unpublish' : 'Publish'}
                        className="inline-flex items-center gap-1 border border-[#2E2E2E] px-2.5 py-1 text-[11px] uppercase tracking-[0.06em] text-white hover:border-[#D6A52D]"
                      >
                        {product.is_published ? (
                          <Eye className="h-3.5 w-3.5 text-[#D6A52D]" aria-hidden="true" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5 text-[#8E8E8E]" aria-hidden="true" />
                        )}
                        {product.is_published ? 'Published' : 'Draft'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void updateProductFlags(product.id, {
                            is_featured: !product.is_featured,
                          }).then(onRefresh)
                        }
                        title="Toggle featured"
                        className="p-1.5 text-[#8E8E8E] hover:text-[#D6A52D]"
                      >
                        <Star
                          className={`h-4 w-4 ${product.is_featured ? 'fill-[#D6A52D] text-[#D6A52D]' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </td>
                  <td className="py-4 text-right">
                    <button
                      type="button"
                      onClick={() => openEdit(product)}
                      className="text-xs font-semibold tracking-[0.1em] uppercase text-[#D6A52D] hover:text-[#E5B742]"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Product Editor Modal */}
      {showEditor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-editor-title"
        >
          <div className="max-h-[92vh] w-full max-w-[800px] overflow-y-auto border border-[#333333] bg-[#111111] p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-[#242424] pb-5">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#D6A52D]">
                  {activeProduct ? 'Edit Product' : 'New Product'}
                </p>
                <h3 id="product-editor-title" className="mt-1 font-editorial text-3xl text-white">
                  {activeProduct ? activeProduct.name : 'Create Catalogue Entry'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                aria-label="Close product editor"
                className="p-1 text-[#8E8E8E] hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Section Tabs */}
            <div className="mt-5 flex gap-6 border-b border-[#242424]">
              {(['details', 'images', 'variants'] as const).map((sec) => {
                const disabled = !activeProduct && sec !== 'details';
                return (
                  <button
                    key={sec}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setFormError(null);
                      setFormNotice(null);
                      setEditorSection(sec);
                    }}
                    className={`border-b-2 pb-3 text-xs font-semibold tracking-[0.12em] uppercase transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      editorSection === sec
                        ? 'border-[#D6A52D] text-[#D6A52D]'
                        : 'border-transparent text-[#8E8E8E] hover:text-white'
                    }`}
                  >
                    {sec}
                  </button>
                );
              })}
            </div>

            {formError && (
              <div className="mt-5 border border-[#5A2D2D] bg-[#181010] px-4 py-3 text-xs text-[#F5B4B4]" role="alert">
                {formError}
              </div>
            )}
            {formNotice && (
              <div className="mt-5 border border-[#3A3118] bg-[#17130A] px-4 py-3 text-xs text-[#E5C25C]" role="status">
                {formNotice}
              </div>
            )}

            {editorSection === 'details' && (
              <form onSubmit={handleSaveDetails} noValidate className="mt-6 space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => {
                        const v = e.target.value;
                        setName(v);
                        if (!slugTouched) setSlug(slugify(v));
                      }}
                      className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                      URL Slug *
                    </label>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlug(slugify(e.target.value));
                      }}
                      className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 font-mono text-xs text-white focus:border-[#D6A52D] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="mt-1.5 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 py-2 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                      Category
                    </label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                    >
                      <option value="">None</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                      Collection
                    </label>
                    <select
                      value={collectionId}
                      onChange={(e) => setCollectionId(e.target.value)}
                      className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                    >
                      <option value="">None</option>
                      {collections.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                      Pricing Mode
                    </label>
                    <select
                      value={pricingType}
                      onChange={(e) => setPricingType(e.target.value as PricingType)}
                      className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                    >
                      <option value="fixed">Fixed Price</option>
                      <option value="price_on_request">Price on Request</option>
                      <option value="quotation">Quotation</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                      Base Price
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      disabled={pricingType !== 'fixed'}
                      value={pricingType === 'fixed' ? basePrice : ''}
                      onChange={(e) => setBasePrice(e.target.value)}
                      className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm tabular-nums text-white focus:border-[#D6A52D] focus:outline-none disabled:opacity-40"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                      Currency
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                      className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                      Inventory Mode
                    </label>
                    <select
                      value={inventoryMode}
                      onChange={(e) => setInventoryMode(e.target.value as InventoryMode)}
                      className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                    >
                      <option value="manual">Manual Availability Toggle</option>
                      <option value="quantity">Quantity Tracked</option>
                    </select>
                  </div>
                  <div className="flex flex-wrap items-end gap-5 pb-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#C7C7C7]">
                      <input
                        type="checkbox"
                        checked={manualAvailable}
                        onChange={(e) => setManualAvailable(e.target.checked)}
                        className="h-4 w-4 accent-[#D6A52D]"
                      />
                      Available
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#C7C7C7]">
                      <input
                        type="checkbox"
                        checked={isFeatured}
                        onChange={(e) => setIsFeatured(e.target.checked)}
                        className="h-4 w-4 accent-[#D6A52D]"
                      />
                      Featured
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#C7C7C7]">
                      <input
                        type="checkbox"
                        checked={isPublished}
                        onChange={(e) => setIsPublished(e.target.checked)}
                        className="h-4 w-4 accent-[#D6A52D]"
                      />
                      Published
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#242424] pt-5">
                  {activeProduct ? (
                    <button
                      type="button"
                      onClick={() => void handleDeleteProduct(activeProduct)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-[#E38B8B] hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete Product
                    </button>
                  ) : (
                    <span />
                  )}

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setShowEditor(false)}
                      className="min-h-[42px] border border-[#333333] px-5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-white"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="min-h-[42px] bg-[#D6A52D] px-6 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#080808] hover:bg-[#E5B742] disabled:opacity-60"
                    >
                      {saving ? 'Saving...' : 'Save Details'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {editorSection === 'images' && activeProduct && (
              <div className="mt-6 space-y-6">
                <div className="grid grid-cols-1 gap-4 border border-[#242424] bg-[#0C0C0C] p-5">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                      Image Alt Text
                    </label>
                    <input
                      type="text"
                      value={imageAltInput}
                      onChange={(e) => setImageAltInput(e.target.value)}
                      placeholder="Describe the garment photograph"
                      className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#111111] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 bg-[#D6A52D] px-5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#080808] hover:bg-[#E5B742]">
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      {uploadingImage ? 'Uploading...' : 'Upload to Storage'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => void handleFileUpload(e)}
                        disabled={uploadingImage}
                        className="sr-only"
                      />
                    </label>
                    <span className="text-xs text-[#8E8E8E]">JPEG, PNG, WebP · max 5 MB</span>
                  </div>

                  <div className="border-t border-[#222222] pt-4">
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                      Or Attach Existing Path / HTTPS URL
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      <input
                        type="text"
                        value={imageUrlInput}
                        onChange={(e) => setImageUrlInput(e.target.value)}
                        placeholder="/assets/aistudio/... or https://..."
                        className="h-10 flex-1 border border-[#2E2E2E] bg-[#111111] px-3 font-mono text-xs text-white focus:border-[#D6A52D] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={uploadingImage || !imageUrlInput.trim()}
                        onClick={() => void handleAddImageUrl()}
                        className="inline-flex h-10 items-center gap-1.5 border border-[#D6A52D] px-4 text-xs font-semibold uppercase tracking-[0.1em] text-[#D6A52D] hover:bg-[#D6A52D] hover:text-[#080808] disabled:opacity-40"
                      >
                        <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add
                      </button>
                    </div>
                  </div>
                </div>

                {activeProduct.images.length === 0 ? (
                  <p className="text-sm text-[#8E8E8E]">No images attached yet.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {activeProduct.images.map((img) => (
                      <div key={img.id} className="border border-[#262626] bg-[#0C0C0C] p-2">
                        <div className="aspect-[4/5] bg-[#181818]">
                          <BrandImage
                            src={img.url}
                            alt={img.alt_text}
                            fallbackLabel={activeProduct.name}
                            containerClassName="h-full w-full"
                          />
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                          <button
                            type="button"
                            onClick={() =>
                              void setPrimaryProductImage(activeProduct.id, img.id).then(onRefresh)
                            }
                            className={
                              img.is_primary
                                ? 'font-semibold uppercase text-[#D6A52D]'
                                : 'uppercase text-[#8E8E8E] hover:text-white'
                            }
                          >
                            {img.is_primary ? 'Primary' : 'Set Primary'}
                          </button>
                          <button
                            type="button"
                            aria-label="Delete image"
                            onClick={() => void deleteProductImage(img).then(onRefresh)}
                            className="text-[#8E8E8E] hover:text-[#F5B4B4]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {editorSection === 'variants' && activeProduct && (
              <div className="mt-6 space-y-6">
                <form
                  onSubmit={handleAddVariant}
                  className="grid grid-cols-2 gap-3 border border-[#242424] bg-[#0C0C0C] p-5 sm:grid-cols-5"
                >
                  <input
                    type="text"
                    placeholder="Size (e.g. L)"
                    value={varSize}
                    onChange={(e) => setVarSize(e.target.value)}
                    className="h-10 border border-[#2E2E2E] bg-[#111111] px-3 text-xs text-white focus:border-[#D6A52D] focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Colour"
                    value={varColor}
                    onChange={(e) => setVarColor(e.target.value)}
                    className="h-10 border border-[#2E2E2E] bg-[#111111] px-3 text-xs text-white focus:border-[#D6A52D] focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="SKU (optional)"
                    value={varSku}
                    onChange={(e) => setVarSku(e.target.value)}
                    className="h-10 border border-[#2E2E2E] bg-[#111111] px-3 font-mono text-xs text-white focus:border-[#D6A52D] focus:outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Price override"
                    value={varPriceOverride}
                    onChange={(e) => setVarPriceOverride(e.target.value)}
                    className="h-10 border border-[#2E2E2E] bg-[#111111] px-3 text-xs tabular-nums text-white focus:border-[#D6A52D] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={addingVariant}
                    className="col-span-2 h-10 bg-[#D6A52D] text-xs font-semibold uppercase tracking-[0.1em] text-[#080808] hover:bg-[#E5B742] sm:col-span-1"
                  >
                    Add
                  </button>
                </form>

                {activeProduct.variants.length === 0 ? (
                  <p className="text-sm text-[#8E8E8E]">No variants added yet.</p>
                ) : (
                  <ul className="divide-y divide-[#222222] border-t border-[#222222]">
                    {activeProduct.variants.map((v) => (
                      <li
                        key={v.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div>
                          <span className="text-white">
                            {[v.size ? `Size: ${v.size}` : null, v.color ? `Colour: ${v.color}` : null]
                              .filter(Boolean)
                              .join(' · ') || 'Standard'}
                          </span>
                          {v.sku && (
                            <span className="ml-2 font-mono text-xs text-[#8E8E8E]">{v.sku}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-xs">
                          <button
                            type="button"
                            onClick={() =>
                              void toggleVariantAvailability(v.id, !v.is_available).then(onRefresh)
                            }
                            className="border border-[#2E2E2E] px-2.5 py-1 uppercase tracking-[0.06em] text-[#C7C7C7] hover:border-[#D6A52D]"
                          >
                            {v.is_available ? 'Available' : 'Unavailable'}
                          </button>
                          <button
                            type="button"
                            aria-label="Delete variant"
                            onClick={() => void deleteProductVariant(v.id).then(onRefresh)}
                            className="text-[#8E8E8E] hover:text-[#F5B4B4]"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
