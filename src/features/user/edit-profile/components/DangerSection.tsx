/**
 * DangerSection.tsx — features/user/edit-profile/components
 *
 * The "المنطقة الحساسة" section — back navigation and
 * a note about account deletion via support.
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import shared from '../../shared/styles/user.module.css';

const DangerSection: React.FC = () => {
  const navigate = useNavigate();

  return (
    <section className={shared.sectionCard}>
      <div className={shared.sectionHead}>
        <div className={shared.sectionTitle}>⚠️ المنطقة الحساسة</div>
        <span className={shared.sectionHint}>إجراءات الحساب</span>
      </div>

      <p style={{ margin: 0, color: '#8f3040', lineHeight: 1.7 }}>
        يمكنكِ الرجوع دون حفظ، أو التواصل مع الإدارة لحذف الحساب بالكامل.
      </p>

      <div className={shared.sectionActions}>
        <button className={shared.btnOutline} onClick={() => navigate('/profile')}>
          رجوع للملف الشخصي
        </button>
      </div>
    </section>
  );
};

export default DangerSection;