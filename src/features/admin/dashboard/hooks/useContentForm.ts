/**
 * useContentForm.ts — features/admin/hooks
 *
 * Controls the add/edit modal form:
 *   - open / close / reset state
 *   - form field values
 *   - image file selection + instant local preview (blob URL)
 *   - PDF file selection
 *   - pre-filling all fields when opening in edit mode
 *   - building and submitting the correct API call
 *
 * Submit decision tree:
 *   CREATE → always FormData (image + pdf may be attached)
 *   EDIT + new image or new pdf → FormData via patchContentItemWithFiles
 *   EDIT + no new files         → plain JSON via patchContentItem
 */

import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import type { AdminContentFull, AdminPayload, ContentType } from '../../../../types';
import {
  fetchContentItem,
  patchContentItem,
  patchContentItemWithFiles,
  createContentItem,
} from '../api';
import { DEFAULT_FORM_VALUES, buildTypeChangePayload, buildSubmitPayload } from '../../constants';
import { normalizeCurrency } from '../../../../lib/currency';

export function useContentForm(onSuccess: () => Promise<void>) {
  const { getToken } = useAuth();

  const [isOpen,     setIsOpen]     = useState(false);
  const [editingId,  setEditingId]  = useState<string | null>(null);
  const [formValues, setFormValues] = useState<AdminPayload>(DEFAULT_FORM_VALUES);

  // PDF file (book / article)
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  // Image file + local blob URL for instant preview
  const [imageFile,    setImageFile]    = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error,      setError]      = useState<string | null>(null);

  const isEditing = editingId !== null;

  // Clean up blob URLs when they change or the component unmounts
  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith('blob:')) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const patch = (update: Partial<AdminPayload>) =>
    setFormValues(prev => ({ ...prev, ...update }));

  const changeType = (type: ContentType) =>
    setFormValues(prev => buildTypeChangePayload(type, prev));

  /**
   * Called when the user picks an image file from the file picker.
   * Creates a local blob URL for instant preview — nothing is uploaded yet.
   * The actual upload happens on submit.
   */
  const handleImageFile = (file: File | null) => {
    if (imagePreview?.startsWith('blob:')) URL.revokeObjectURL(imagePreview);

    if (!file) {
      setImageFile(null);
      setImagePreview(null);
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // ── Open / close ────────────────────────────────────────────────────────────

  const open = () => {
    setEditingId(null);
    setFormValues(DEFAULT_FORM_VALUES);
    setPdfFile(null);
    setImageFile(null);
    setImagePreview(null);
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
    setEditingId(null);
    setFormValues(DEFAULT_FORM_VALUES);
    setPdfFile(null);
    if (imagePreview?.startsWith('blob:')) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview(null);
    setError(null);
  };

  // ── Open edit ───────────────────────────────────────────────────────────────

  /**
   * Fetches the full item and pre-fills every field including type-specific
   * details. The existing image_url is shown as the current preview so the
   * admin can see what's already there before deciding to change it.
   */
  const openEdit = async (id: string) => {
    try {
      const token = await getToken();
      if (!token) throw new Error('Missing auth token');

      const full: AdminContentFull = await fetchContentItem(token, id);

      setEditingId(id);
      setFormValues({
        type:            full.type,
        title:           full.title            ?? '',
        description:     full.description      ?? '',
        image_url:       full.image_url         ?? '',
        price:           full.price             ?? 0,
        currency:        normalizeCurrency(full.currency),
        is_free:         full.is_free           ?? false,
        is_published:    full.is_published      ?? true,
        preview_body:    full.preview_body      ?? '',
        content_body:    full.content_body      ?? '',
        video_url:       full.details?.video_url        ?? '',
        video_seconds:   full.details?.video_seconds    ?? undefined,
        provider:        full.details?.provider          ?? undefined,
        source_url:      full.details?.source_url        ?? undefined,
        reading_minutes: full.details?.reading_minutes   ?? undefined,
        pages:           full.details?.pages             ?? undefined,
        isbn:            full.details?.isbn              ?? undefined,
        pdf_url:         full.details?.pdf_url           ?? undefined,
        therapist_id:    full.details?.therapist_id      ?? undefined,
        session_minutes: full.details?.session_minutes   ?? 60,
        meeting_type:    full.details?.meeting_type      ?? 'zoom',
      });

      // Show existing image as preview (remote URL, not a blob)
      setImagePreview(full.image_url ?? null);
      // No pre-selected files — user must pick new ones to change them
      setImageFile(null);
      setPdfFile(null);
      setIsOpen(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Edit load failed');
    }
  };

  // ── Submit ──────────────────────────────────────────────────────────────────

  /**
   * Handles both create and edit.
   *
   * CREATE → always FormData (image + pdf may be attached)
   *
   * EDIT:
   *   - new image selected OR new pdf selected → FormData via patchContentItemWithFiles
   *     (both files are sent together in a single request even if only one changed)
   *   - no new files at all → plain JSON via patchContentItem
   *     (lighter, backwards-compatible with the original JSON-only PATCH)
   */
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const token = await getToken();
      if (!token) throw new Error('Missing auth token');

      const { payload, details } = buildSubmitPayload(formValues);

      if (isEditing && editingId) {
        const hasNewFiles = !!imageFile || !!pdfFile;
        // The PATCH endpoint takes base + detail fields in one flat object
        // (sending only `payload` used to drop article/book detail edits).
        const patchBody = { ...payload, ...details };

        if (hasNewFiles) {
          await patchContentItemWithFiles(token, editingId, patchBody, {
            imageFile: imageFile ?? null,
            pdfFile:   pdfFile   ?? null,
          });
        } else {
          await patchContentItem(token, editingId, patchBody);
        }
      } else {
        // Create — always FormData
        await createContentItem(token, payload, details, pdfFile, imageFile);
      }

      close();
      await onSuccess();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSubmitting(false);
    }
  };

  return {
    isOpen, isEditing, formValues, submitting, error,
    // PDF
    pdfFile, setPdfFile,
    // Image
    imageFile, imagePreview, handleImageFile,
    // Form actions
    open, close, openEdit, patch, changeType, submit,
  };
}