/**
 * useWhyCards.ts — features/landing/hooks
 *
 * Manages the list of "Why Ana?" cards:
 * loading, add, edit, delete, and the add/edit form state.
 *
 * The form state lives here (not in the component) so the
 * modal can be opened from multiple places without prop-drilling.
 *
 * Returns:
 *   cards, loading           — current list and load state
 *   deletingId               — id currently being deleted (for spinner)
 *   confirmId, setConfirmId  — id waiting for delete confirmation
 *   form state + actions     — showForm, editCard, fields, open/close/save
 */

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import type { WhyCard } from '../../../../types';
import { fetchWhyCards, createWhyCard, updateWhyCard, deleteWhyCard } from '../api';
import { useToast } from '../../dashboard/hooks/useToast';

export function useWhyCards() {
  const { getToken } = useAuth();
  const { showToast } = useToast();

  // ── List state ──
  const [cards,      setCards]      = useState<WhyCard[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmId,  setConfirmId]  = useState<string | null>(null);

  // ── Form state ──
  const [showForm,   setShowForm]   = useState(false);
  const [editCard,   setEditCard]   = useState<WhyCard | null>(null);
  const [formIcon,   setFormIcon]   = useState('');
  const [formTitle,  setFormTitle]  = useState('');
  const [formDesc,   setFormDesc]   = useState('');
  const [formOrder,  setFormOrder]  = useState('0');
  const [formSaving, setFormSaving] = useState(false);

  // Load all cards on mount
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const items = await fetchWhyCards();
      setCards(items);
    } catch {
      showToast('فشل تحميل البطاقات', false);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  // ── Form helpers ──

  /** Opens the form pre-filled with an existing card for editing. */
  const openEdit = (card: WhyCard) => {
    setEditCard(card);
    setFormIcon(card.icon);
    setFormTitle(card.title);
    setFormDesc(card.description);
    setFormOrder(String(card.sort_order));
    setShowForm(true);
  };

  /** Opens the form blank for adding a new card. */
  const openAdd = () => {
    setEditCard(null);
    setFormIcon('');
    setFormTitle('');
    setFormDesc('');
    // Default sort order to end of list
    setFormOrder(String(cards.length + 1));
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditCard(null);
  };

  /** Validates, then creates or updates depending on editCard. */
  const saveCard = async () => {
    if (!formIcon.trim() || !formTitle.trim() || !formDesc.trim()) {
      showToast('يرجى ملء جميع الحقول', false);
      return;
    }
    setFormSaving(true);
    try {
      const token = await getToken().catch(() => null);
      if (!token) throw new Error('Missing token');

      const data = {
        icon:        formIcon.trim(),
        title:       formTitle.trim(),
        description: formDesc.trim(),
        sort_order:  Number(formOrder) || 0,
      };

      if (editCard) {
        // Edit — update in place, then re-sort
        const updated = await updateWhyCard(token, editCard.id, data);
        setCards(prev =>
          prev.map(c => c.id === editCard.id ? updated : c)
              .sort((a, b) => a.sort_order - b.sort_order),
        );
        showToast('تم التعديل بنجاح ✓', true);
      } else {
        // Add — append, then re-sort
        const created = await createWhyCard(token, data);
        setCards(prev => [...prev, created].sort((a, b) => a.sort_order - b.sort_order));
        showToast('تمت الإضافة بنجاح ✓', true);
      }
      closeForm();
    } catch {
      showToast('فشل الحفظ، حاولي مجدداً', false);
    } finally {
      setFormSaving(false);
    }
  };

  /** Deletes a card after confirmation. Optimistically removes from list. */
  const deleteCard = async (id: string) => {
    setDeletingId(id);
    try {
      const token = await getToken().catch(() => null);
      if (!token) throw new Error('Missing token');
      await deleteWhyCard(token, id);
      setCards(prev => prev.filter(c => c.id !== id));
      showToast('تم الحذف ✓', true);
    } catch {
      showToast('فشل الحذف', false);
    } finally {
      setDeletingId(null);
      setConfirmId(null);
    }
  };

  return {
    // List
    cards, loading, deletingId, confirmId, setConfirmId,
    // Form state
    showForm, editCard, formIcon, formTitle, formDesc, formOrder, formSaving,
    setFormIcon, setFormTitle, setFormDesc, setFormOrder,
    // Actions
    openAdd, openEdit, closeForm, saveCard, deleteCard,
  };
}