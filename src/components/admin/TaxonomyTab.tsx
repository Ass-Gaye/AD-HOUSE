import { type FormEvent, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { categoryFormSchema, collectionFormSchema, slugify } from '../../lib/validation/admin';
import {
  deleteCategory,
  deleteCollection,
  saveCategory,
  saveCollection,
  type AdminCategory,
  type AdminCollection,
} from '../../services/admin';

interface TaxonomyTabProps {
  categories: AdminCategory[];
  collections: AdminCollection[];
  onRefresh: () => Promise<void>;
}

export function TaxonomyTab({ categories, collections, onRefresh }: TaxonomyTabProps) {
  // Category state
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catOrder, setCatOrder] = useState(0);
  const [catError, setCatError] = useState<string | null>(null);
  const [catSaving, setCatSaving] = useState(false);

  // Collection state
  const [colName, setColName] = useState('');
  const [colSlug, setColSlug] = useState('');
  const [colSlogan, setColSlogan] = useState('');
  const [colDesc, setColDesc] = useState('');
  const [colFeatured, setColFeatured] = useState(false);
  const [colError, setColError] = useState<string | null>(null);
  const [colSaving, setColSaving] = useState(false);

  const handleAddCategory = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (catSaving) return;
    setCatError(null);

    const parsed = categoryFormSchema.safeParse({
      name: catName,
      slug: catSlug || slugify(catName),
      description: '',
      displayOrder: catOrder,
      isActive: true,
    });
    if (!parsed.success) {
      setCatError(parsed.error.issues[0]?.message ?? 'Invalid category details.');
      return;
    }

    setCatSaving(true);
    try {
      await saveCategory({
        name: parsed.data.name,
        slug: parsed.data.slug,
        description: null,
        display_order: parsed.data.displayOrder,
        is_active: true,
      });
      setCatName('');
      setCatSlug('');
      setCatOrder(0);
      await onRefresh();
    } catch (err: unknown) {
      setCatError(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setCatSaving(false);
    }
  };

  const handleAddCollection = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (colSaving) return;
    setColError(null);

    const parsed = collectionFormSchema.safeParse({
      name: colName,
      slug: colSlug || slugify(colName),
      slogan: colSlogan,
      description: colDesc,
      isFeatured: colFeatured,
      isActive: true,
    });
    if (!parsed.success) {
      setColError(parsed.error.issues[0]?.message ?? 'Invalid collection details.');
      return;
    }

    setColSaving(true);
    try {
      await saveCollection({
        name: parsed.data.name,
        slug: parsed.data.slug,
        slogan: parsed.data.slogan || null,
        description: parsed.data.description || null,
        is_featured: parsed.data.isFeatured,
        is_active: true,
      });
      setColName('');
      setColSlug('');
      setColSlogan('');
      setColDesc('');
      setColFeatured(false);
      await onRefresh();
    } catch (err: unknown) {
      setColError(err instanceof Error ? err.message : 'Unable to save collection.');
    } finally {
      setColSaving(false);
    }
  };

  return (
    <div className="space-y-12">
      <div className="border-b border-[#222222] pb-6">
        <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
          Store Structure
        </p>
        <h2 className="mt-2 font-editorial text-3xl font-medium text-white sm:text-4xl">
          Categories &amp; Collections
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        {/* Categories */}
        <section className="space-y-6">
          <h3 className="font-editorial text-2xl text-white">Categories</h3>
          <form onSubmit={handleAddCategory} className="space-y-3 border border-[#262626] bg-[#111111] p-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Category name"
                value={catName}
                onChange={(e) => {
                  setCatName(e.target.value);
                  setCatSlug(slugify(e.target.value));
                }}
                className="h-10 border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none sm:col-span-2"
              />
              <input
                type="number"
                min={0}
                value={catOrder}
                onChange={(e) => setCatOrder(Number(e.target.value) || 0)}
                placeholder="Order"
                className="h-10 border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm tabular-nums text-white focus:border-[#D6A52D] focus:outline-none"
              />
            </div>
            <input
              type="text"
              placeholder="url-slug"
              value={catSlug}
              onChange={(e) => setCatSlug(slugify(e.target.value))}
              className="h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 font-mono text-xs text-white focus:border-[#D6A52D] focus:outline-none"
            />
            {catError && <p className="text-xs text-[#F5B4B4]">{catError}</p>}
            <button
              type="submit"
              disabled={catSaving}
              className="min-h-[40px] bg-[#D6A52D] px-5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#080808] hover:bg-[#E5B742]"
            >
              {catSaving ? 'Adding...' : 'Add Category'}
            </button>
          </form>

          <ul className="divide-y divide-[#222222] border-t border-[#222222]">
            {categories.length === 0 ? (
              <li className="py-6 text-sm text-[#8E8E8E]">No categories yet.</li>
            ) : (
              categories.map((cat) => (
                <li key={cat.id} className="flex items-center justify-between gap-3 py-3.5 text-sm">
                  <div>
                    <p className="text-white">{cat.name}</p>
                    <p className="font-mono text-xs text-[#8E8E8E]">
                      /{cat.slug} · order {cat.display_order}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        void saveCategory({ ...cat, is_active: !cat.is_active }).then(onRefresh)
                      }
                      className="border border-[#2E2E2E] px-2.5 py-1 uppercase tracking-[0.06em] text-[#C7C7C7] hover:border-[#D6A52D]"
                    >
                      {cat.is_active ? 'Active' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${cat.name}`}
                      onClick={() => void deleteCategory(cat.id).then(onRefresh)}
                      className="text-[#8E8E8E] hover:text-[#F5B4B4]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))
            )}
          </ul>
        </section>

        {/* Collections */}
        <section className="space-y-6">
          <h3 className="font-editorial text-2xl text-white">Collections</h3>
          <form onSubmit={handleAddCollection} className="space-y-3 border border-[#262626] bg-[#111111] p-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Collection name (e.g. NDAM)"
                value={colName}
                onChange={(e) => {
                  setColName(e.target.value);
                  setColSlug(slugify(e.target.value));
                }}
                className="h-10 border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
              />
              <input
                type="text"
                placeholder="url-slug (e.g. ndam)"
                value={colSlug}
                onChange={(e) => setColSlug(slugify(e.target.value))}
                className="h-10 border border-[#2E2E2E] bg-[#0B0B0B] px-3 font-mono text-xs text-white focus:border-[#D6A52D] focus:outline-none"
              />
            </div>
            <input
              type="text"
              placeholder="Slogan (e.g. Wear Your Victory.)"
              value={colSlogan}
              onChange={(e) => setColSlogan(e.target.value)}
              className="h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
            />
            <textarea
              rows={2}
              placeholder="Short description (optional)"
              value={colDesc}
              onChange={(e) => setColDesc(e.target.value)}
              className="w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 py-2 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
            />
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#C7C7C7]">
              <input
                type="checkbox"
                checked={colFeatured}
                onChange={(e) => setColFeatured(e.target.checked)}
                className="h-4 w-4 accent-[#D6A52D]"
              />
              Featured collection
            </label>
            {colError && <p className="text-xs text-[#F5B4B4]">{colError}</p>}
            <div>
              <button
                type="submit"
                disabled={colSaving}
                className="min-h-[40px] bg-[#D6A52D] px-5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#080808] hover:bg-[#E5B742]"
              >
                {colSaving ? 'Adding...' : 'Add Collection'}
              </button>
            </div>
          </form>

          <ul className="divide-y divide-[#222222] border-t border-[#222222]">
            {collections.length === 0 ? (
              <li className="py-6 text-sm text-[#8E8E8E]">No collections yet.</li>
            ) : (
              collections.map((col) => (
                <li key={col.id} className="flex items-center justify-between gap-3 py-3.5 text-sm">
                  <div>
                    <p className="text-white">
                      {col.name}
                      {col.is_featured && (
                        <span className="ml-2 text-[10px] uppercase tracking-[0.12em] text-[#D6A52D]">
                          Featured
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#8E8E8E]">
                      {col.slogan ? `${col.slogan} · ` : ''}/{col.slug}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        void saveCollection({ ...col, is_active: !col.is_active }).then(onRefresh)
                      }
                      className="border border-[#2E2E2E] px-2.5 py-1 uppercase tracking-[0.06em] text-[#C7C7C7] hover:border-[#D6A52D]"
                    >
                      {col.is_active ? 'Active' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${col.name}`}
                      onClick={() => void deleteCollection(col.id).then(onRefresh)}
                      className="text-[#8E8E8E] hover:text-[#F5B4B4]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
