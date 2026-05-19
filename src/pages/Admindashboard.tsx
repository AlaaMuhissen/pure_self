import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from "@clerk/clerk-react";
import { motion, AnimatePresence } from 'framer-motion';
import type { AdminContentFull, AdminContentRow, AdminPayload, ContentType } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080';

async function apiFetch<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

const TYPE_META: Record<string, { label: string; icon: string; color: string }> = {
  video:   { label: 'فيديو',      icon: '🎬', color: '#6366f1' },
  book:    { label: 'كتاب',       icon: '📖', color: '#7b4a2d' },
  article: { label: 'مقال',       icon: '📝', color: '#d97706' },
  session: { label: 'جلسة خاصة', icon: '🧘‍♀️', color: '#4a2c1a' },
};

async function getSubscribersCount(token: string) {
  const res = await fetch(`${API_BASE}/me/stats/subscribers`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch subscribers");
  return (await res.json()).total;
}

async function getTodaySessions(token: string) {
  const res = await fetch(`${API_BASE}/me/stats/today-sessions`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch today sessions");
  return (await res.json()).total;
}

const AdminDashboard: React.FC = () => {
  const { getToken } = useAuth();

  const [library,     setLibrary]     = useState<AdminContentRow[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [err,         setErr]         = useState<string | null>(null);
  const [editingId,   setEditingId]   = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [pdfFile,     setPdfFile]     = useState<File | null>(null);
  const [subscribers,   setSubscribers]   = useState<number>(0);
  const [todaySessions, setTodaySessions] = useState<number>(0);

  const defaultNewItem: AdminPayload = {
    type: "video", currency: "JD", is_free: false,
    is_published: true, price: 0, preview_body: "", content_body: "",
  };

  const isEditing = editingId !== null;
  const [newItem, setNewItem] = useState<AdminPayload>(defaultNewItem);

  useEffect(() => {
    (async () => {
      try { const token = await getToken(); if (!token) return; setSubscribers(await getSubscribersCount(token)); }
      catch (e) { console.error(e); }
    })();
  }, [getToken]);

  useEffect(() => {
    (async () => {
      try { const token = await getToken(); if (!token) return; setTodaySessions(await getTodaySessions(token)); }
      catch (e) { console.error(e); }
    })();
  }, [getToken]);

  const loadContent = useCallback(async () => {
    const token = await getToken(); if (!token) throw new Error("Missing auth token");
    const data = await apiFetch<{ ok: boolean; items: AdminContentRow[] }>("/admin/content", token);
    setLibrary(data.items ?? []);
  }, [getToken]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try { setLoading(true); setErr(null); await loadContent(); }
      catch (e: unknown) { if (!mounted) return; setErr(e instanceof Error ? e.message : "Failed to load"); }
      finally { if (mounted) setLoading(false); }
    })();
    return () => { mounted = false; };
  }, [loadContent]);

  const stats = useMemo(() => [
    { label: 'المشتركات',     value: String(subscribers),     icon: '👥', bg: 'rgba(255,255,255,0.92)',   color: '#4a2c1a' },
    { label: 'المحتوى النشط', value: String(library.length), icon: '📚', bg: 'rgba(255,255,255,0.92)',  color: '#7b4a2d' },
    { label: 'جلسات اليوم',   value: String(todaySessions),   icon: '🗓', bg: 'rgba(255,255,255,0.92)', color: '#a07060' },
  ], [library.length, subscribers, todaySessions]);

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنتِ متأكدة من الحذف؟')) return;
    try {
      const token = await getToken(); if (!token) throw new Error('Missing auth token');
      await apiFetch<{ ok: boolean }>(`/admin/content/${id}`, token, { method: 'DELETE' });
      setLibrary(prev => prev.filter(x => x.id !== id));
    } catch (e: unknown) { setErr(e instanceof Error ? e.message : 'Delete failed'); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setFormLoading(true);
    try {
      const token = await getToken(); if (!token) throw new Error("Missing auth token");
      const payload: AdminPayload = {
        type: newItem.type, title: newItem.title, description: newItem.description,
        image_url: newItem.image_url || null, is_free: !!newItem.is_free,
        price: newItem.is_free ? 0 : newItem.price != null ? Number(newItem.price) : null,
        currency: newItem.currency ?? "dollar", preview_body: newItem.preview_body ?? null,
        content_body: newItem.content_body ?? null, is_published: newItem.is_published ?? true,
      };
      const item = { ...payload };
      const details = {
        source_url: newItem.source_url ?? null, reading_minutes: newItem.reading_minutes ?? null,
        author: newItem.author ?? null, pages: newItem.pages ?? null, isbn: newItem.isbn ?? null,
      };
      const formData = new FormData();

      if (newItem.type === "video") {
        if (newItem.video_url?.trim()) payload.video_url = newItem.video_url.trim();
        if (typeof newItem.video_seconds !== "undefined") payload.video_seconds = newItem.video_seconds ?? null;
        if (typeof newItem.provider !== "undefined") payload.provider = newItem.provider ?? null;
      }
      if (newItem.type === "article") {
        details.source_url = newItem.source_url?.trim() || null;
        details.reading_minutes = newItem.reading_minutes ?? null;
        details.author = newItem.author?.trim() || null;
      }
      if (newItem.type === "book") {
        details.pages = newItem.pages ?? null;
        details.isbn = newItem.isbn?.trim() || null;
      }
      if (newItem.type === "session") {
        payload.therapist_id = newItem.therapist_id?.trim() || null;
        payload.session_minutes = newItem.session_minutes;
        payload.meeting_type = newItem.meeting_type;
      }

      formData.append("item", JSON.stringify(item));
      formData.append("details", JSON.stringify(details));
      if (pdfFile) formData.append("pdf", pdfFile);

      if (isEditing && editingId) {
        await apiFetch(`/admin/content/${editingId}`, token, { method: "PATCH", body: JSON.stringify(payload) });
      } else {
        const res = await fetch(`${API_BASE}/admin/content`, {
          method: "POST", headers: { Authorization: `Bearer ${token}` }, body: formData,
        });
        if (!res.ok) throw new Error(await res.text());
      }
      resetForm(); await loadContent();
    } catch (e: unknown) { setErr(e instanceof Error ? e.message : "Save failed"); }
    finally { setFormLoading(false); }
  };

  const openEdit = async (itemId: string) => {
    try {
      const token = await getToken(); if (!token) throw new Error('Missing auth token');
      const data = await apiFetch<{ ok: boolean; item: AdminContentFull }>(`/admin/content/${itemId}`, token);
      const full = data.item;
      setEditingId(itemId); setShowAddForm(true);
      setNewItem({
        type: full.type, title: full.title ?? "", description: full.description ?? "",
        image_url: full.image_url ?? "", price: full.price ?? 0, currency: full.currency ?? "JD",
        is_free: full.is_free ?? false, is_published: full.is_published ?? true,
        preview_body: full.preview_body ?? "", content_body: full.content_body ?? "",
        video_url: full.details?.video_url ?? "", video_seconds: full.details?.video_seconds ?? undefined,
        provider: full.details?.provider ?? undefined, source_url: full.details?.source_url ?? undefined,
        reading_minutes: full.details?.reading_minutes ?? undefined,
        pages: full.details?.pages ?? undefined, isbn: full.details?.isbn ?? undefined,
        pdf_url: full.details?.pdf_url ?? undefined, therapist_id: full.details?.therapist_id ?? undefined,
        session_minutes: full.details?.session_minutes ?? 60,
        meeting_type: full.details?.meeting_type ?? "zoom",
      });
    } catch (e: unknown) { setErr(e instanceof Error ? e.message : "Edit load failed"); }
  };

  const resetForm = () => { setShowAddForm(false); setEditingId(null); setNewItem(defaultNewItem); };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto Naskh Arabic:wght@400;600;700&display=swap');

        .ad-root {
          direction: rtl; font-family: 'Noto Naskh Arabic', serif;
          min-height: 100dvh; background: #FFF7F2;
          padding: clamp(18px,4vw,40px) clamp(14px,3vw,24px);
          padding-top: clamp(80px,12vw,96px);
          padding-bottom: max(env(safe-area-inset-bottom,0px), 100px);
          margin: 0 auto;
        }
          @media (max-width: 860px) {
                  .ad-root {
                    padding-top : 40px;
                  }
                }
        /* ── Page header card ── */
        .ad-header-card {
          background: rgba(255,255,255,0.92);

          border: 1px solid rgba(140,106,93,0.11);
          border-radius: 22px; overflow: hidden;
          box-shadow:  0 2px 16px rgba(140,106,93,0.07);
          margin-bottom: 22px;
        }
        .ad-header-cover {
          height: 54px;
          background: linear-gradient(135deg, #8C6A5D 0%, #D9B8AE 55%, #FFF7F2 100%);
          position: relative;
        }
        .ad-header-cover::before {
          content: ''; position: absolute; inset: 0; opacity: 0.08;
          background-image:
            url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='16' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E"),
            url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='10' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E");
          background-size: 28px 28px, 44px 44px;
        }
        .ad-header-body {
          padding: 16px 22px 20px;
          display: flex; align-items: center; justify-content: space-between; gap: 14px;
          flex-wrap: wrap;
        }
        .ad-header-text {}
        .ad-eyebrow { font-size: 9px; font-weight: 700; letter-spacing: 0.28em; text-transform: uppercase; color: #D9B8AE; }
        .ad-title { font-family: 'Amiri', serif; font-size: clamp(1.4rem,5vw,2rem); font-weight: 700;  color: #2d1a0e; line-height: 1.1;  }
        .ad-subtitle { font-size: 0.82rem; color: #8C6A5D; margin-top: 2px; }

        /* ── Add button ── */
        .ad-btn-add {
          display: inline-flex; align-items: center; gap: 7px;
          padding: 11px 20px; border-radius: 13px;
          background: linear-gradient(135deg, #8C6A5D, #D9B8AE);
          color: white; border: none;
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.85rem; font-weight: 700; cursor: pointer;
          box-shadow: 0 3px 12px rgba(140,106,93,0.22);
          transition: all 0.2s ease; white-space: nowrap;
          flex-shrink: 0;
        }
        .ad-btn-add:hover { box-shadow: 0 5px 18px rgba(140,106,93,0.32); transform: translateY(-1px); }

        /* ── Error ── */
        .ad-error {
          padding: 11px 15px; border-radius: 13px; margin-bottom: 18px;
          background: rgba(239,68,68,0.06); border: 1px solid rgba(239,68,68,0.15);
          color: #dc2626; font-size: 0.82rem; font-weight: 600;
          display: flex; align-items: center; gap: 7px;
        }

        /* ── Stats grid ── */
        .ad-stats { display: grid; grid-template-columns: repeat(3,1fr); gap: 12px; margin-bottom: 22px; }
        @media (max-width: 480px) { .ad-stats { grid-template-columns: 1fr 1fr; } }

        .ad-stat-card {
          border-radius: 18px; padding: 18px 16px;
          border: 1px solid rgba(140,106,93,0.08);
          box-shadow: 0 2px 10px rgba(140,106,93,0.05);
          display: flex; flex-direction: column; gap: 7px;
        }
        .ad-stat-icon  { font-size: 1.4rem; line-height: 1; }
        .ad-stat-label { font-size: 0.72rem; font-weight: 600; opacity: 0.7; }
        .ad-stat-value { font-family: 'Amiri', serif; font-size: 1.8rem; font-weight: 700; line-height: 1; }

        /* ══════════ MODAL ══════════ */
        .ad-modal-backdrop {
          position: fixed; inset: 0; z-index: 100;
          background: rgba(20,8,4,0.5); backdrop-filter: blur(6px);
          display: flex; align-items: center; justify-content: center;
          padding: 16px;
        }
        @media (max-width: 640px) {
          .ad-modal-backdrop { align-items: flex-end; padding: 0; }
        }

        .ad-modal {
          width: min(740px, calc(100vw - 32px));
          max-height: calc(100dvh - 40px);
          overflow-y: auto; overflow-x: hidden; box-sizing: border-box;
          background: rgba(255,255,255,0.97);
          border: 1px solid rgba(140,106,93,0.12);
          border-radius: 24px; padding: clamp(20px,5vw,36px);
          box-shadow:  0 20px 60px rgba(140,106,93,0.18);
          direction: rtl;
        }
        @media (max-width: 640px) {
          .ad-modal {
            width: 100vw; max-width: 100vw;
            max-height: 92dvh; border-radius: 22px 22px 0 0; padding: 18px;
          }
        }
        .ad-modal * { box-sizing: border-box; }

        /* Modal sticky header */
        .ad-modal-header {
          position: sticky; top: 0; z-index: 5;
          background: rgba(255,255,255,0.97); backdrop-filter: blur(16px);
          display: flex; align-items: center; justify-content: space-between; gap: 12px;
          margin: calc(clamp(20px,5vw,36px) * -1);
          margin-bottom: 20px;
          padding: 16px clamp(20px,5vw,36px);
          border-bottom: 1px solid rgba(140,106,93,0.08);
        }
        @media (max-width: 640px) {
          .ad-modal-header { margin: -18px -18px 18px; padding: 14px 18px; }
        }

        .ad-modal-title {
          font-family: 'Amiri', serif; font-size: 1.15rem; font-weight: 700; color: #2d1a0e;
          display: flex; align-items: center; gap: 8px;
        }

        .ad-modal-close {
          width: 36px; height: 36px; border-radius: 10px;
          border: 1px solid rgba(140,106,93,0.14);
          background: rgba(255,247,242,0.9);
          color: #8C6A5D; cursor: pointer; font-size: 1.1rem;
          display: flex; align-items: center; justify-content: center;
          transition: all 0.18s ease; flex-shrink: 0;
        }
        .ad-modal-close:hover { background: rgba(140,106,93,0.08); }

        /* Form grid */
        .ad-form-grid { display: grid; grid-template-columns: repeat(2,1fr); gap: 14px; }
        @media (max-width: 640px) { .ad-form-grid { grid-template-columns: 1fr; } }
        .ad-col-2 { grid-column: 1 / -1; }
        @media (max-width: 640px) { .ad-col-2 { grid-column: auto; } }

        .ad-field { display: flex; flex-direction: column; gap: 5px; }
        .ad-label { font-size: 9px; font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase;  color: #D9B8AE; }

        .ad-input, .ad-select, .ad-textarea {
          width: 100%; padding: 12px 14px; border-radius: 13px;
          border: 1.5px solid rgba(140,106,93,0.12);
          background: rgba(255,247,242,0.6);
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.88rem; color: #2d1a0e;
          outline: none; direction: rtl; -webkit-appearance: none;
          transition: all 0.2s ease;
        }
        .ad-input:focus, .ad-select:focus, .ad-textarea:focus {
          border-color: rgba(140,106,93,0.45); background: white;
          box-shadow: 0 0 0 3px rgba(140,106,93,0.07);
        }
        .ad-input::placeholder, .ad-textarea::placeholder { color:  color: #D9B8AE; }
        .ad-textarea { resize: vertical; min-height: 90px; }

        .ad-checkbox-row { display: flex; gap: 10px; flex-wrap: wrap; }
        @media (max-width: 480px) { .ad-checkbox-row { display: grid; grid-template-columns: 1fr 1fr; } }

        .ad-checkbox-label {
          display: flex; align-items: center; gap: 8px;
          padding: 11px 14px; border-radius: 13px;
          border: 1.5px solid rgba(140,106,93,0.12);
          background: rgba(255,247,242,0.6); cursor: pointer;
          font-size: 0.85rem; font-weight: 600; color: #8C6A5D;
          transition: all 0.18s ease;
        }
        .ad-checkbox-label:hover {  background: rgba(140,106,93,0.06); border-color: rgba(140,106,93,0.22); }
        .ad-checkbox-label input {accent-color: #8C6A5D; width: 16px; height: 16px; }

        .ad-hint { font-size: 0.7rem; color: #D9B8AE; margin-top: 3px; padding-right: 4px; }

        /* Sticky form actions */
        .ad-form-actions {
          display: flex; gap: 10px; margin-top: 6px;
          position: sticky; bottom: 0;
          background: rgba(255,255,255,0.97); backdrop-filter: blur(16px);
          margin-left: calc(clamp(20px,5vw,36px) * -1);
          margin-right: calc(clamp(20px,5vw,36px) * -1);
          margin-bottom: calc(clamp(20px,5vw,36px) * -1);
          padding: 14px clamp(20px,5vw,36px) max(env(safe-area-inset-bottom),14px);
          border-top: 1px solid rgba(140,106,93,0.08);
        }
        @media (max-width: 640px) {
          .ad-form-actions { margin-left: -18px; margin-right: -18px; margin-bottom: -18px; padding: 12px 18px max(env(safe-area-inset-bottom),12px); }
        }

        .ad-btn-primary {
          flex: 1; display: flex; align-items: center; justify-content: center; gap: 7px;
          padding: 13px; border-radius: 13px;
          background: linear-gradient(135deg, #8C6A5D, #D9B8AE);
          color: white; border: none;
          font-family: 'Noto Naskh Arabic', serif; font-size: 0.88rem; font-weight: 700;
          cursor: pointer; box-shadow: 0 3px 12px rgba(74,44,26,0.2);
          transition: all 0.2s ease;
        }
        .ad-btn-primary:hover:not(:disabled) { box-shadow: 0 5px 18px rgba(140,106,93,0.3); transform: translateY(-1px); }
        .ad-btn-primary:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }

        .ad-btn-outline {
          flex: 1; display: flex; align-items: center; justify-content: center; gap: 7px;
          padding: 13px; border-radius: 13px;
          background: rgba(255,247,242,0.8); color: #8C6A5D;
          border: 1.5px solid rgba(140,106,93,0.15);
          font-family: 'Noto Naskh Arabic', serif; font-size: 0.88rem; font-weight: 700;
          cursor: pointer; transition: all 0.2s ease;
        }
        .ad-btn-outline:hover { background: rgba(140,106,93,0.07); border-color: rgba(140,106,93,0.28); }

        /* Spinner */
        .ad-spinner {
          width: 16px; height: 16px;
          border: 2px solid rgba(255,255,255,0.3); border-top-color: white;
          border-radius: 50%; animation: ad-spin 0.7s linear infinite; flex-shrink: 0;
        }
        @keyframes ad-spin { to { transform: rotate(360deg); } }

        /* ═══════ CONTENT TABLE CARD ═══════ */
        .ad-table-card {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(140,106,93,0.09);
          border-radius: 22px; overflow: hidden;
          box-shadow: 0 2px 14px rgba(140,106,93,0.06);
        }

        .ad-table-head {
          padding: 15px 20px;
          border-bottom: 1px solid rgba(140,106,93,0.07);
          display: flex; align-items: center; justify-content: space-between;
        }

        .ad-table-title {
          font-family: 'Amiri', serif; font-size: 1rem; font-weight: 700; color: #2d1a0e;
        }

        .ad-table-count {
          font-size: 0.72rem; font-weight: 700;
          padding: 3px 10px; border-radius: 100px;
          // background: rgba(74,44,26,0.08);
           
          color: #8C6A5D;
          border: 1px solid rgba(140,106,93,0.12);
        }

        /* Desktop table */
        .ad-table { width: 100%; border-collapse: collapse; text-align: right; direction: rtl; display: none; }
        @media (min-width: 768px) { .ad-table { display: table; } }

        .ad-table thead tr { background: rgba(255,247,242,0.6); }
        .ad-table th { padding: 13px 18px; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase;  color: #D9B8AE; white-space: nowrap; }
        .ad-table tbody tr { border-top: 1px solid rgba(140,106,93,0.05); transition: background 0.18s ease; }
        .ad-table tbody tr:hover { background: rgba(255,247,242,0.6); }
        .ad-table td { padding: 14px 18px; vertical-align: middle; }

        .ad-thumb { width: 54px; height: 40px; border-radius: 10px; object-fit: cover;  border: 1px solid rgba(140,106,93,0.1); flex-shrink: 0; }

        .ad-item-title { font-weight: 700; color: #2d1a0e; font-size: 0.88rem; max-width: 200px; display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }

        .ad-type-badge { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 100px; font-size: 0.68rem; font-weight: 700; white-space: nowrap; }

        .ad-pub-badge { display: inline-block; padding: 3px 10px; border-radius: 100px; font-size: 0.68rem; font-weight: 700; }
        .ad-pub-badge.pub   { background: rgba(5,150,105,0.08);  color: #059669; border: 1px solid rgba(5,150,105,0.18); }
        .ad-pub-badge.draft { background: rgba(217,184,174,0.08); color: #D9B8AE;  border: 1px solid rgba(217,184,174,0.15); }

        .ad-price { font-weight: 700; color: #2d1a0e; font-size: 0.88rem; font-family: 'Amiri', serif; }
        .ad-price-free { color: #059669; }

        .ad-action-edit {
          background: rgba(255,255,255,0.92); 
          border: 1px solid rgba(140,106,93,0.14);
          color: #8C6A5D; padding: 6px 12px; border-radius: 9px;
          font-family: 'Noto Naskh Arabic', serif; font-size: 0.75rem; font-weight: 700;
          cursor: pointer; transition: all 0.18s ease;
        }
        .ad-action-edit:hover { background: rgba(140,106,93,0.12); }

        .ad-action-del {
          background: rgba(239,68,68,0.06); border: 1px solid rgba(239,68,68,0.15);
          color: #ef4444; padding: 6px 12px; border-radius: 9px;
          font-family: 'Noto Naskh Arabic', serif; font-size: 0.75rem; font-weight: 700;
          cursor: pointer; transition: all 0.18s ease;
        }
        .ad-action-del:hover { background: rgba(239,68,68,0.1); }

        /* Mobile cards */
        .ad-mobile-list { display: flex; flex-direction: column; }
        @media (min-width: 768px) { .ad-mobile-list { display: none; } }

        .ad-mobile-row { padding: 14px 16px; border-top: 1px solid rgba(140,106,93,0.06); display: flex; gap: 12px; align-items: flex-start; }
        .ad-mobile-row:first-child { border-top: none; }

        .ad-mobile-thumb { width: 60px; height: 46px; border-radius: 11px; object-fit: cover; flex-shrink: 0; border: 1px solid rgba(140,106,93,0.1); }
        .ad-mobile-info  { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
        .ad-mobile-title { font-weight: 700; color: #2d1a0e; font-size: 0.88rem; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.3; }
        .ad-mobile-meta  { display: flex; gap: 5px; flex-wrap: wrap; align-items: center; }
        .ad-mobile-acts  { display: flex; gap: 6px; }

        /* Skeleton */
        .ad-skel { border-radius: 10px; background: linear-gradient(90deg,rgba(140,106,93,0.05) 25%,rgba(140,106,93,0.09) 50%,rgba(140,106,93,0.05) 75%); background-size: 200% 100%; animation: ad-shim 1.4s infinite; }
        @keyframes ad-shim { to { background-position: -200% 0; } }
      `}</style>

      <div className="ad-root">

        {/* ── Header card ── */}
        <div className="ad-header-card">
          <div className="ad-header-cover" />
          <div className="ad-header-body">
            <div className="ad-header-text">
              <div className="ad-eyebrow">لوحة الإدارة</div>
              <h1 className="ad-title">لوحة التحكم</h1>
              <p className="ad-subtitle">تحليلات وإدارة منصة ذاتي</p>
            </div>
            <button className="ad-btn-add"
              onClick={() => { setEditingId(null); setNewItem(defaultNewItem); setShowAddForm(true); }}>
              <span>+</span> إضافة محتوى
            </button>
          </div>
        </div>

        {/* ── Error ── */}
        <AnimatePresence>
          {err && (
            <motion.div className="ad-error"
              initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <span>⚠️</span> {err}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Stats ── */}
        <div className="ad-stats">
          {stats.map((s, i) => (
            <motion.div key={i} className="ad-stat-card"
              style={{ background: s.bg, color: s.color }}
              initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07, duration: 0.45, ease: [0.22,1,0.36,1] }}>
              <span className="ad-stat-icon">{s.icon}</span>
              <span className="ad-stat-label">{s.label}</span>
              <span className="ad-stat-value">{s.value}</span>
            </motion.div>
          ))}
        </div>

        {/* ══ Modal form ══ */}
        <AnimatePresence>
          {showAddForm && (
            <motion.div className="ad-modal-backdrop"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={resetForm}>
              <motion.div className="ad-modal"
                initial={{ opacity: 0, y: 28, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.96 }}
                transition={{ duration: 0.28, ease: [0.22,1,0.36,1] }}
                onClick={e => e.stopPropagation()}>

                {/* Sticky header */}
                <div className="ad-modal-header">
                  <div className="ad-modal-title">
                    <span>{isEditing ? "✏️" : "✦"}</span>
                    {isEditing ? "تعديل المحتوى" : "إضافة مادة تعليمية جديدة"}
                  </div>
                  <button type="button" className="ad-modal-close" onClick={resetForm}>×</button>
                </div>

                <form onSubmit={handleSubmit} className="ad-form-grid">

                  <div className="ad-field">
                    <label className="ad-label">العنوان *</label>
                    <input required className="ad-input" value={newItem.title ?? ''} onChange={e => setNewItem({ ...newItem, title: e.target.value })} placeholder="عنوان المحتوى" />
                  </div>

                  <div className="ad-field">
                    <label className="ad-label">النوع</label>
                    <select className="ad-select" value={newItem.type}
                      onChange={e => {
                        const type = e.target.value as ContentType;
                        setNewItem(prev => ({
                          type, title: prev.title, description: prev.description, image_url: prev.image_url,
                          is_free: prev.is_free ?? false, is_published: prev.is_published ?? true,
                          price: prev.price, currency: prev.currency,
                          video_url: type === 'video' ? prev.video_url : undefined,
                          video_seconds: type === 'video' ? prev.video_seconds : undefined,
                          provider: type === 'video' ? prev.provider : undefined,
                          source_url: type === 'article' ? prev.source_url : undefined,
                          reading_minutes: type === 'article' ? prev.reading_minutes : undefined,
                          author: type === 'article' ? prev.author : undefined,
                          therapist_id: type === 'session' ? prev.therapist_id : undefined,
                          session_minutes: type === 'session' ? (prev.session_minutes ?? 60) : undefined,
                          meeting_type: type === 'session' ? (prev.meeting_type ?? 'zoom') : undefined,
                        }));
                      }}>
                      <option value="video">🎬 فيديو</option>
                      <option value="book">📖 كتاب</option>
                      <option value="article">📝 مقال</option>
                      <option value="session">🧘‍♀️ جلسة خاصة</option>
                    </select>
                  </div>

                  <div className="ad-field ad-col-2">
                    <label className="ad-label">الوصف *</label>
                    <textarea required className="ad-textarea" value={newItem.description ?? ''} onChange={e => setNewItem({ ...newItem, description: e.target.value })} placeholder="وصف مختصر للمحتوى..." />
                  </div>

                  <div className="ad-field ad-col-2">
                    <label className="ad-label">رابط الصورة</label>
                    <input className="ad-input" value={newItem.image_url ?? ''} onChange={e => setNewItem({ ...newItem, image_url: e.target.value })} placeholder="https://..." />
                  </div>

                  <div className="ad-field">
                    <label className="ad-label">السعر</label>
                    <input type="number" min={0} step="0.01" className="ad-input" value={newItem.price ?? 0} onChange={e => setNewItem({ ...newItem, price: Number(e.target.value) })} disabled={!!newItem.is_free} />
                    {!!newItem.is_free && <p className="ad-hint">السعر يصبح 0 تلقائياً للمحتوى المجاني</p>}
                  </div>

                  <div className="ad-field">
                    <label className="ad-label">العملة</label>
                    <select className="ad-select" value={newItem.currency ?? 'dollar'} onChange={e => setNewItem({ ...newItem, currency: e.target.value })}>
                      <option value="dollar">dollar — ريال</option>
                      <option value="ILS">ILS — شيكل</option>
                      <option value="JD">JD — دينار</option>
                      <option value="USD">USD — دولار</option>
                      <option value="EUR">EUR — يورو</option>
                    </select>
                  </div>

                  <div className="ad-field ad-col-2">
                    <div className="ad-checkbox-row">
                      <label className="ad-checkbox-label">
                        <input type="checkbox" checked={!!newItem.is_published} onChange={e => setNewItem({ ...newItem, is_published: e.target.checked })} />
                        منشور
                      </label>
                      <label className="ad-checkbox-label">
                        <input type="checkbox" checked={!!newItem.is_free} onChange={e => setNewItem({ ...newItem, is_free: e.target.checked, price: e.target.checked ? 0 : (newItem.price ?? 0) })} />
                        مجاني
                      </label>
                    </div>
                  </div>

                  {/* VIDEO */}
                  {newItem.type === 'video' && <>
                    <div className="ad-field ad-col-2">
                      <label className="ad-label">رابط الفيديو *</label>
                      <input required className="ad-input" value={newItem.video_url ?? ''} onChange={e => setNewItem({ ...newItem, video_url: e.target.value })} placeholder="https://..." />
                    </div>
                    <div className="ad-field">
                      <label className="ad-label">المدة (ثانية)</label>
                      <input type="number" min={0} className="ad-input" value={newItem.video_seconds ?? ''} onChange={e => setNewItem({ ...newItem, video_seconds: e.target.value ? Number(e.target.value) : undefined })} placeholder="1200" />
                    </div>
                    <div className="ad-field">
                      <label className="ad-label">المزوّد</label>
                      <select className="ad-select" value={newItem.provider ?? ''} onChange={e => setNewItem({ ...newItem, provider: e.target.value || undefined })}>
                        <option value="">بدون</option>
                        <option value="vimeo">Vimeo</option>
                        <option value="youtube">YouTube</option>
                        <option value="file">Direct file</option>
                      </select>
                    </div>
                  </>}

                  {/* ARTICLE */}
                  {newItem.type === 'article' && <>
                    <div className="ad-field">
                      <label className="ad-label">مدة القراءة (دقائق) *</label>
                      <input required type="number" min={1} className="ad-input" value={newItem.reading_minutes ?? ''} onChange={e => setNewItem({ ...newItem, reading_minutes: e.target.value ? Number(e.target.value) : undefined })} placeholder="6" />
                    </div>
                    <div className="ad-field">
                      <label className="ad-label">الكاتب</label>
                      <input className="ad-input" value={newItem.author ?? ''} onChange={e => setNewItem({ ...newItem, author: e.target.value || undefined })} placeholder="اسم الكاتب" />
                    </div>
                    <div className="ad-field ad-col-2">
                      <label className="ad-label">رابط المصدر</label>
                      <input className="ad-input" value={newItem.source_url ?? ''} onChange={e => setNewItem({ ...newItem, source_url: e.target.value || undefined })} placeholder="https://..." />
                    </div>
                  </>}

                  {/* SESSION */}
                  {newItem.type === 'session' && <>
                    <div className="ad-field">
                      <label className="ad-label">مدة الجلسة (دقيقة) *</label>
                      <input required type="number" min={15} className="ad-input" value={newItem.session_minutes ?? 60} onChange={e => setNewItem({ ...newItem, session_minutes: Number(e.target.value) })} />
                    </div>
                    <div className="ad-field">
                      <label className="ad-label">نوع اللقاء *</label>
                      <select className="ad-select" value={newItem.meeting_type ?? 'zoom'} onChange={e => setNewItem({ ...newItem, meeting_type: e.target.value as "zoom" | "in_person" | null })}>
                        <option value="zoom">Zoom</option>
                        <option value="in_person">حضوري</option>
                      </select>
                    </div>
                    <div className="ad-field ad-col-2">
                      <label className="ad-label">Therapist ID</label>
                      <input className="ad-input" value={newItem.therapist_id ?? ''} onChange={e => setNewItem({ ...newItem, therapist_id: e.target.value || undefined })} placeholder="uuid (اختياري)" />
                      <p className="ad-hint">اتركيه فارغاً إذا لم تُعيّني مختصة بعد.</p>
                    </div>
                  </>}

                  {/* BOOK */}
                  {newItem.type === 'book' && <>
                    <div className="ad-field">
                      <label className="ad-label">عدد الصفحات</label>
                      <input type="number" min={1} className="ad-input" value={newItem.pages ?? ''} onChange={e => setNewItem({ ...newItem, pages: e.target.value ? Number(e.target.value) : null })} />
                    </div>
                    <div className="ad-field">
                      <label className="ad-label">ISBN</label>
                      <input className="ad-input" value={newItem.isbn ?? ''} onChange={e => setNewItem({ ...newItem, isbn: e.target.value || null })} />
                    </div>
                  </>}

                  {(newItem.type === 'book' || newItem.type === 'article') && (
                    <div className="ad-field ad-col-2">
                      <label className="ad-label">ملف PDF</label>
                      <input className="ad-input" type="file" accept="application/pdf" onChange={e => setPdfFile(e.target.files?.[0] ?? null)} />
                    </div>
                  )}

                  {(newItem.type === 'article' || newItem.type === 'book') && <>
                    <div className="ad-field ad-col-2">
                      <label className="ad-label">نص المعاينة</label>
                      <textarea className="ad-textarea" style={{ minHeight: 80 }} value={newItem.preview_body ?? ''} onChange={e => setNewItem({ ...newItem, preview_body: e.target.value })} placeholder="جزء يُعرض قبل الاشتراك..." />
                    </div>
                    <div className="ad-field ad-col-2">
                      <label className="ad-label">{newItem.type === 'article' ? 'نص المقال الكامل' : 'محتوى الكتاب'}</label>
                      <textarea className="ad-textarea" style={{ minHeight: 120 }} value={newItem.content_body ?? ''} onChange={e => setNewItem({ ...newItem, content_body: e.target.value })} placeholder="المحتوى الكامل..." />
                    </div>
                  </>}

                  {/* Actions */}
                  <div className="ad-form-actions ad-col-2">
                    <button type="submit" className="ad-btn-primary" disabled={formLoading}>
                      {formLoading ? <><span className="ad-spinner" /><span>جاري الحفظ...</span></> : <><span>💾</span><span>حفظ البيانات</span></>}
                    </button>
                    <button type="button" className="ad-btn-outline" onClick={resetForm}>تجاهل</button>
                  </div>

                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ══ Content table ══ */}
        <div className="ad-table-card">
          <div className="ad-table-head">
            <span className="ad-table-title">المحتوى المنشور</span>
            <span className="ad-table-count">{library.length} عنصر</span>
          </div>

          {/* Desktop */}
          <table className="ad-table">
            <thead>
              <tr>
                <th>المحتوى</th>
                <th>النوع</th>
                <th>السعر</th>
                <th>الحالة</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 4 }).map((_, i) => (
                <tr key={i}>
                  <td colSpan={5} style={{ padding: '14px 18px' }}>
                    <div className="ad-skel" style={{ width: `${55 + i * 10}%`, height: 18 }} />
                  </td>
                </tr>
              )) : library.map(item => {
                const meta = TYPE_META[item.type] ?? TYPE_META.video;
                return (
                  <tr key={item.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <img src={item.image_url ?? `https://picsum.photos/seed/${item.id}/800/450`} className="ad-thumb" alt="" />
                        <span className="ad-item-title">{item.title}</span>
                      </div>
                    </td>
                    <td>
                      <span className="ad-type-badge" style={{ color: meta.color, background: `${meta.color}18`, border: `1px solid ${meta.color}30` }}>
                        {meta.icon} {meta.label}
                      </span>
                    </td>
                    <td>
                      <span className={`ad-price${item.is_free ? ' ad-price-free' : ''}`}>
                        {item.is_free ? '✓ مجاني' : `${Number(item.price ?? 0).toFixed(2)} ${item.currency ?? 'JD'}`}
                      </span>
                    </td>
                    <td>
                      <span className={`ad-pub-badge ${item.is_published ? 'pub' : 'draft'}`}>
                        {item.is_published ? '● منشور' : '○ مسودة'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="ad-action-edit" onClick={() => openEdit(item.id)}>تعديل</button>
                        <button className="ad-action-del"  onClick={() => handleDelete(item.id)}>حذف</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Mobile */}
          <div className="ad-mobile-list">
            {loading ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="ad-mobile-row">
                <div className="ad-skel" style={{ width: 60, height: 46, borderRadius: 11, flexShrink: 0 }} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="ad-skel" style={{ width: '68%', height: 16, animationDelay: `${i*0.08}s` }} />
                  <div className="ad-skel" style={{ width: '42%', height: 13, animationDelay: `${i*0.1}s`  }} />
                </div>
              </div>
            )) : library.map(item => {
              const meta = TYPE_META[item.type] ?? TYPE_META.video;
              return (
                <div key={item.id} className="ad-mobile-row">
                  <img src={item.image_url ?? `https://picsum.photos/seed/${item.id}/800/450`} className="ad-mobile-thumb" alt="" />
                  <div className="ad-mobile-info">
                    <div className="ad-mobile-title">{item.title}</div>
                    <div className="ad-mobile-meta">
                      <span className="ad-type-badge" style={{ color: meta.color, background: `${meta.color}18`, border: `1px solid ${meta.color}30`, fontSize: '0.65rem', padding: '2px 8px' }}>
                        {meta.icon} {meta.label}
                      </span>
                      <span className={`ad-pub-badge ${item.is_published ? 'pub' : 'draft'}`} style={{ fontSize: '0.65rem' }}>
                        {item.is_published ? '● منشور' : '○ مسودة'}
                      </span>
                      <span className={`ad-price${item.is_free ? ' ad-price-free' : ''}`} style={{ fontSize: '0.8rem' }}>
                        {item.is_free ? '✓ مجاني' : `${Number(item.price ?? 0).toFixed(2)} ${item.currency ?? 'JD'}`}
                      </span>
                    </div>
                    <div className="ad-mobile-acts">
                      <button className="ad-action-edit" style={{ fontSize: '0.72rem', padding: '5px 10px' }} onClick={() => openEdit(item.id)}>تعديل</button>
                      <button className="ad-action-del"  style={{ fontSize: '0.72rem', padding: '5px 10px' }} onClick={() => handleDelete(item.id)}>حذف</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </>
  );
};

export default AdminDashboard;