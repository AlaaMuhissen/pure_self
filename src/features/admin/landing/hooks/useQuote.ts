/**
 * useQuote.ts — features/landing/hooks
 *
 * Manages the hero quote state: loading, editing, and saving.
 *
 * "Dirty" state tracks whether the user has unstyled changes
 * that haven't been saved yet — used to show the warning bar
 * and enable/disable the save button.
 *
 * Returns:
 *   quote, quoteText, quoteAuthor  — current values
 *   loading                        — true while fetching
 *   saving                         — true while PATCH is in flight
 *   isDirty                        — true if there are unsaved edits
 *   setQuoteText, setQuoteAuthor   — update fields (also marks dirty)
 *   save                           — sends PATCH, clears dirty on success
 */

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import type { Quote } from '../../../../types';
import { fetchQuote, updateQuote } from '../api';
import { useToast } from '../../dashboard/hooks/useToast';

export function useQuote() {
  const { getToken } = useAuth();
  const { showToast } = useToast();

  const [quote,       setQuote]       = useState<Quote | null>(null);
  const [quoteText,   setQuoteTextRaw]  = useState('');
  const [quoteAuthor, setQuoteAuthorRaw] = useState('');
  const [loading,     setLoading]     = useState(true);
  const [saving,      setSaving]      = useState(false);
  const [isDirty,     setIsDirty]     = useState(false);

  // Wrap setters so they also mark the form dirty
  const setQuoteText   = (v: string) => { setQuoteTextRaw(v);   setIsDirty(true); };
  const setQuoteAuthor = (v: string) => { setQuoteAuthorRaw(v); setIsDirty(true); };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = await fetchQuote();
      setQuote(q);
      setQuoteTextRaw(q.quote_text);
      setQuoteAuthorRaw(q.author);
    } catch {
      showToast('فشل تحميل الاقتباس', false);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!quoteText.trim()) {
      showToast('الاقتباس لا يمكن أن يكون فارغاً', false);
      return;
    }
    setSaving(true);
    try {
      const token = await getToken().catch(() => null);
      if (!token) throw new Error('Missing token');
      const updated = await updateQuote(token, quoteText, quoteAuthor);
      setQuote(updated);
      setIsDirty(false);
      showToast('تم حفظ الاقتباس ✓', true);
    } catch {
      showToast('فشل الحفظ', false);
    } finally {
      setSaving(false);
    }
  };

  return {
    quote, quoteText, quoteAuthor, loading, saving, isDirty,
    setQuoteText, setQuoteAuthor, save,
  };
}