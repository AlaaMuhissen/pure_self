/**
 * SessionProvider.tsx — src/app/providers
 *
 * Fetches and holds the current user + content library for the entire app.
 * Wrap the app root with this so every page can call useSession().
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth, useUser } from '@clerk/clerk-react';

import type { ApiResponse, AppUser, ContentItem } from '../../types';
import { apiFetch }              from '../../lib/api';
import { fetchPublishedContent } from '../../features/content/contentApi';
import { SessionContext }        from '../context/SessionContext';
import { normalizeCurrency } from '../../lib/currency';

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export const SessionProvider = ({ children }: { children: React.ReactNode }) => {
  const { isLoaded, isSignedIn, user: clerkUser } = useUser();
  const { getToken } = useAuth();

  const [appUser,         setAppUser]         = useState<AppUser | null>(null);
  const [isLoadingUser,   setIsLoadingUser]   = useState(false);
  const [userError,       setUserError]       = useState<string | null>(null);

  const [contentLibrary,    setContentLibrary]    = useState<ContentItem[]>([]);
  const [isLoadingContent,  setIsLoadingContent]  = useState(false);
  const [contentError,      setContentError]      = useState<string | null>(null);

  // ── User ──────────────────────────────────────────────────────────────────

  const refreshUser = useCallback(async () => {
    if (!isLoaded) return;

    // Clear user state immediately when signed out
    if (!isSignedIn) {
      setAppUser(null);
      setUserError(null);
      return;
    }

    setIsLoadingUser(true);
    setUserError(null);

    try {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');

      const res = await apiFetch<ApiResponse<AppUser>>('/me', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.success || !res.data) {
        throw new Error(res.error || 'Failed to fetch user');
      }

      // Normalise role to lowercase and coerce subscription_active to boolean
      // in case the API returns inconsistent casing or 0/1 integers.
      setAppUser({
        ...res.data,
        role:                (res.data.role ?? 'user').toLowerCase() as AppUser['role'],
        subscription_active: Boolean(res.data.subscription_active),
      });
    } catch (error: unknown) {
      setUserError(getErrorMessage(error, 'Failed to load user'));
      setAppUser(null);
    } finally {
      setIsLoadingUser(false);
    }
  }, [getToken, isLoaded, isSignedIn]);

  // ── Content library ───────────────────────────────────────────────────────

  const refreshContent = useCallback(async () => {
    setIsLoadingContent(true);
    setContentError(null);

    try {
      const data = await fetchPublishedContent({ limit: 100 });

      // Normalise nullable fields so every ContentItem in the library
      // has consistent types regardless of what the API returns.
      setContentLibrary(data.map(item => ({
        id:           item.id,
        type:         item.type,
        title:        item.title,
        description:  item.description  ?? '',
        image_url:    item.image_url    ?? '',
        price:        item.price == null ? null
                        : typeof item.price === 'number' ? item.price
                        : Number(item.price),
        currency:     normalizeCurrency(item.currency),
        is_free:      item.is_free      ?? false,
        preview_body: item.preview_body ?? null,
        content_body: item.content_body ?? null,
        is_published: item.is_published ?? true,
        created_at:   item.created_at,
      })));
    } catch (error: unknown) {
      setContentError(getErrorMessage(error, 'Failed to load content'));
    } finally {
      setIsLoadingContent(false);
    }
  }, []);

  // ── Bootstrap ─────────────────────────────────────────────────────────────

  useEffect(() => { refreshUser();    }, [refreshUser]);
  useEffect(() => { refreshContent(); }, [refreshContent]);

  // ── Derived flags ─────────────────────────────────────────────────────────

  const isAdmin      = appUser?.role === 'admin';
  const isSpecialist = appUser?.role === 'specialist';
  const isSubscribed = Boolean(appUser && (appUser.subscription_active || isAdmin));

  // ── Context value ─────────────────────────────────────────────────────────

  const value = useMemo(() => ({
    clerkUser: clerkUser ?? null,
    appUser,
    isLoadingUser,
    userError,
    refreshUser,
    contentLibrary,
    setContentLibrary,
    isLoadingContent,
    contentError,
    refreshContent,
    isAdmin,
    isSpecialist,
    isSubscribed,
  }), [
    clerkUser, appUser, isLoadingUser, userError, refreshUser,
    contentLibrary, isLoadingContent, contentError, refreshContent,
    isAdmin, isSpecialist, isSubscribed,
  ]);

  return (
    <SessionContext.Provider value={value}>
      {children}
    </SessionContext.Provider>
  );
};