import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, LogOut, ShieldAlert } from 'lucide-react';
import { AD_HOUSE_BRAND } from '../../config/brand';

interface AdminLoginViewProps {
  mode: 'login' | 'unauthorized';
  userEmail?: string;
  authError: string | null;
  onSignIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  onSignOut: () => Promise<void>;
}

export function AdminLoginView({
  mode,
  userEmail,
  authError,
  onSignIn,
  onSignOut,
}: AdminLoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setLocalError(null);

    if (!email.trim() || !password) {
      setLocalError('Enter both your owner email and password.');
      return;
    }

    setSubmitting(true);
    const result = await onSignIn(email, password);
    setSubmitting(false);
    if (!result.ok && result.error) {
      setLocalError(result.error);
    }
  };

  return (
    <div className="bg-[#080808] py-16 text-white lg:py-24">
      <div className="mx-auto max-w-[480px] px-5 sm:px-8">
        <div className="border border-[#262626] bg-[#111111] p-8 sm:p-10">
          <div className="flex justify-center">
            <img
              src={AD_HOUSE_BRAND.logoUrl}
              alt={AD_HOUSE_BRAND.logoAlt}
              className="h-20 w-auto object-contain mix-blend-lighten"
            />
          </div>

          {mode === 'unauthorized' ? (
            <div className="mt-8 text-center">
              <ShieldAlert className="mx-auto h-7 w-7 text-[#E0A458]" aria-hidden="true" />
              <p className="mt-4 text-xs font-semibold tracking-[0.2em] uppercase text-[#E0A458]">
                Access Denied
              </p>
              <h1 className="mt-2 font-editorial text-3xl text-white">Owner Role Required</h1>
              <p className="mt-3 text-sm leading-relaxed text-[#C7C7C7]">
                You are signed in as <span className="font-mono text-white">{userEmail}</span>, but
                this account does not have the <span className="font-mono text-[#D6A52D]">owner</span>{' '}
                role in <span className="font-mono text-white">public.profiles</span>.
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[#8E8E8E]">
                Ask the store administrator to promote your account UID in Supabase SQL Editor, or
                sign out and sign in with an authorised owner account.
              </p>

              <div className="mt-8 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-[#D6A52D] px-6 py-3 text-xs font-semibold tracking-[0.12em] uppercase text-[#080808] transition-colors hover:bg-[#E5B742]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign Out
                </button>
                <Link
                  to="/"
                  className="inline-flex min-h-[44px] w-full items-center justify-center border border-[#333333] px-6 py-2.5 text-xs font-semibold tracking-[0.1em] uppercase text-white transition-colors hover:border-[#D6A52D] hover:text-[#D6A52D]"
                >
                  Return to Storefront
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-6 border-t border-[#222222] pt-6 text-center">
                <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
                  Restricted Owner Portal
                </p>
                <h1 className="mt-2 font-editorial text-3xl font-medium text-white">
                  Administration Sign In
                </h1>
                <p className="mt-2 text-xs leading-relaxed text-[#8E8E8E]">
                  Public admin registration is disabled. Sign in with your Supabase-provisioned
                  owner credentials.
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-semibold tracking-[0.12em] uppercase text-[#C7C7C7]"
                  >
                    Email Address
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@adhouse.gm"
                    className="mt-2 h-11 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3.5 text-sm text-white placeholder-[#606060] focus:border-[#D6A52D] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-semibold tracking-[0.12em] uppercase text-[#C7C7C7]"
                  >
                    Password
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="mt-2 h-11 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3.5 text-sm text-white placeholder-[#606060] focus:border-[#D6A52D] focus:outline-none"
                  />
                </div>

                {(localError || authError) && (
                  <div className="border border-[#5A2D2D] bg-[#181010] px-4 py-3 text-xs text-[#F5B4B4]" role="alert">
                    {localError || authError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 bg-[#D6A52D] px-6 py-3 text-xs font-semibold tracking-[0.12em] uppercase text-[#080808] transition-colors hover:bg-[#E5B742] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  {submitting ? 'Verifying...' : 'Sign In to Dashboard'}
                </button>
              </form>

              <div className="mt-6 text-center">
                <Link
                  to="/"
                  className="text-xs font-medium tracking-[0.1em] uppercase text-[#8E8E8E] transition-colors hover:text-white"
                >
                  Back to Storefront
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
