import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth, useUser } from "@clerk/clerk-react";

import type { ApiResponse, AppUser, ContentItem } from "../../types";
import { apiFetch } from "../../lib/api";
import { fetchPublishedContent } from "../../features/content/contentApi";
import { SessionContext } from "../context/SessionContext";


function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export const SessionProvider = ({ children }: { children: React.ReactNode }) => {
  const { isLoaded, isSignedIn, user: clerkUser } = useUser();
  const { getToken } = useAuth();

  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [isLoadingUser, setIsLoadingUser] = useState(false);
  const [userError, setUserError] = useState<string | null>(null);

  const [contentLibrary, setContentLibrary] = useState<ContentItem[]>([]);
  const [isLoadingContent, setIsLoadingContent] = useState(false);
  const [contentError, setContentError] = useState<string | null>(null);
  console.log("SessionProvider - Clerk user:", clerkUser);


  const refreshUser = useCallback(async () => {
    console.log("Refreshing user session...");
    if (!isLoaded) return;
    console.log("User loaded. Signed in:", isSignedIn);     
    if (!isSignedIn) {
      setAppUser(null);
      setUserError(null);
      return;
    }
    console.log("User is signed in, fetching app user data...");

    setIsLoadingUser(true);
    setUserError(null);

    try {
      const token = await getToken();
      console.log("Obtained token for user:", token);
      if (!token) {
        throw new Error("Missing Clerk token");
      }

      const res = await apiFetch<ApiResponse<AppUser>>("/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
        console.log("Fetched user data:", res);

      if (!res.success || !res.data) {
        throw new Error(res.error || "Failed to fetch user");
      }
    
      const normalizedUser: AppUser = {
        ...res.data,
        role: (res.data.role ?? "user").toLowerCase() as AppUser["role"],
        subscription_active: Boolean(res.data.subscription_active),
      };
      console.log("Fetched user data:", normalizedUser);

      setAppUser(normalizedUser);
    } catch (error: unknown) {
      setUserError(getErrorMessage(error, "Failed to load user"));
      setAppUser(null);
    } finally {
      setIsLoadingUser(false);
    }
  }, [getToken, isLoaded, isSignedIn]);

  const refreshContent = useCallback(async () => {
    setIsLoadingContent(true);
    setContentError(null);

    try {
      const data = await fetchPublishedContent({ limit: 100 });

      const normalizedContent: ContentItem[] = data.map((item) => ({
        id: item.id,
        type: item.type,
        title: item.title,
        description: item.description ?? "",
        image_url: item.image_url ?? "",
        price:
          item.price == null
            ? null
            : typeof item.price === "number"
              ? item.price
              : Number(item.price),
        currency: item.currency ?? "dollar",
        is_free: item.is_free ?? false,
        preview_body: item.preview_body ?? null,
        content_body: item.content_body ?? null,
        is_published: item.is_published ?? true,
        created_at: item.created_at,
      }));

      setContentLibrary(normalizedContent);
    } catch (error: unknown) {
      setContentError(getErrorMessage(error, "Failed to load content"));
    } finally {
      setIsLoadingContent(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    refreshContent();
  }, [refreshContent]);

  const isAdmin = appUser?.role === "admin";
  const isSpecialist = appUser?.role === "specialist";
  const isSubscribed = Boolean(
    appUser && (appUser.subscription_active || isAdmin)
  );

  const value = useMemo(
    () => ({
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
    }),
    [
      clerkUser,
      appUser,
      isLoadingUser,
      userError,
      refreshUser,
      contentLibrary,
      isLoadingContent,
      contentError,
      refreshContent,
      isAdmin,
      isSpecialist,
      isSubscribed,
    ]
  );

  return (
    <SessionContext.Provider value={value}>
      {children}
    </SessionContext.Provider>
  );
};