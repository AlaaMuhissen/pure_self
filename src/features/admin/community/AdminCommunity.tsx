/**
 * AdminCommunity.tsx — features/admin/community
 *
 * /admin/community — the admin's Community section.
 *   Tabs: Overview · Members · Content · Videos · Comments · Settings · Change log
 *   (Analytics arrives in Phase 5.)
 *
 * The open tab, member filter and open member live in the URL
 * (?tab=members&status=pending&member=<id>), so a page reload or a shared
 * link opens the same view.
 */

import React, { useCallback, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';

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
import MemberPanel from './components/MemberPanel';

const TABS = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'members',  label: 'العضوات' },
  { id: 'content',  label: 'المحتوى' },
  { id: 'videos',   label: 'الفيديوهات' },
  { id: 'moderation', label: 'التعليقات' },
  { id: 'settings', label: 'الإعدادات' },
  { id: 'audit',    label: 'سجل التغييرات' },
] as const;

type TabId = (typeof TABS)[number]['id'];

const FILTERS: MemberFilter[] = ['all', 'pending', 'active', 'expiring', 'expired', 'suspended', 'revoked'];

const AdminCommunityPage: React.FC = () => {
  const { toast } = useToast();
  const { isAdmin, isLoadingUser, appUser } = useSession();
  const [params, setParams] = useSearchParams();
  const [refreshKey, setRefreshKey] = useState(0);

  const tabParam = params.get('tab');
  const tab: TabId = TABS.some(t => t.id === tabParam) ? (tabParam as TabId) : 'overview';
  const statusParam = params.get('status') as MemberFilter | null;
  const filter: MemberFilter = statusParam && FILTERS.includes(statusParam) ? statusParam : 'all';
  const openMember = params.get('member');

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

  if (!isLoadingUser && appUser && !isAdmin) {
    return (
      <div className={shared.root}>
        <div className={shared.errorBanner}>⚠️ هذه الصفحة للإدارة فقط.</div>
      </div>
    );
  }

  return (
    <>
      <div className={shared.root}>
        <AdminHeader title="المجتمع" subtitle="العضوات والاشتراكات والمحتوى والتعليقات في مجتمع أنا." />

        <div className={styles.tabs} role="tablist" aria-label="أقسام المجتمع">
          {TABS.map(t => (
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
        {tab === 'content' && <ContentTab onChanged={onChanged} />}
        {tab === 'videos' && <VideosTab onOpenMember={id => update({ member: id })} />}
        {tab === 'moderation' && <ModerationTab onOpenMember={id => update({ member: id })} />}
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
