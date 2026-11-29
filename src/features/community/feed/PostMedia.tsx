/**
 * PostMedia.tsx — features/community/feed
 *
 * Images (grid + lightbox) and file attachments of a post. URLs are signed
 * by the API and expire after a few minutes, so they are never cached in
 * state beyond the post they came with.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { PostMedia as Media } from '../api';
import { formatBytes } from '../format';
import styles from './feed.module.css';

const MAX_TILES = 6;

const Lightbox: React.FC<{ images: Media[]; start: number; onClose: () => void }> = ({ images, start, onClose }) => {
  const [i, setI] = useState(start);
  const prev = useCallback(() => setI(n => (n - 1 + images.length) % images.length), [images.length]);
  const next = useCallback(() => setI(n => (n + 1) % images.length), [images.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      // RTL: the right arrow goes to the previous image
      if (e.key === 'ArrowRight') prev();
      if (e.key === 'ArrowLeft') next();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, prev, next]);

  // Portal to <body>: the page content sits in its own stacking context,
  // which would otherwise keep the viewer under the navigation bars.
  return createPortal(
    <div className={styles.lightbox} role="dialog" aria-modal="true" aria-label="عرض الصورة"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <img src={images[i].url} alt={images[i].file_name ?? ''} onContextMenu={e => e.preventDefault()} />
      <button className={`${styles.lightboxBtn} ${styles.lightboxClose}`} onClick={onClose} aria-label="إغلاق">×</button>
      {images.length > 1 && (
        <>
          <button dir="ltr" className={`${styles.lightboxBtn} ${styles.lightboxPrev}`} onClick={prev} aria-label="السابقة">›</button>
          <button dir="ltr" className={`${styles.lightboxBtn} ${styles.lightboxNext}`} onClick={next} aria-label="التالية">‹</button>
        </>
      )}
    </div>,
    document.body,
  );
};

const PostMedia: React.FC<{ media: Media[] }> = ({ media }) => {
  const [open, setOpen] = useState<number | null>(null);
  const images = media.filter(m => m.kind === 'image' && m.url);
  const files = media.filter(m => m.kind === 'file' && m.url);
  if (images.length === 0 && files.length === 0) return null;

  const gridClass = images.length === 1 ? styles.gallery1 : images.length === 2 ? styles.gallery2 : styles.galleryMany;
  const shown = images.slice(0, MAX_TILES);

  return (
    <>
      {images.length > 0 && (
        <div className={`${styles.gallery} ${gridClass}`}>
          {shown.map((img, i) => (
            <button key={img.id} className={styles.galleryItem} onClick={() => setOpen(i)}
              aria-label={`عرض الصورة ${i + 1} من ${images.length}`}>
              <img src={img.url} alt="" loading="lazy" onContextMenu={e => e.preventDefault()} />
              {i === MAX_TILES - 1 && images.length > MAX_TILES && (
                <span className={styles.moreOverlay}>+{images.length - MAX_TILES}</span>
              )}
            </button>
          ))}
        </div>
      )}

      {files.length > 0 && (
        <div className={styles.files}>
          {files.map(f => (
            <a key={f.id} className={styles.file} href={f.url} target="_blank" rel="noopener noreferrer">
              <span className={styles.fileIcon} aria-hidden>PDF</span>
              <span className={styles.fileName}>{f.file_name || 'ملف'}</span>
              <span className={styles.fileSize}>{formatBytes(f.size_bytes)}</span>
            </a>
          ))}
        </div>
      )}

      {open !== null && <Lightbox images={images} start={open} onClose={() => setOpen(null)} />}
    </>
  );
};

export default PostMedia;
