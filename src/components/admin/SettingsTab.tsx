import { type FormEvent, useState } from 'react';
import { AD_HOUSE_BRAND } from '../../config/brand';
import { storeSettingsSchema } from '../../lib/validation/admin';
import { saveStoreSettings, type AdminStoreSettingsRow } from '../../services/admin';

interface SettingsTabProps {
  settings: AdminStoreSettingsRow | null;
  onRefresh: () => Promise<void>;
}

export function SettingsTab({ settings, onRefresh }: SettingsTabProps) {
  const [businessName, setBusinessName] = useState(
    settings?.business_name ?? AD_HOUSE_BRAND.businessName,
  );
  const [shortName, setShortName] = useState(settings?.short_name ?? AD_HOUSE_BRAND.shortName);
  const [mainSlogan, setMainSlogan] = useState(settings?.main_slogan ?? AD_HOUSE_BRAND.slogan);
  const [whatsappNumber, setWhatsappNumber] = useState(
    settings?.whatsapp_number ?? AD_HOUSE_BRAND.whatsappDisplay,
  );
  const [instagramHandle, setInstagramHandle] = useState(
    settings?.instagram_handle ?? AD_HOUSE_BRAND.instagramHandle,
  );
  const [tiktokHandle, setTiktokHandle] = useState(
    settings?.tiktok_handle ?? AD_HOUSE_BRAND.tiktokHandle,
  );
  const [primaryMarket, setPrimaryMarket] = useState(
    settings?.primary_market ?? AD_HOUSE_BRAND.primaryMarket,
  );
  const [brandStory, setBrandStory] = useState(
    settings?.brand_story ?? AD_HOUSE_BRAND.storyParagraphs.join('\n\n'),
  );

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;
    setFeedback(null);

    const parsed = storeSettingsSchema.safeParse({
      businessName,
      shortName,
      mainSlogan,
      whatsappNumber,
      instagramHandle,
      tiktokHandle,
      primaryMarket,
      brandStory,
    });

    if (!parsed.success) {
      setFeedback({
        type: 'err',
        text: parsed.error.issues[0]?.message ?? 'Please check the settings fields.',
      });
      return;
    }

    setSaving(true);
    try {
      await saveStoreSettings({
        business_name: parsed.data.businessName,
        short_name: parsed.data.shortName,
        main_slogan: parsed.data.mainSlogan,
        whatsapp_number: parsed.data.whatsappNumber,
        instagram_handle: parsed.data.instagramHandle,
        tiktok_handle: parsed.data.tiktokHandle,
        primary_market: parsed.data.primaryMarket,
        brand_story: parsed.data.brandStory,
      });
      await onRefresh();
      setFeedback({ type: 'ok', text: 'Store settings saved to Supabase.' });
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save store settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[780px] space-y-8">
      <div className="border-b border-[#222222] pb-6">
        <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
          Brand Identity
        </p>
        <h2 className="mt-2 font-editorial text-3xl font-medium text-white sm:text-4xl">
          Store Settings
        </h2>
        <p className="mt-2 text-xs text-[#8E8E8E]">
          Saved directly to <span className="font-mono">public.store_settings</span> (single row).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 border border-[#262626] bg-[#111111] p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
              Business Name
            </label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
              Short Name
            </label>
            <input
              type="text"
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
              Main Slogan
            </label>
            <input
              type="text"
              value={mainSlogan}
              onChange={(e) => setMainSlogan(e.target.value)}
              className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
              Primary Market
            </label>
            <input
              type="text"
              value={primaryMarket}
              onChange={(e) => setPrimaryMarket(e.target.value)}
              className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
              WhatsApp Number
            </label>
            <input
              type="text"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 font-mono text-sm text-white focus:border-[#D6A52D] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
              Instagram Handle
            </label>
            <input
              type="text"
              value={instagramHandle}
              onChange={(e) => setInstagramHandle(e.target.value)}
              className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
              TikTok Handle
            </label>
            <input
              type="text"
              value={tiktokHandle}
              onChange={(e) => setTiktokHandle(e.target.value)}
              className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
            Official Brand Story
          </label>
          <textarea
            rows={6}
            value={brandStory}
            onChange={(e) => setBrandStory(e.target.value)}
            className="mt-1.5 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3.5 py-2.5 text-sm leading-relaxed text-white focus:border-[#D6A52D] focus:outline-none"
          />
        </div>

        {feedback && (
          <div
            role={feedback.type === 'err' ? 'alert' : 'status'}
            className={`border px-4 py-3 text-xs ${
              feedback.type === 'err'
                ? 'border-[#5A2D2D] bg-[#181010] text-[#F5B4B4]'
                : 'border-[#3A3118] bg-[#17130A] text-[#E5C25C]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="min-h-[46px] bg-[#D6A52D] px-7 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#080808] hover:bg-[#E5B742] disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Store Settings'}
        </button>
      </form>
    </div>
  );
}
