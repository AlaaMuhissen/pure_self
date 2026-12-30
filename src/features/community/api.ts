/**
 * api.ts — features/community
 *
 * Every HTTP call of the paid community, member side and admin side.
 * Types mirror the backend responses (dates arrive as ISO strings).
 */

import { apiFetch, apiFetchWithToken } from '../../lib/api';

type Ok<T> = { success: boolean; data: T };

// ─────────────────────────────────────────
// Types
// ─────────────────────────────────────────

export type MemberStatus = 'pending' | 'active' | 'expired' | 'suspended' | 'revoked';
export type MemberFilter = 'all' | 'pending' | 'active' | 'expiring' | 'expired' | 'suspended' | 'revoked';
export type SuspendMode = 'keep_past' | 'block_all';
export type PaymentMethod = 'whatsapp' | 'cash' | 'bank_transfer' | 'other';

export interface LandingContent {
  title?: string;
  subtitle?: string;
  benefits?: string[];
}

export interface CommunityLanding {
  price: number;
  currency: string;
  period_days: number;
  landing_content: LandingContent;
  terms_text: string;
  whatsapp_available: boolean;
}

export interface MyMembership {
  status: MemberStatus | 'none';
  is_admin: boolean;
  has_access: boolean;
  can_interact: boolean;
  entitled_until: string | null;
  access_cutoff: string | null;
  days_left: number | null;
  expiring_soon: boolean;
  requested_at: string | null;
  joined_at: string | null;
  terms_accepted: boolean;
  suspend_mode: SuspendMode | null;
  renew_whatsapp_link: string | null;
}

export interface JoinResult {
  status: MemberStatus;
  whatsapp_link: string | null;
  is_renewal: boolean;
}

export interface MemberListItem {
  id: string;
  user_id: string;
  status: MemberStatus;
  entitled_until: string | null;
  requested_at: string | null;
  joined_at: string | null;
  suspend_mode: SuspendMode | null;
  status_reason: string | null;
  created_at: string;
  name: string | null;
  email: string | null;
  username: string | null;
  profile_image: string | null;
  expiring_soon: boolean;
  last_paid_at: string | null;
  last_amount: number | null;
  last_currency: string | null;
}

export interface MemberPeriod {
  id: string;
  starts_at: string;
  ends_at: string;
  payment_id: string | null;
  voided_at: string | null;
  void_reason: string | null;
  created_at: string;
  created_by_name: string | null;
}

export interface MemberPayment {
  id: string;
  amount: number;
  currency: string;
  method: PaymentMethod | 'provider';
  reference: string | null;
  notes: string | null;
  paid_at: string;
  voided_at: string | null;
  void_reason: string | null;
  created_at: string;
  recorded_by_name: string | null;
}

export interface MemberNote {
  id: string;
  body: string;
  created_at: string;
  author_name: string | null;
}

export interface MemberActivity {
  id: number;
  action: string;
  created_at: string;
  actor_name: string | null;
}

export interface MemberDetail {
  member: MemberListItem & {
    suspended_at: string | null;
    terms_accepted_at: string | null;
    user_created_at: string;
  };
  periods: MemberPeriod[];
  payments: MemberPayment[];
  notes: MemberNote[];
  activity: MemberActivity[];
}

export interface CommunityOverview {
  counts: Record<'pending' | 'active' | 'expiring' | 'expired' | 'suspended' | 'revoked', number>;
  revenue_this_month: { currency: string; total: number; payments: number }[];
  new_members_this_month: number;
  pending_requests: { id: string; requested_at: string | null; name: string | null; email: string | null }[];
  expiring_soon: { id: string; entitled_until: string; name: string | null; email: string | null }[];
  settings: { price: number; currency: string; expiry_warning_days: number };
}

export interface CommunitySettings {
  price: number;
  currency: string;
  period_days: number;
  whatsapp_number: string | null;
  whatsapp_message: string;
  renew_whatsapp_message: string;
  expiry_warning_days: number;
  max_concurrent_streams: number;
  landing_content: LandingContent;
  terms_text: string;
  updated_at: string;
}

export interface AuditEntry {
  id: number;
  action: string;
  target_type: string;
  target_id: string | null;
  before: unknown;
  after: Record<string, unknown> | null;
  created_at: string;
  actor_name: string | null;
  member_name: string | null;
}

export interface PaymentInput {
  amount: number;
  currency: string;
  method: PaymentMethod;
  paid_at?: string;
  reference?: string | null;
  notes?: string | null;
  starts_at?: string;
  ends_at?: string;
}

// ─────────────────────────────────────────
// Member side
// ─────────────────────────────────────────

export async function fetchLanding(): Promise<CommunityLanding> {
  return (await apiFetch<Ok<CommunityLanding>>('/community/landing')).data;
}

export async function fetchMyMembership(token: string): Promise<MyMembership> {
  return (await apiFetchWithToken<Ok<MyMembership>>('/community/me', token)).data;
}

export async function requestJoin(token: string): Promise<JoinResult> {
  return (
    await apiFetchWithToken<Ok<JoinResult>>('/community/join', token, {
      method: 'POST',
      body: JSON.stringify({ accept_terms: true }),
    })
  ).data;
}

// ─────────────────────────────────────────
// Admin side
// ─────────────────────────────────────────

const A = '/admin/community';

export async function fetchOverview(token: string) {
  return (await apiFetchWithToken<Ok<CommunityOverview>>(`${A}/overview`, token)).data;
}

export async function fetchMembers(
  token: string,
  params: { status: MemberFilter; q: string; limit?: number; offset?: number },
) {
  const qs = new URLSearchParams({
    status: params.status,
    q: params.q,
    limit: String(params.limit ?? 50),
    offset: String(params.offset ?? 0),
  });
  return (
    await apiFetchWithToken<Ok<{ total: number; items: MemberListItem[] }>>(`${A}/members?${qs}`, token)
  ).data;
}

export async function fetchMemberDetail(token: string, id: string) {
  return (await apiFetchWithToken<Ok<MemberDetail>>(`${A}/members/${id}`, token)).data;
}

export async function addMember(token: string, email: string) {
  return (
    await apiFetchWithToken<Ok<{ id: string; created: boolean }>>(`${A}/members`, token, {
      method: 'POST',
      body: JSON.stringify({ email }),
    })
  ).data;
}

export async function recordPayment(token: string, id: string, input: PaymentInput) {
  return (
    await apiFetchWithToken<Ok<{ became_active: boolean }>>(`${A}/members/${id}/payments`, token, {
      method: 'POST',
      body: JSON.stringify(input),
    })
  ).data;
}

export async function voidPeriod(
  token: string,
  id: string,
  periodId: string,
  reason: string,
  voidPayment: boolean,
) {
  await apiFetchWithToken(`${A}/members/${id}/periods/${periodId}/void`, token, {
    method: 'POST',
    body: JSON.stringify({ reason, void_payment: voidPayment }),
  });
}

export async function suspendMember(token: string, id: string, mode: SuspendMode, reason: string) {
  await apiFetchWithToken(`${A}/members/${id}/suspend`, token, {
    method: 'POST',
    body: JSON.stringify({ mode, reason }),
  });
}

export async function revokeMember(token: string, id: string, reason: string) {
  await apiFetchWithToken(`${A}/members/${id}/revoke`, token, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export async function reactivateMember(token: string, id: string) {
  await apiFetchWithToken(`${A}/members/${id}/reactivate`, token, { method: 'POST' });
}

export async function addNote(token: string, id: string, body: string) {
  await apiFetchWithToken(`${A}/members/${id}/notes`, token, {
    method: 'POST',
    body: JSON.stringify({ body }),
  });
}

export async function fetchSettings(token: string) {
  return (await apiFetchWithToken<Ok<CommunitySettings>>(`${A}/settings`, token)).data;
}

export async function saveSettings(token: string, patch: Partial<CommunitySettings>) {
  return (
    await apiFetchWithToken<Ok<CommunitySettings>>(`${A}/settings`, token, {
      method: 'PUT',
      body: JSON.stringify(patch),
    })
  ).data;
}

export async function fetchAuditLog(token: string, limit = 100, offset = 0) {
  return (
    await apiFetchWithToken<Ok<AuditEntry[]>>(`${A}/audit-log?limit=${limit}&offset=${offset}`, token)
  ).data;
}
