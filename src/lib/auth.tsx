import { useEffect, useState, type ReactNode, useCallback } from 'react';
import type { MemberProfile } from './member-types';
import { normalize, fetchMemberMe, saveMemberMe, fetchVotes, loadIdentity } from './member-api';
import { AuthContext, type AuthUser } from './auth-context';

export type { AuthUser };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [votes, setVotes] = useState<Record<string, any>>({});
  const [isReady, setIsReady] = useState(false);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    try {
      const data = await fetchMemberMe();
      setProfile(data);
      const allVotes = await fetchVotes();
      setVotes(allVotes);
    } catch (err) {
      console.error('Failed to load member profile', err);
    }
  }, [user]);

  const updateProfile = useCallback(async (patch: Partial<MemberProfile>) => {
    const next = await saveMemberMe(patch);
    setProfile(next);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const markReady = (current: { id?: string; email?: string; user_metadata?: { full_name?: string; avatar_url?: string }; jwt: (force?: boolean) => Promise<string> } | null) => {
      if (cancelled) return;
      if (current) {
        setUser(normalize(current));
        fetchMemberMe().then((next) => { if (!cancelled) setProfile(next); }).catch(() => {});
        fetchVotes().then((next) => { if (!cancelled) setVotes(next); }).catch(() => {});
      }
      setIsReady(true);
    };

    const start = () => {
      loadIdentity().then((netlifyIdentity) => {
        if (cancelled) return;
        try {
          netlifyIdentity.init({ container: '#netlify-identity-modal', locale: 'en' });
          markReady(netlifyIdentity.currentUser());
          netlifyIdentity.on('login', (u: Parameters<typeof normalize>[0]) => {
            setUser(normalize(u));
            fetchMemberMe().then(setProfile).catch(() => {});
            fetchVotes().then(setVotes).catch(() => {});
            netlifyIdentity.close();
          });
          netlifyIdentity.on('logout', () => {
            setUser(null);
            setProfile(null);
            setVotes({});
          });
        } catch {
          markReady(null);
        }
      }).catch(() => markReady(null));
    };

    const idle = window.requestIdleCallback?.(start, { timeout: 1800 });
    const timer = window.setTimeout(start, 1200);
    return () => {
      cancelled = true;
      if (typeof idle === 'number') window.cancelIdleCallback?.(idle);
      window.clearTimeout(timer);
      loadIdentity().then((netlifyIdentity) => {
        try {
          netlifyIdentity.off('login');
          netlifyIdentity.off('logout');
        } catch {
          /* identity never started */
        }
      }).catch(() => {});
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isReady,
        login: () => { loadIdentity().then((netlifyIdentity) => netlifyIdentity.open('login')).catch(() => {}); },
        logout: () => { loadIdentity().then((netlifyIdentity) => netlifyIdentity.logout()).catch(() => {}); },
        openInvite: () => { loadIdentity().then((netlifyIdentity) => netlifyIdentity.open('signup')).catch(() => {}); },
        refreshProfile,
        updateProfile,
        votes,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
