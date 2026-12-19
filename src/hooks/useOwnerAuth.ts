import { useCallback, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase/client';

export interface OwnerProfile {
  id: string;
  email: string;
  full_name: string | null;
  role: 'owner' | 'customer';
}

export interface OwnerAuthState {
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: OwnerProfile | null;
  isOwner: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

export function useOwnerAuth(): OwnerAuthState {
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<OwnerProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadProfile = useCallback(async (activeSession: Session | null) => {
    if (!supabase || !activeSession?.user) {
      setProfile(null);
      return;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, role')
      .eq('id', activeSession.user.id)
      .maybeSingle();

    if (error) {
      setProfile(null);
      setAuthError(`Could not verify owner permissions: ${error.message}`);
      return;
    }

    setAuthError(null);
    setProfile(data ?? null);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthError(error.message);
          setSession(null);
          setProfile(null);
        } else {
          setSession(data.session);
          await loadProfile(data.session);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      void loadProfile(nextSession);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase) {
        return { ok: false, error: 'Supabase is not configured.' };
      }

      setAuthError(null);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setAuthError(error.message);
        return { ok: false, error: error.message };
      }

      setSession(data.session);
      await loadProfile(data.session);
      return { ok: true };
    },
    [loadProfile],
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setAuthError(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadProfile(session);
  }, [loadProfile, session]);

  return {
    loading,
    session,
    user: session?.user ?? null,
    profile,
    isOwner: Boolean(session?.user && profile?.role === 'owner'),
    authError,
    signIn,
    signOut,
    refreshProfile,
  };
}
