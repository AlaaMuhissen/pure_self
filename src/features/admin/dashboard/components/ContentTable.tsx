import React from 'react';
import type { AdminContentRow } from '../../../../types';
import { TYPE_META, FALLBACK_IMAGE } from '../../constants';
import styles from '../AdminDashboard.module.css';
import { formatPrice } from '../../../../lib/currency';

// ─── Skeleton loaders ────────────────────────────────────────────────────────

const SkeletonTableRows: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <>
    {Array.from({ length: count }).map((_, i) => (
      <tr key={i}>
        <td colSpan={5} style={{ padding: '14px 18px' }}>
          <div className={styles.skeleton} style={{ width: `${55 + i * 10}%`, height: 18 }} />
        </td>
      </tr>
    ))}
  </>
);

const SkeletonMobileCards: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className={styles.mobileRow}>
        <div className={styles.skeleton} style={{ width: 60, height: 46, borderRadius: 11, flexShrink: 0 }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className={styles.skeleton} style={{ width: '68%', height: 16, animationDelay: `${i * 0.08}s` }} />
          <div className={styles.skeleton} style={{ width: '42%', height: 13, animationDelay: `${i * 0.1}s`  }} />
        </div>
      </div>
    ))}
  </>
);

// ─── Shared display helpers ───────────────────────────────────────────────────

const PriceLabel: React.FC<{ item: AdminContentRow; style?: React.CSSProperties }> = ({ item, style }) => (
  <span className={`${styles.price} ${item.is_free ? styles.priceFree : ''}`} style={style}>
    {item.is_free
      ? '✓ مجاني'
      : formatPrice(item.price, item.currency)}
  </span>
);

const TypeBadge: React.FC<{ type: string; style?: React.CSSProperties }> = ({ type, style }) => {
  const meta = TYPE_META[type] ?? TYPE_META.video;
  return (
    <span
      className={styles.typeBadge}
      style={{ color: meta.color, background: `${meta.color}18`, border: `1px solid ${meta.color}30`, ...style }}
    >
      {meta.icon} {meta.label}
    </span>
  );
};

/**
 * PublishToggle — clickable badge that flips is_published inline.
 *
 * Shows the current state as a colored pill.
 * Clicking sends PATCH { is_published: !current } via onToggle —
 * the actual API call + optimistic update lives in useLibrary.
 */
const PublishToggle: React.FC<{
  published: boolean;
  onToggle: () => void;
  style?: React.CSSProperties;
}> = ({ published, onToggle, style }) => (
  <button
    onClick={onToggle}
    title={published ? 'اضغط لتحويل إلى مسودة' : 'اضغط للنشر'}
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 5,
      padding: '4px 12px',
      borderRadius: 100,
      fontSize: '0.68rem',
      fontWeight: 700,
      cursor: 'pointer',
      border: 'none',
      fontFamily: "'Noto Naskh Arabic', serif",
      transition: 'all 0.18s ease',
      ...(published
        ? { background: 'rgba(5,150,105,0.08)', color: '#059669', boxShadow: 'inset 0 0 0 1px rgba(5,150,105,0.18)' }
        : { background: 'rgba(216, 185, 175,0.12)', color: '#b63b4f', boxShadow: 'inset 0 0 0 1px rgba(216, 185, 175,0.2)' }
      ),
      ...style,
    }}
  >
    {published ? '● منشور' : '○ مسودة'}
  </button>
);

// ─── Row props (shared between desktop + mobile) ──────────────────────────────

interface RowProps {
  item: AdminContentRow;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onTogglePublish: (id: string, current: boolean) => void;
}

// ─── Desktop table row ────────────────────────────────────────────────────────

const DesktopRow: React.FC<RowProps> = ({ item, onEdit, onDelete, onTogglePublish }) => (
  <tr>
    <td>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <img src={item.image_url ?? FALLBACK_IMAGE(item.id)} className={styles.thumbnail} alt="" />
        <span className={styles.itemTitle}>{item.title}</span>
      </div>
    </td>
    <td><TypeBadge type={item.type} /></td>
    <td><PriceLabel item={item} /></td>
    <td>
      {/* Clicking the badge toggles publish status inline — no modal needed */}
      <PublishToggle
        published={!!item.is_published}
        onToggle={() => onTogglePublish(item.id, !!item.is_published)}
      />
    </td>
    <td>
      <div style={{ display: 'flex', gap: 6 }}>
        <button className={styles.btnEdit}   onClick={() => onEdit(item.id)}>تعديل</button>
        <button className={styles.btnDelete} onClick={() => onDelete(item.id)}>حذف</button>
      </div>
    </td>
  </tr>
);

// ─── Mobile card ──────────────────────────────────────────────────────────────

const MobileCard: React.FC<RowProps> = ({ item, onEdit, onDelete, onTogglePublish }) => (
  <div className={styles.mobileRow}>
    <img src={item.image_url ?? FALLBACK_IMAGE(item.id)} className={styles.mobileThumbnail} alt="" />
    <div className={styles.mobileInfo}>
      <div className={styles.mobileTitle}>{item.title}</div>
      <div className={styles.mobileMeta}>
        <TypeBadge type={item.type} style={{ fontSize: '0.65rem', padding: '2px 8px' }} />
        <PublishToggle
          published={!!item.is_published}
          onToggle={() => onTogglePublish(item.id, !!item.is_published)}
          style={{ fontSize: '0.65rem' }}
        />
        <PriceLabel item={item} style={{ fontSize: '0.8rem' }} />
      </div>
      <div className={styles.mobileActions}>
        <button className={styles.btnEdit}   style={{ fontSize: '0.72rem', padding: '5px 10px' }} onClick={() => onEdit(item.id)}>تعديل</button>
        <button className={styles.btnDelete} style={{ fontSize: '0.72rem', padding: '5px 10px' }} onClick={() => onDelete(item.id)}>حذف</button>
      </div>
    </div>
  </div>
);

// ─── Table (exported) ─────────────────────────────────────────────────────────

interface Props {
  library: AdminContentRow[];
  loading: boolean;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onTogglePublish: (id: string, current: boolean) => void;
}

const ContentTable: React.FC<Props> = ({ library, loading, onEdit, onDelete, onTogglePublish }) => (
  <div className={styles.tableCard}>
    <div className={styles.tableHead}>
      <span className={styles.tableTitle}>المحتوى المنشور</span>
      <span className={styles.tableCount}>{library.length} عنصر</span>
    </div>

    {/* Desktop table */}
    <table className={styles.table}>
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
        {loading
          ? <SkeletonTableRows />
          : library.map(item => (
              <DesktopRow
                key={item.id} item={item}
                onEdit={onEdit} onDelete={onDelete}
                onTogglePublish={onTogglePublish}
              />
            ))
        }
      </tbody>
    </table>

    {/* Mobile card list */}
    <div className={styles.mobileList}>
      {loading
        ? <SkeletonMobileCards />
        : library.map(item => (
            <MobileCard
              key={item.id} item={item}
              onEdit={onEdit} onDelete={onDelete}
              onTogglePublish={onTogglePublish}
            />
          ))
      }
    </div>
  </div>
);

export default ContentTable;