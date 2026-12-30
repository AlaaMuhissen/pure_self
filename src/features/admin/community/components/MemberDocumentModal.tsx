/**
 * MemberDocumentModal.tsx — admin/community/components
 *
 * Shows the welcome message or a receipt the way the member gets it, and
 * turns it into a PDF the admin can download or share (WhatsApp on a phone
 * opens from the share sheet).
 *
 * The paper is laid out with inline styles only, so the capture does not
 * depend on the admin page's CSS. html2canvas and jsPDF load on the first
 * click, not with the admin page.
 */

import React, { useRef, useState } from 'react';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import type { MemberDocument } from '../../../community/api';
import Modal from './Modal';

// Same colors as the emails and the site
const BURGUNDY = '#860f23';
const BURGUNDY_DARK = '#530c18';
const BEIGE = '#f6ebe1';
const LINE = '#ead7cc';
const MUTED = '#7a4a4f';
const INK = '#2e0a12';

const issuedFmt = new Intl.DateTimeFormat('ar-u-ca-gregory-nu-latn', {
  day: 'numeric', month: 'long', year: 'numeric',
});

interface Props {
  doc: MemberDocument;
  /** File name without .pdf */
  fileName: string;
  onClose: () => void;
}

async function renderPdf(node: HTMLElement, fileName: string): Promise<File> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas-pro'),
    import('jspdf'),
  ]);
  await document.fonts?.ready;
  // One page the size of the paper (reads well on a phone), about 1000 px wide
  const w = node.offsetWidth;
  const h = node.offsetHeight;
  const canvas = await html2canvas(node, { scale: Math.max(2, 1040 / w), backgroundColor: '#ffffff', useCORS: true });
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [w, h], hotfixes: ['px_scaling'] });
  pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, w, h);
  return new File([pdf.output('blob')], `Lubna-Space-${fileName}.pdf`, { type: 'application/pdf' });
}

function download(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const MemberDocumentModal: React.FC<Props> = ({ doc, fileName, onClose }) => {
  const paper = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<'download' | 'share' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [new File([''], 'x.pdf', { type: 'application/pdf' })] });

  const act = async (kind: 'download' | 'share') => {
    if (!paper.current) return;
    setBusy(kind);
    setError(null);
    try {
      const file = await renderPdf(paper.current, fileName);
      if (kind === 'share') {
        try {
          await navigator.share({ files: [file], title: doc.title });
        } catch (e) {
          if ((e as Error).name !== 'AbortError') download(file);
        }
      } else {
        download(file);
      }
    } catch {
      setError('تعذّر إنشاء الملف. حاولي مرة أخرى.');
    } finally {
      setBusy(null);
    }
  };

  const greeting = doc.name ? `مرحبًا ${doc.name}،` : 'مرحبًا،';

  return (
    <Modal title={doc.kind === 'receipt' ? 'الإيصال' : 'رسالة الترحيب'} onClose={onClose}>
      <div className={styles.docScroll}>
        <div
          ref={paper}
          dir="rtl"
          lang="ar"
          data-testid="member-document"
          style={{
            width: '100%', maxWidth: 520, boxSizing: 'border-box', background: '#ffffff', color: INK, fontFamily: 'Cairo, Tahoma, Arial, sans-serif',
            border: `1px solid ${LINE}`, borderRadius: 18, overflow: 'hidden', margin: '0 auto',
          }}
        >
          <div
            dir="ltr"
            style={{
              background: BURGUNDY, color: '#ffffff', padding: '22px 24px', textAlign: 'center',
              fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 22, letterSpacing: 3,
            }}
          >
            LUBNA SPACE
          </div>
          <div style={{ padding: 26, textAlign: 'right', fontSize: 15, lineHeight: 1.9 }}>
            {!doc.plain && (
              <>
                <p style={{ margin: '0 0 10px' }}>{greeting}</p>
                <p dir="auto" style={{ margin: '0 0 6px', fontSize: 19, fontWeight: 700, color: BURGUNDY_DARK, textAlign: 'right' }}>{doc.title}</p>
              </>
            )}
            {/* One block per line: an English line keeps its order and stays on the right */}
            <div style={{ margin: '0 0 18px' }}>
              {doc.body.split('\n').map((line, i) =>
                line.trim()
                  ? <div key={i} dir="auto" style={{ textAlign: 'right' }}>{line}</div>
                  : <div key={i} style={{ height: 12 }} />,
              )}
            </div>
            {doc.details.length > 0 && (
              <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, border: `1px solid ${LINE}`, borderRadius: 12 }}>
                <tbody>
                  {doc.details.map(([k, v], i) => (
                    <tr key={k}>
                      <td style={{ padding: '9px 14px', color: MUTED, fontSize: 13, whiteSpace: 'nowrap', borderTop: i ? `1px solid ${LINE}` : undefined }}>{k}</td>
                      <td style={{ padding: '9px 14px', fontWeight: 700, borderTop: i ? `1px solid ${LINE}` : undefined }}>
                        <span dir="auto">{v}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div style={{ padding: '12px 26px', borderTop: `1px solid ${LINE}`, background: BEIGE, fontSize: 12, color: MUTED, textAlign: 'right' }}>
            صدر في {issuedFmt.format(new Date())}
          </div>
        </div>
      </div>

      {error && <div className={shared.errorBanner}>⚠️ {error}</div>}

      <div className={styles.formFooter}>
        {canShareFiles && (
          <button className={shared.btnPrimary} onClick={() => void act('share')} disabled={busy !== null}>
            {busy === 'share' ? <span className={shared.spinner} /> : null} مشاركة (واتساب)
          </button>
        )}
        <button
          className={canShareFiles ? shared.btnOutline : shared.btnPrimary}
          onClick={() => void act('download')}
          disabled={busy !== null}
        >
          {busy === 'download' ? <span className={canShareFiles ? shared.spinnerDark : shared.spinner} /> : null} تنزيل PDF
        </button>
        <button className={shared.btnOutline} type="button" onClick={onClose}>إغلاق</button>
      </div>
    </Modal>
  );
};

export default MemberDocumentModal;
