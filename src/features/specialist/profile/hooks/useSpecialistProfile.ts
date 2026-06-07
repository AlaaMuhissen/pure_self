/**
 * useSpecialistProfile.ts — features/specialist/profile/hooks
 *
 * All logic for SpecialistProfilePage:
 *  - Load + save specialist profile (bio, tags, price, availability)
 *  - Why-choose-us card CRUD (load, add, edit, delete with confirm)
 *  - Toast notification helper
 *  - Dirty tracking for unsaved changes
 */

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { apiFetch } from '../../../../lib/api';
import type { SavePayload, SpecialistProfile, WhyCard } from '../../../../types';

function useToast() {
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const show = (msg: string, ok: boolean) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3200);
  };
  return { toast, show };
}

export function useSpecialistProfile() {
  const { getToken } = useAuth();
  const { toast, show: showToast } = useToast();

  // ── Profile fields ──
  const [loading,     setLoading]     = useState(true);
  const [saving,      setSaving]      = useState(false);
  const [dirty,       setDirty]       = useState(false);
  const [available,   setAvailable]   = useState(true);
  const [bio,         setBio]         = useState('');
  const [tags,        setTags]        = useState<string[]>([]);
  const [tagInput,    setTagInput]    = useState('');
  const [hourlyPrice, setHourlyPrice] = useState('');

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const token   = await getToken().catch(() => null);
      const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
      const res     = await apiFetch<{ specialist: SpecialistProfile }>('/me/specialist-profile', { headers });
      const s       = res.specialist;
      setAvailable(s.available);
      setBio(s.bio ?? '');
      setTags(s.tags ?? []);
      setHourlyPrice(s.hourly_price != null ? String(s.hourly_price) : '');
    } catch {
      showToast('فشل تحميل الملف الشخصي', false);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  // ── Tag helpers ──
  const addTag = () => {
    const t = tagInput.trim();
    if (!t || tags.includes(t)) return;
    setTags(prev => [...prev, t]);
    setTagInput('');
    setDirty(true);
  };
  const removeTag = (t: string) => { setTags(prev => prev.filter(x => x !== t)); setDirty(true); };

  // ── Save profile ──
  const handleSave = async () => {
    setSaving(true);
    try {
      const token = await getToken().catch(() => null);
      const payload: SavePayload = {
        available,
        bio: bio.trim() || null,
        tags,
        hourly_price: hourlyPrice !== '' ? Number(hourlyPrice) : null,
      };
      await apiFetch('/me/specialist-profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(payload),
      });
      setDirty(false);
      showToast('تم الحفظ بنجاح ✓', true);
    } catch {
      showToast('فشل الحفظ، حاولي مجدداً', false);
    } finally {
      setSaving(false);
    }
  };

  // ── Why-cards ──
  const [cards,        setCards]        = useState<WhyCard[]>([]);
  const [cardsLoading, setCardsLoading] = useState(true);
  const [deletingId,   setDeletingId]   = useState<string | null>(null);
  const [confirmId,    setConfirmId]    = useState<string | null>(null);
  // Card form
  const [showForm,   setShowForm]   = useState(false);
  const [editCard,   setEditCard]   = useState<WhyCard | null>(null);
  const [formIcon,   setFormIcon]   = useState('');
  const [formTitle,  setFormTitle]  = useState('');
  const [formDesc,   setFormDesc]   = useState('');
  const [formOrder,  setFormOrder]  = useState('0');
  const [formSaving, setFormSaving] = useState(false);

  const loadCards = useCallback(async () => {
    setCardsLoading(true);
    try {
      const res = await apiFetch<{ items: WhyCard[] }>('/why-choose-us');
      setCards(res.items ?? []);
    } catch {
      showToast('فشل تحميل البطاقات', false);
    } finally {
      setCardsLoading(false);
    }
  }, []);

  useEffect(() => { loadProfile(); loadCards(); }, [loadProfile, loadCards]);

  const deleteCard = async (id: string) => {
    setDeletingId(id);
    try {
      const token = await getToken().catch(() => null);
      await apiFetch(`/why-choose-us/${id}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      setCards(prev => prev.filter(c => c.id !== id));
      showToast('تم الحذف بنجاح ✓', true);
    } catch {
      showToast('فشل الحذف', false);
    } finally {
      setDeletingId(null); setConfirmId(null);
    }
  };

  const openAdd  = () => { setEditCard(null); setFormIcon(''); setFormTitle(''); setFormDesc(''); setFormOrder('0'); setShowForm(true); };
  const openEdit = (card: WhyCard) => { setEditCard(card); setFormIcon(card.icon); setFormTitle(card.title); setFormDesc(card.description); setFormOrder(String(card.sort_order)); setShowForm(true); };
  const closeForm = () => { setShowForm(false); setEditCard(null); };

  const saveCard = async () => {
    if (!formTitle.trim() || !formIcon.trim() || !formDesc.trim()) {
      showToast('يرجى ملء جميع الحقول', false); return;
    }
    setFormSaving(true);
    try {
      const token   = await getToken().catch(() => null);
      const headers = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
      const body    = JSON.stringify({ icon: formIcon.trim(), title: formTitle.trim(), description: formDesc.trim(), sort_order: Number(formOrder) || 0 });
      if (editCard) {
        const res = await apiFetch<{ item: WhyCard }>(`/why-choose-us/${editCard.id}`, { method: 'PATCH', headers, body });
        setCards(prev => prev.map(c => c.id === editCard.id ? res.item : c));
        showToast('تم التعديل بنجاح ✓', true);
      } else {
        const res = await apiFetch<{ item: WhyCard }>('/why-choose-us', { method: 'POST', headers, body });
        setCards(prev => [...prev, res.item].sort((a, b) => a.sort_order - b.sort_order));
        showToast('تمت الإضافة بنجاح ✓', true);
      }
      closeForm();
    } catch {
      showToast('فشل الحفظ، حاولي مجدداً', false);
    } finally {
      setFormSaving(false);
    }
  };

  return {
    // Profile
    loading, saving, dirty,
    available, setAvailable: (v: boolean) => { setAvailable(v); setDirty(true); },
    bio, setBio: (v: string) => { setBio(v); setDirty(true); },
    tags, tagInput, setTagInput, addTag, removeTag,
    hourlyPrice, setHourlyPrice: (v: string) => { setHourlyPrice(v); setDirty(true); },
    handleSave,
    // Why-cards
    cards, cardsLoading, deletingId, confirmId, setConfirmId,
    showForm, editCard, formIcon, setFormIcon, formTitle, setFormTitle,
    formDesc, setFormDesc, formOrder, setFormOrder, formSaving,
    openAdd, openEdit, closeForm, saveCard, deleteCard,
    // Toast
    toast,
  };
}