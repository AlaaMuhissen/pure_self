import React, { useState, useCallback, useRef } from "react";
import { useAuth } from "@clerk/clerk-react";
import { motion, AnimatePresence } from "framer-motion";
import type { ContentRow, UserAccessRow, UserRow } from "../types";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080";


function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : "حدث خطأ";
}

async function apiFetch<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(msg || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

const ROLE_META: Record<string, { label: string; bg: string; color: string }> = {
  admin:      { label: "مديرة",  bg: "rgba(74,44,26,0.1)",    color: "#4a2c1a" },
  specialist: { label: "مختصة", bg: "rgba(123,74,45,0.09)",  color: "#7b4a2d" },
  user:       { label: "عضوة",  bg: "rgba(160,112,96,0.09)", color: "#a07060" },
};


const AdminUsersPage: React.FC = () => {
  const { getToken } = useAuth();

  const [query,       setQuery]       = useState("");
  const [users,       setUsers]       = useState<UserRow[]>([]);
  const [searching,   setSearching]   = useState(false);
  const [err,         setErr]         = useState<string | null>(null);
  const [updating,    setUpdating]    = useState<string | null>(null);
  const [toast,       setToast]       = useState<{ msg: string; ok: boolean } | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [contents, setContents] = useState<ContentRow[]>([]);
  const [accessByUser, setAccessByUser] = useState<Record<string, Set<string>>>({});
  const [accessOpenUserId, setAccessOpenUserId] = useState<string | null>(null);
  const [accessUpdating, setAccessUpdating] = useState<string | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3200);
  };

  const search = useCallback(async (q: string) => {
    try {
      setSearching(true); setErr(null); setHasSearched(true);
      const token = await getToken();
      if (!token) throw new Error("Missing token");
      const data = await apiFetch<{ success: boolean; data: UserRow[] }>(
        `/admin/users/search?q=${encodeURIComponent(q)}`, token
      );
      setUsers(data.data ?? []);
    } catch (e: unknown) {
      setErr(errMsg(e));
      setUsers([]);
    } finally {
      setSearching(false);
    }
  }, [getToken]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(val), 400);
  };

  const toggleSubscription = async (user: UserRow) => {
    try {
      setUpdating(user.id); setErr(null);
      const token = await getToken();
      if (!token) throw new Error("Missing token");
      const next = !user.subscription_active;
      const data = await apiFetch<{ success: boolean; data: UserRow }>(
        `/admin/users/${user.id}/subscription`, token,
        { method: "PATCH", body: JSON.stringify({ subscription_active: next }) }
      );
      setUsers(prev => prev.map(u => u.id === user.id ? data.data : u));
      showToast(
        next
          ? `✓ تم تفعيل اشتراك ${data.data.name}`
          : `✓ تم إيقاف اشتراك ${data.data.name}`,
        true
      );
    } catch (e: unknown) {
      setErr(errMsg(e));
      showToast("فشل تحديث الاشتراك ⚠️", false);
    } finally {
      setUpdating(null);
    }
  };

  const loadContents = useCallback(async () => {
  const token = await getToken();
  if (!token) throw new Error("Missing token");

  const data = await apiFetch<{ success?: boolean; data: ContentRow[] }>(
    `/content?published=true&limit=100`,
    token
  );

  setContents(data.data ?? []);
}, [getToken]);

const loadUserAccess = useCallback(async (userId: string) => {
  const token = await getToken();
  if (!token) throw new Error("Missing token");

  const data = await apiFetch<{ success: boolean; data: UserAccessRow[] }>(
    `/admin/users/${userId}/content-access`,
    token
  );

  setAccessByUser(prev => ({
    ...prev,
    [userId]: new Set((data.data ?? []).map(x => x.content_id)),
  }));
}, [getToken]);

const openAccessPanel = async (userId: string) => {
  try {
    const next = accessOpenUserId === userId ? null : userId;
    setAccessOpenUserId(next);

    if (next) {
      if (contents.length === 0) await loadContents();
      await loadUserAccess(userId);
    }
  } catch (e: unknown) {
    setErr(errMsg(e));
  }
};

const toggleContentAccess = async (userId: string, contentId: string) => {
  try {
    setAccessUpdating(`${userId}-${contentId}`);
    const token = await getToken();
    if (!token) throw new Error("Missing token");

    const hasAccess = accessByUser[userId]?.has(contentId);

    if (hasAccess) {
      await apiFetch<{ success: boolean }>(
        `/admin/users/${userId}/content/${contentId}/access`,
        token,
        { method: "DELETE" }
      );
    } else {
      await apiFetch<{ success: boolean }>(
        `/admin/users/${userId}/content/${contentId}/access`,
        token,
        { method: "POST" }
      );
    }

    setAccessByUser(prev => {
      const current = new Set(prev[userId] ?? []);
      if (hasAccess) current.delete(contentId);
      else current.add(contentId);

      return {
        ...prev,
        [userId]: current,
      };
    });

    showToast(hasAccess ? "تم إزالة الوصول" : "تم منح الوصول", true);
  } catch (e: unknown) {
    setErr(errMsg(e));
    showToast("فشل تحديث الوصول للمحتوى ⚠️", false);
  } finally {
    setAccessUpdating(null);
  }
};

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');

        .au-root {
          direction: rtl; font-family: 'Noto Naskh Arabic', serif;
          min-height: 100dvh; background: #FFF7F2;
          padding: clamp(18px,4vw,40px) clamp(14px,3vw,24px);
          padding-top: clamp(80px,12vw,96px);
          padding-bottom: max(env(safe-area-inset-bottom,0px), 100px);
          margin: 0 auto;
        }
        @media (max-width: 860px) {
          .au-root {
            padding-top : 40px;
           }
        }

        /* ── Header ── */
        .au-header {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(140,106,93,0.11);
          border-radius: 22px; overflow: hidden;
          overflow: hidden;
          box-shadow: 0 2px 16px rgba(140,106,93,0.07);
          margin-bottom: 22px;
        }
        .au-header-cover {
          height: 54px;
          background: linear-gradient(135deg,#8C6A5D 0%,#D9B8AE 55%,#FFF7F2 100%);
          position: relative;
        }
        .au-header-cover::before {
          content: '';    position: absolute; inset: 0; opacity: 0.15;
          background-image:
            url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='16' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E"),
            url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='10' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E");
          background-size: 64px 52px, 36px 30px;
          background-position: 0 0, 22px 18px;
        }
        .au-header-body { padding: 16px 22px 20px; display: flex; flex-direction: column; gap: 3px; }
        .au-eyebrow { font-size: 9px; font-weight: 700; letter-spacing: 0.28em; text-transform: uppercase; color: #D9B8AE; }
        .au-title { font-family: 'Amiri', serif; font-size: clamp(1.4rem,5vw,2rem); font-weight: 700; color: #2d1a0e; line-height: 1.1; }
        .au-sub { font-size: 0.82rem; color: #8C6A5D; margin-top: 2px; }

        /* ── Search ── */
        .au-search-wrap { position: relative; margin-bottom: 20px; }
        .au-search-icon { position: absolute; right: 16px; top: 50%; transform: translateY(-50%); font-size: 1rem; opacity: 0.35; pointer-events: none; }
        .au-search-input {
        //   width: 100%; 
        // padding: 16px 0px 16px 0px;
        width: 100%;
        padding: 14px 48px 14px 50px;
          border-radius: 16px; border: 1.5px solid rgba(140,106,93,0.15);
          background: rgba(255,255,255,0.94);
          box-sizing: border-box;
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.95rem; color: #2d1a0e;
          outline: none; direction: rtl; -webkit-appearance: none;
          box-shadow: 0 2px 12px rgba(140,106,93,0.06);
          transition: all 0.22s ease;
        }
        .au-search-input:focus {  border-color: rgba(140,106,93,0.45); background: white; box-shadow:  0 0 0 4px rgba(140,106,93,0.07), 0 2px 12px rgba(140,106,93,0.08); }
        .au-search-input::placeholder { color: #D9B8AE; }

        .au-search-spinner {
          position: absolute; left: 16px; top: 50%;
          transform: translateY(-50%);
          width: 18px; height: 18px;
          border: 2px solid rgba(140,106,93,0.12);  border-top-color: #8C6A5D;
          border-radius: 50%; animation: au-spin 0.7s linear infinite;
        }

        .au-access-btn {
          padding: 9px 16px;
          border-radius: 11px;
          border: 1.5px solid rgba(140,106,93,0.16);
          background: rgba(255,247,242,0.75);
          color: #8C6A5D;
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.8rem;
          font-weight: 800;
          cursor: pointer;
        }

        .au-access-panel {
          border-top: 1px solid rgba(140,106,93,0.07);
          padding: 12px 16px 16px;
          background: rgba(255,247,242,0.58);
          overflow: hidden;
        }

        .au-access-title {
          font-family: 'Amiri', serif;
          font-size: 0.98rem;
          font-weight: 700;
          color: #2d1a0e;
          margin-bottom: 10px;
        }

        .au-content-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 10px 0;
          border-top: 1px solid rgba(74,44,26,0.06);
        }

        .au-content-row:first-of-type {
          border-top: none;
        }

        .au-content-info {
          min-width: 0;
        }

        .au-content-title {
          font-size: 0.84rem;
          font-weight: 800;
          color: #2d1a0e;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .au-content-meta {
          font-size: 0.7rem;
          color: #D9B8AE;
          margin-top: 2px;
        }

        .au-content-toggle {
          border: none;
          border-radius: 999px;
          padding: 8px 13px;
          background:  linear-gradient(135deg,#8C6A5D,#D9B8AE );
          color: white;
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.72rem;
          font-weight: 800;
          cursor: pointer;
          flex-shrink: 0;
        }

        .au-content-toggle.active {
          background: rgba(239,68,68,0.08);
          color: #dc2626;
          border: 1px solid rgba(239,68,68,0.18);
        }
        @keyframes au-spin { to { transform: translateY(-50%) rotate(360deg); } }

        /* ── Error ── */
        .au-error {
          padding: 11px 15px; border-radius: 13px; margin-bottom: 16px;
          background: rgba(239,68,68,0.06); border: 1px solid rgba(239,68,68,0.15);
          color: #dc2626; font-size: 0.82rem; font-weight: 600;
          display: flex; align-items: center; gap: 7px;
        }

        /* ── Hint / empty ── */
        .au-hint {
          padding: clamp(48px,8vw,64px) 24px; text-align: center;
          display: flex; flex-direction: column; align-items: center; gap: 10px;
          background: rgba(255,255,255,0.7);
          border: 1px solid rgba(74,44,26,0.08); border-radius: 20px;
        }
        .au-hint-icon  { font-size: 2.8rem; opacity: 0.22; }
        .au-hint-title { font-family: 'Amiri', serif; font-size: 1rem; font-weight: 700; color: #2d1a0e; opacity: 0.38; }
        .au-hint-sub   { font-size: 0.8rem; color: #a07060; opacity: 0.6; }

        /* ── Count ── */
        .au-count { font-size: 0.78rem; font-weight: 700; color: #D9B8AE; margin-bottom: 12px; padding: 0 4px; display: flex; align-items: center; gap: 6px; }
        .au-count strong { color: #8C6A5D; font-family: 'Amiri', serif; font-size: 1rem; }

        /* ── Card ── */
        .au-card {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(140,106,93,0.1); border-radius: 18px;
          box-shadow: 0 2px 12px rgba(140,106,93,0.05); overflow: hidden;
          transition: box-shadow 0.2s ease, border-color 0.2s ease;
        }
        .au-card:hover { box-shadow: 0 4px 20px rgba(140,106,93,0.1); border-color: rgba(140,106,93,0.18); }
        .au-card-top { padding: 14px 16px; display: flex; align-items: center; gap: 12px; }

        .au-avatar { width: 50px; height: 50px; border-radius: 14px; object-fit: cover; flex-shrink: 0; border: 1.5px solid rgba(140,106,93,0.12); box-shadow: 0 2px 8px rgba(140,106,93,0.1); }
        .au-avatar-fallback { width: 50px; height: 50px; border-radius: 14px; background: linear-gradient(135deg, #8C6A5D, #D9B8AE); display: flex; align-items: center; justify-content: center; font-family: 'Amiri', serif; font-size: 1.3rem; font-weight: 700; color: white; flex-shrink: 0; border: 1.5px solid rgba(140,106,93,0.18); }

        .au-user-info { flex: 1; min-width: 0; }
        .au-user-name  { font-family: 'Amiri', serif; font-size: 1rem; font-weight: 700; color: #2d1a0e; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .au-user-email { font-size: 0.72rem;  color: #D9B8AE; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }
        .au-user-uname { font-size: 0.68rem; color: #D9B8AE; margin-top: 1px; }

        .au-badges { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; flex-shrink: 0; }
        .au-role-badge { font-size: 0.62rem; font-weight: 800; padding: 3px 9px; border-radius: 100px; white-space: nowrap; }
        .au-sub-badge  { font-size: 0.62rem; font-weight: 800; padding: 3px 9px; border-radius: 100px; white-space: nowrap; }
        .au-sub-on  { background: rgba(5,150,105,0.08);  color: #059669; border: 1px solid rgba(5,150,105,0.18); }
        .au-sub-off { background: rgba(160,112,96,0.08); color: #a07060; border: 1px solid rgba(160,112,96,0.18); }

        .au-divider  { height: 1px; background: rgba(140,106,93,0.06); margin: 0 16px; }
        .au-actions  { padding: 11px 16px; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
        .au-joined   { font-size: 0.68rem; color: #D9B8AE; font-weight: 600; }

        .au-toggle {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 9px 18px; border-radius: 11px;
          font-family: 'Noto Naskh Arabic', serif; font-size: 0.8rem; font-weight: 700;
          cursor: pointer; transition: all 0.2s ease; border: 1.5px solid transparent;
          -webkit-tap-highlight-color: transparent; white-space: nowrap;
        }
        .au-toggle-on  { background: linear-gradient(135deg, #8C6A5D,#D9B8AE); color: white; box-shadow: 0 3px 10px rgba(140,106,93,0.2); }
        .au-toggle-on:hover:not(:disabled)  { box-shadow: 0 5px 16px rgba(140,106,93,0.3); transform: translateY(-1px); }
        .au-toggle-off { background: rgba(140,106,93,0.06); color: #8C6A5D; border-color: rgba(140,106,93,0.15); }
        .au-toggle-off:hover:not(:disabled) { background: rgba(140,106,93,0.11); }
        .au-toggle:disabled { opacity: 0.45; cursor: not-allowed; transform: none !important; }

        .au-spinner { width: 14px; height: 14px; border-radius: 50%; flex-shrink: 0; border: 2px solid rgba(255,255,255,0.25); border-top-color: white; animation: au-spin2 0.7s linear infinite; }
        .au-spinner-inv { border: 2px solid rgba(140,106,93,0.12); border-top-color:  #8C6A5D; }
        @keyframes au-spin2 { to { transform: rotate(360deg); } }

        /* ── Skeleton ── */
        .au-skel { border-radius: 10px; background: linear-gradient(90deg,rgba(140,106,93,0.05) 25%,rgba(140,106,93,0.09) 50%,rgba(140,106,93,0.05) 75% ); background-size: 200% 100%; animation: au-shim 1.4s infinite; }
        @keyframes au-shim { to { background-position: -200% 0; } }

        /* ── Toast ── */
        .au-toast { position: fixed; bottom: max(env(safe-area-inset-bottom,0px),88px); left: 50%; transform: translateX(-50%); z-index: 99; min-width: 220px; max-width: 90vw; padding: 12px 22px; border-radius: 14px; font-family: 'Noto Naskh Arabic', serif; font-size: 0.85rem; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 8px 32px rgba(0,0,0,0.18); white-space: nowrap; direction: rtl; }
        .au-toast-ok  {  background: #8C6A5D; color: white; }
        .au-toast-err { background: #dc2626; color: white; }
      `}</style>

      <div className="au-root">

        {/* Header */}
        <div className="au-header">
          <div className="au-header-cover" />
          <div className="au-header-body">
            <div className="au-eyebrow">لوحة الإدارة</div>
            <h1 className="au-title">إدارة المستخدمين</h1>
            <p className="au-sub">ابحثي عن مستخدمة وفعّلي أو أوقفي اشتراكها.</p>
          </div>
        </div>

        {/* Search */}
        <div className="au-search-wrap">
          <span className="au-search-icon">🔍</span>
          <input
            className="au-search-input"
            type="text"
            value={query}
            onChange={e => handleQueryChange(e.target.value)}
            placeholder="ابحثي بالاسم، اسم المستخدمة، أو البريد..."
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
          {searching && <span className="au-search-spinner" />}
        </div>

        {/* Error */}
        <AnimatePresence>
          {err && (
            <motion.div className="au-error"
              initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <span>⚠️</span> {err}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hint before first search */}
        {!hasSearched && !searching && (
          <div className="au-hint">
            <div className="au-hint-icon">👥</div>
            <div className="au-hint-title">ابدئي البحث</div>
            <p className="au-hint-sub">اكتبي اسماً أو بريداً للبحث عن مستخدمة</p>
          </div>
        )}

        {/* No results */}
        {hasSearched && !searching && users.length === 0 && (
          <motion.div className="au-hint" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
            <div className="au-hint-icon">🔎</div>
            <div className="au-hint-title">لا توجد نتائج</div>
            <p className="au-hint-sub">جربي كلمة بحث مختلفة</p>
          </motion.div>
        )}

        {/* Skeleton while loading */}
        {searching && users.length === 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} style={{ background: "rgba(255,255,255,0.9)", borderRadius: 18, border: "1px solid rgba(74,44,26,0.08)", padding: "14px 16px", display: "flex", gap: 12, alignItems: "center" }}>
                <div className="au-skel" style={{ width: 50, height: 50, borderRadius: 14, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 7 }}>
                  <div className="au-skel" style={{ width: "42%", height: 16, animationDelay: `${i * 0.1}s` }} />
                  <div className="au-skel" style={{ width: "62%", height: 12, animationDelay: `${i * 0.12}s` }} />
                  <div className="au-skel" style={{ width: "30%", height: 10, animationDelay: `${i * 0.14}s` }} />
                </div>
                <div className="au-skel" style={{ width: 80, height: 28, borderRadius: 100, flexShrink: 0 }} />
              </div>
            ))}
          </div>
        )}

        {/* Results list */}
        {users.length > 0 && (
          <>
            <div className="au-count">
              <strong>{users.length}</strong> نتيجة
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <AnimatePresence mode="popLayout">
                {users.map((u, idx) => {
                  const roleMeta   = ROLE_META[u.role] ?? ROLE_META["user"];
                  const isUpdating = updating === u.id;

                  return (
                    <motion.div
                      key={u.id}
                      className="au-card"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      layout
                      transition={{ delay: idx * 0.04, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {/* Top row */}
                      <div className="au-card-top">
                        {u.profile_image
                          ? <img src={u.profile_image} className="au-avatar" alt="" />
                          : <div className="au-avatar-fallback">{u.name?.charAt(0) ?? "?"}</div>
                        }

                        <div className="au-user-info">
                          <div className="au-user-name">{u.name}</div>
                          <div className="au-user-email">{u.email}</div>
                          <div className="au-user-uname">@{u.username}</div>
                        </div>

                        <div className="au-badges">
                          <span className="au-role-badge"
                            style={{ background: roleMeta.bg, color: roleMeta.color }}>
                            {roleMeta.label}
                          </span>
                          <span className={`au-sub-badge ${u.subscription_active ? "au-sub-on" : "au-sub-off"}`}>
                            {u.subscription_active ? "مشتركة ✓" : "غير مشتركة"}
                          </span>
                        </div>
                      </div>

                      <div className="au-divider" />

                      {/* Actions row */}
                      <div className="au-actions">
                        <span className="au-joined">
                          انضمت:{" "}
                          {new Date(u.created_at).toLocaleDateString("ar-SA", {
                            year: "numeric", month: "short", day: "numeric",
                          })}
                        </span>

                        <motion.button
                          className={`au-toggle ${u.subscription_active ? "au-toggle-off" : "au-toggle-on"}`}
                          onClick={() => toggleSubscription(u)}
                          disabled={isUpdating}
                          whileTap={{ scale: 0.94 }}
                        >
                          {isUpdating
                            ? <span className={`au-spinner${u.subscription_active ? " au-spinner-inv" : ""}`} />
                            : <span>{u.subscription_active ? "⛔" : "✅"}</span>
                          }
                          {isUpdating
                            ? "جاري التحديث..."
                            : u.subscription_active ? "إيقاف الاشتراك" : "تفعيل الاشتراك"
                          }
                        </motion.button>
                          <motion.button
                            className="au-access-btn"
                            onClick={() => openAccessPanel(u.id)}
                            whileTap={{ scale: 0.94 }}
                          >
                            🎁 محتوى خاص
                          </motion.button>
                      </div>
                   
               
                  <AnimatePresence>
                      {accessOpenUserId === u.id && (
                        <motion.div
                          className="au-access-panel"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                        >
                          <div className="au-access-title">منح وصول لمحتوى محدد</div>

                          {contents.map((content) => {
                            const hasAccess = accessByUser[u.id]?.has(content.id);
                            const key = `${u.id}-${content.id}`;

                            return (
                              <div key={content.id} className="au-content-row">
                                <div className="au-content-info">
                                  <div className="au-content-title">{content.title}</div>
                                  <div className="au-content-meta">
                                    {content.type} · {content.is_free ? "مجاني" : `${content.price ?? 0}₪`}
                                  </div>
                                </div>

                                <button
                                  className={`au-content-toggle ${hasAccess ? "active" : ""}`}
                                  disabled={accessUpdating === key}
                                  onClick={() => toggleContentAccess(u.id, content.id)}
                                >
                                  {accessUpdating === key
                                    ? "..."
                                    : hasAccess
                                      ? "إزالة الوصول"
                                      : "منح الوصول"}
                                </button>
                              </div>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                </motion.div>
                    
                  );
               })}
              </AnimatePresence>
            </div>
          </>
        )}
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            className={`au-toast ${toast.ok ? "au-toast-ok" : "au-toast-err"}`}
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.94 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AdminUsersPage;