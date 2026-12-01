/**
 * AdminCommunity.tsx — features/admin/community
 *
 * /admin/community — the admin's Community section.
 *   Tabs: Overview · Analytics · Members · Content · Videos · Comments · Notifications · Settings · Change log
 *   (Analytics arrives in Phase 5.)
 *
 * The open tab, member filter and open member live in the URL
 * (?tab=members&status=pending&member=<id>), so a page reload or a shared
 * link opens the same view.
 */

import React, { useCallback, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';

import shared from '../shared/admin.module.css';
import styles from './adminCommunity.module.css';
import AdminHeader from '../dashboard/components/AdminHeader';
import AdminToast from '../dashboard/components/AdminToast';
import { useToast } from '../dashboard/hooks/useToast';
import { useSession } from '../../../hooks/useSession';
import type { MemberFilter } from '../../community/api';

import OverviewTab from './components/OverviewTab';
import MembersTab from './components/MembersTab';
import SettingsTab from './components/SettingsTab';
import AuditTab from './components/AuditTab';
import ContentTab from './components/ContentTab';
import ModerationTab from './components/ModerationTab';
import VideosTab from './components/VideosTab';
import NotificationsTab from './components/NotificationsTab';
import AnalyticsTab from './components/analytics/AnalyticsTab';
import MemberPanel from './components/MemberPanel';

const TABS = [
  { id: 'overview', label: 'نظرة عامة', staff: false },
  { id: 'analytics', label: 'التحليلات', staff: false },
  { id: 'members',  label: 'العضوات', staff: false },
  { id: 'content',  label: 'المحتوى', staff: true },
  { id: 'videos',   label: 'الفيديوهات', staff: true },
  { id: 'moderation', label: 'التعليقات', staff: false },
  { id: 'notifications', label: 'التنبيهات', staff: false },
  { id: 'settings', label: 'الإعدادات', staff: false },
  { id: 'audit',    label: 'سجل التغييرات', staff: false },
] as const;

type TabId = (typeof TABS)[number]['id'];

const FILTERS: MemberFilter[] = ['all', 'pending', 'active', 'expiring', 'expired', 'suspended', 'revoked'];

const AdminCommunityPage: React.FC = () => {
  const { toast } = useToast();
  const { isAdmin, isSpecialist, isLoadingUser, appUser } = useSession();
  const { isSignedIn } = useAuth();
  // Specialists see only the content tabs; the API enforces the same split.
  const tabs = isAdmin ? TABS : TABS.filter(t => t.staff);
  const [params, setParams] = useSearchParams();
  const [refreshKey, setRefreshKey] = useState(0);

  const tabParam = params.get('tab');
  const tab: TabId = tabs.some(t => t.id === tabParam) ? (tabParam as TabId) : tabs[0].id;
  const statusParam = params.get('status') as MemberFilter | null;
  const filter: MemberFilter = statusParam && FILTERS.includes(statusParam) ? statusParam : 'all';
  const openMember = isAdmin ? params.get('member') : null;

  const update = useCallback((patch: Record<string, string | null>) => {
    setParams(prev => {
      const next = new URLSearchParams(prev);
      for (const [k, v] of Object.entries(patch)) {
        if (v === null) next.delete(k);
        else next.set(k, v);
      }
      return next;
    }, { replace: true });
  }, [setParams]);

  const onChanged = useCallback(() => setRefreshKey(k => k + 1), []);

  // Render nothing until we know who this is, so the staff screens never
  // flash for signed-out visitors or members. The API enforces the same rules.
  if (!isSignedIn) {
    return (
      <div className={shared.root}>
        <div className={shared.errorBanner}>⚠️ سجّلي الدخول بحساب الإدارة لفتح هذه الصفحة.</div>
      </div>
    );
  }
  if (isLoadingUser || !appUser) {
    return <div className={shared.root} aria-busy="true" />;
  }
  if (!isAdmin && !isSpecialist) {
    return (
      <div className={shared.root}>
        <div className={shared.errorBanner}>⚠️ هذه الصفحة للإدارة فقط.</div>
      </div>
    );
  }

  return (
    <>
      <div className={shared.root}>
        <AdminHeader
          title={isAdmin ? 'المجتمع' : 'محتوى المجتمع'}
          subtitle={isAdmin
            ? 'العضوات والاشتراكات والمحتوى والتعليقات في مجتمع أنا.'
            : 'انشري المنشورات والفيديوهات للعضوات. يمكنكِ تعديل ما نشرتِه أنتِ.'}
        />

        <div className={styles.tabs} role="tablist" aria-label="أقسام المجتمع">
          {tabs.map(t => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={`${styles.tab} ${tab === t.id ? styles.tabActive : ''}`}
              onClick={() => update({ tab: t.id })}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <OverviewTab
            refreshKey={refreshKey}
            onOpenMember={id => update({ member: id })}
            onShowMembers={f => update({ tab: 'members', status: f })}
          />
        )}
        {tab === 'members' && (
          <MembersTab
            filter={filter}
            refreshKey={refreshKey}
            onFilterChange={f => update({ status: f === 'all' ? null : f })}
            onOpenMember={id => update({ member: id })}
          />
        )}
        {tab === 'content' && <ContentTab onChanged={onChanged} isAdmin={isAdmin} />}
        {tab === 'videos' && <VideosTab isAdmin={isAdmin} onOpenMember={id => update({ member: id })} />}
        {tab === 'moderation' && <ModerationTab onOpenMember={id => update({ member: id })} />}
        {tab === 'analytics' && <AnalyticsTab />}
        {tab === 'notifications' && <NotificationsTab />}
        {tab === 'settings' && <SettingsTab />}
        {tab === 'audit' && <AuditTab onOpenMember={id => update({ member: id })} />}
      </div>

      <AnimatePresence>
        {openMember && (
          <MemberPanel
            key={openMember}
            memberId={openMember}
            onClose={() => update({ member: null })}
            onChanged={onChanged}
          />
        )}
      </AnimatePresence>

      <AdminToast toast={toast} />
    </>
  );
};

export default AdminCommunityPage;
