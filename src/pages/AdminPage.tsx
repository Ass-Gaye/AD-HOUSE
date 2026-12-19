import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Boxes,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  RefreshCw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { isSupabaseConfigured, missingSupabaseVars, supabase } from '../lib/supabase/client';
import { useOwnerAuth } from '../hooks/useOwnerAuth';
import { fetchAdminSnapshot, type AdminSnapshot } from '../services/admin';
import { AD_HOUSE_BRAND } from '../config/brand';
import { AdminLoginView } from '../components/admin/AdminLoginView';
import { OverviewTab } from '../components/admin/OverviewTab';
import { OrdersTab } from '../components/admin/OrdersTab';
import { ProductsTab } from '../components/admin/ProductsTab';
import { TaxonomyTab } from '../components/admin/TaxonomyTab';
import { InventoryTab } from '../components/admin/InventoryTab';
import { SettingsTab } from '../components/admin/SettingsTab';

type AdminTab = 'overview' | 'orders' | 'products' | 'taxonomy' | 'inventory' | 'settings';

const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'taxonomy', label: 'Categories', icon: FolderTree },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AdminPage() {
  const auth = useOwnerAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [realtimeNotice, setRealtimeNotice] = useState<string | null>(null);
  const hasSubscribedOnceRef = useRef(false);

  const loadSnapshot = useCallback(async () => {
    setDataLoading(true);
    setDataError(null);
    try {
      const data = await fetchAdminSnapshot();
      setSnapshot(data);
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Unable to load store data.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (auth.isOwner) {
      void loadSnapshot();
    } else {
      setSnapshot(null);
      setRealtimeNotice(null);
      hasSubscribedOnceRef.current = false;
    }
  }, [auth.isOwner, loadSnapshot]);

  // Real Supabase Realtime subscription for authenticated owner order updates
  useEffect(() => {
    if (!auth.isOwner || !supabase) return;

    const channel = supabase
      .channel('ad-house-orders-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const next = payload.new as { order_reference?: string; channel?: string };
            const label =
              next.channel === 'whatsapp' ? 'Manual WhatsApp order' : 'New website order';
            setRealtimeNotice(
              next.order_reference
                ? `${label} recorded: ${next.order_reference}`
                : `${label} received.`,
            );
          }
          // Authoritative idempotent re-sync prevents duplicates on reconnect
          void loadSnapshot();
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          if (hasSubscribedOnceRef.current) {
            // Re-sync after reconnect so no events were missed
            void loadSnapshot();
          }
          hasSubscribedOnceRef.current = true;
        }
      });

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [auth.isOwner, loadSnapshot]);

  if (!isSupabaseConfigured) {
    return (
      <div className="bg-[#080808] py-20 text-white lg:py-28">
        <div className="mx-auto max-w-[760px] px-5 sm:px-8">
          <div className="border border-[#262626] bg-[#111111] p-8 sm:p-12">
            <ShieldCheck className="h-7 w-7 stroke-[1.6] text-[#D6A52D]" aria-hidden="true" />
            <p className="mt-5 text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
              Restricted Owner Area
            </p>
            <h1 className="mt-2 font-editorial text-4xl font-medium text-white sm:text-5xl">
              AD HOUSE Administration
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#C7C7C7]">
              Configure the required Supabase environment variables before owner sign-in activates:
            </p>
            <ul className="mt-3 list-inside list-disc space-y-1.5 font-mono text-xs text-[#C7C7C7]">
              {missingSupabaseVars.map((envName) => (
                <li key={envName}>{envName}</li>
              ))}
            </ul>
            <div className="mt-8">
              <Link
                to="/"
                className="inline-flex min-h-[44px] items-center border border-[#333333] px-6 py-2.5 text-xs font-semibold tracking-[0.1em] uppercase text-white transition-colors hover:border-[#D6A52D] hover:text-[#D6A52D]"
              >
                Return to Storefront
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (auth.loading) {
    return (
      <div className="bg-[#080808] py-28 text-center text-sm text-[#8E8E8E]">
        Verifying owner session...
      </div>
    );
  }

  if (!auth.session) {
    return (
      <AdminLoginView
        mode="login"
        authError={auth.authError}
        onSignIn={auth.signIn}
        onSignOut={auth.signOut}
      />
    );
  }

  if (!auth.isOwner) {
    return (
      <AdminLoginView
        mode="unauthorized"
        userEmail={auth.user?.email}
        authError={auth.authError}
        onSignIn={auth.signIn}
        onSignOut={auth.signOut}
      />
    );
  }

  return (
    <div className="bg-[#080808] text-white">
      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-10 lg:py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3 xl:col-span-2">
            <div className="border border-[#262626] bg-[#111111] p-5 lg:sticky lg:top-24">
              <div className="flex items-center gap-3 border-b border-[#242424] pb-4">
                <img
                  src={AD_HOUSE_BRAND.logoUrl}
                  alt={AD_HOUSE_BRAND.logoAlt}
                  className="h-10 w-auto object-contain mix-blend-lighten"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold tracking-[0.14em] uppercase text-[#D6A52D]">
                    Owner Admin
                  </p>
                  <p className="truncate font-mono text-[11px] text-[#8E8E8E]">
                    {auth.profile?.email ?? auth.user?.email}
                  </p>
                </div>
              </div>

              <nav aria-label="Administration sections" className="mt-4 flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
                {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                  const active = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveTab(id)}
                      className={`inline-flex min-h-[42px] shrink-0 items-center gap-2.5 border px-3.5 py-2 text-xs font-semibold tracking-[0.08em] uppercase transition-colors lg:w-full lg:border-0 lg:border-l-2 ${
                        active
                          ? 'border-[#D6A52D] bg-[#17130A] text-[#D6A52D]'
                          : 'border-[#242424] bg-transparent text-[#C7C7C7] hover:bg-[#161616] hover:text-white lg:border-transparent'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {label}
                    </button>
                  );
                })}
              </nav>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-[#242424] pt-4 lg:flex-col">
                <button
                  type="button"
                  onClick={() => void loadSnapshot()}
                  disabled={dataLoading}
                  className="inline-flex min-h-[38px] items-center justify-center gap-2 border border-[#2E2E2E] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#C7C7C7] hover:border-[#D6A52D] hover:text-white disabled:opacity-50 lg:w-full"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${dataLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => void auth.signOut()}
                  className="inline-flex min-h-[38px] items-center justify-center gap-2 border border-[#2E2E2E] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8E8E8E] hover:border-white hover:text-white lg:w-full"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            </div>
          </aside>

          {/* Main Workspace */}
          <main className="min-w-0 lg:col-span-9 xl:col-span-10">
            {realtimeNotice && (
              <div
                className="mb-6 flex items-center justify-between gap-4 border border-[#3A3118] bg-[#17130A] px-5 py-3.5 text-xs text-[#E5C25C]"
                role="status"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span>{realtimeNotice}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('orders');
                      setRealtimeNotice(null);
                    }}
                    className="font-semibold uppercase tracking-[0.1em] text-[#D6A52D] underline"
                  >
                    View Orders
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setRealtimeNotice(null)}
                  aria-label="Dismiss notification"
                  className="text-[#C7C7C7] hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            {dataError && (
              <div className="mb-6 border border-[#5A2D2D] bg-[#181010] p-5 text-sm text-[#F5B4B4]" role="alert">
                <p className="font-semibold">Unable to load dashboard data</p>
                <p className="mt-1 text-xs">{dataError}</p>
                <button
                  type="button"
                  onClick={() => void loadSnapshot()}
                  className="mt-3 text-xs font-semibold uppercase tracking-[0.1em] text-[#D6A52D] underline"
                >
                  Retry
                </button>
              </div>
            )}

            {!snapshot && dataLoading ? (
              <div className="border border-[#262626] bg-[#111111] p-12 text-center text-sm text-[#8E8E8E]">
                Loading AD HOUSE store data...
              </div>
            ) : snapshot ? (
              <>
                {activeTab === 'overview' && (
                  <OverviewTab data={snapshot} onNavigateTab={setActiveTab} />
                )}
                {activeTab === 'orders' && (
                  <OrdersTab
                    orders={snapshot.orders}
                    products={snapshot.products}
                    onRefresh={loadSnapshot}
                  />
                )}
                {activeTab === 'products' && (
                  <ProductsTab
                    products={snapshot.products}
                    categories={snapshot.categories}
                    collections={snapshot.collections}
                    onRefresh={loadSnapshot}
                  />
                )}
                {activeTab === 'taxonomy' && (
                  <TaxonomyTab
                    categories={snapshot.categories}
                    collections={snapshot.collections}
                    onRefresh={loadSnapshot}
                  />
                )}
                {activeTab === 'inventory' && (
                  <InventoryTab
                    products={snapshot.products}
                    inventory={snapshot.inventory}
                    onRefresh={loadSnapshot}
                  />
                )}
                {activeTab === 'settings' && (
                  <SettingsTab settings={snapshot.settings} onRefresh={loadSnapshot} />
                )}
              </>
            ) : null}
          </main>
        </div>
      </div>
    </div>
  );
}
