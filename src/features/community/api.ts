/**
 * api.ts — features/community
 *
 * Every HTTP call of the paid community, member side and admin side.
 * Types mirror the backend responses (dates arrive as ISO strings).
 */

import { apiFetch, apiFetchWithToken } from '../../lib/api';
import { API_BASE } from '../../constants';

type Ok<T> = { success: boolean; data: T };

// ─────────────────────────────────────────
// Types
// ─────────────────────────────────────────

export type MemberStatus = 'pending' | 'active' | 'expired' | 'suspended' | 'revoked' | 'rejected';
export type MemberFilter = 'all' | 'pending' | 'active' | 'expiring' | 'expired' | 'suspended' | 'revoked' | 'rejected';
export type SuspendMode = 'keep_past' | 'block_all';
/** 'whatsapp' only appears on older payments. */
export type PaymentMethod = 'bit' | 'paybox' | 'bank_transfer' | 'cash' | 'other' | 'whatsapp';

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
  is_specialist: boolean;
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
  /** Join message, for non-members and pending requests. */
  join_whatsapp_link?: string | null;
  /** Rejected request: "contact the team" link. */
  contact_whatsapp_link?: string | null;
  progress: { videos_available: number; videos_completed: number } | null;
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
  /** First subscription (at most one paid period), not a renewal. */
  is_new?: boolean;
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
  receipt_no: number | null;
  receipt_sent_at: string | null;
  method_detail?: string | null;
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
  /** Welcome email; {link}, {name} and {until} are filled in by the server. */
  welcome_email_subject: string;
  welcome_email_text: string;
  rejected_whatsapp_message?: string;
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
  /** Email the member a receipt (ignored when the amount is 0). */
  send_receipt?: boolean;
  /** What "other" is (required with method 'other'). */
  method_detail?: string | null;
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

/** An account the admin can pick when adding a member. */
export interface PickableUser {
  id: string;
  name: string | null;
  username: string | null;
  email: string | null;
  profile_image: string | null;
  created_at: string | null;
  member_id: string | null;
  member_status: MemberStatus | null;
  has_email: boolean;
}

export async function searchUsers(token: string, q: string, limit = 20) {
  const qs = new URLSearchParams({ q, limit: String(limit) });
  return (await apiFetchWithToken<Ok<PickableUser[]>>(`${A}/users?${qs}`, token)).data;
}

/** Adds the account picked from the list. */
export async function addMember(token: string, userId: string) {
  return (
    await apiFetchWithToken<Ok<{ id: string; created: boolean }>>(`${A}/members`, token, {
      method: 'POST',
      body: JSON.stringify({ user_id: userId }),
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

/** The welcome message or a receipt, laid out as a PDF by the admin page. */
export interface MemberDocument {
  kind: 'welcome' | 'receipt';
  title: string;
  body: string;
  details: [string, string][];
  name: string | null;
  receipt_no?: string;
  /** The body is the whole letter (the welcome): no greeting or title line. */
  plain?: boolean;
}

export async function fetchReceiptDocument(token: string, id: string, paymentId: string) {
  return (
    await apiFetchWithToken<Ok<MemberDocument>>(`${A}/members/${id}/payments/${paymentId}/receipt`, token)
  ).data;
}

export async function fetchWelcomeDocument(token: string, id: string) {
  return (await apiFetchWithToken<Ok<MemberDocument>>(`${A}/members/${id}/welcome`, token)).data;
}

/** Opens access without recording a payment. */
export async function grantAccess(
  token: string,
  id: string,
  input: { starts_at?: string; ends_at?: string; reason?: string | null },
) {
  return (
    await apiFetchWithToken<Ok<{ became_active: boolean }>>(`${A}/members/${id}/periods`, token, {
      method: 'POST',
      body: JSON.stringify(input),
    })
  ).data;
}

export async function resendWelcome(token: string, id: string) {
  return (await apiFetchWithToken<Ok<{ sent: boolean }>>(`${A}/members/${id}/welcome`, token, { method: 'POST' })).data;
}

export async function resendReceipt(token: string, id: string, paymentId: string) {
  return (
    await apiFetchWithToken<Ok<{ receipt_no: string }>>(
      `${A}/members/${id}/payments/${paymentId}/receipt`,
      token,
      { method: 'POST' },
    )
  ).data;
}

export async function rejectMember(token: string, id: string, reason: string | null) {
  await apiFetchWithToken(`${A}/members/${id}/reject`, token, { method: 'POST', body: JSON.stringify({ reason }) });
}

export async function unrejectMember(token: string, id: string) {
  await apiFetchWithToken(`${A}/members/${id}/unreject`, token, { method: 'POST' });
}

export async function updatePayment(
  token: string,
  id: string,
  paymentId: string,
  patch: Partial<{
    amount: number;
    currency: string;
    method: PaymentMethod;
    method_detail: string | null;
    paid_at: string;
    reference: string | null;
    notes: string | null;
  }>,
) {
  await apiFetchWithToken(`${A}/members/${id}/payments/${paymentId}`, token, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

/** Deletes a payment (kept as voided in the history), by default with its period. */
export async function voidPayment(token: string, id: string, paymentId: string, reason: string, voidPeriods: boolean) {
  await apiFetchWithToken(`${A}/members/${id}/payments/${paymentId}/void`, token, {
    method: 'POST',
    body: JSON.stringify({ reason, void_periods: voidPeriods }),
  });
}

export async function updatePeriod(token: string, id: string, periodId: string, patch: { starts_at?: string; ends_at?: string }) {
  return (
    await apiFetchWithToken<Ok<{ became_active: boolean }>>(`${A}/members/${id}/periods/${periodId}`, token, {
      method: 'PATCH',
      body: JSON.stringify(patch),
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

// ─────────────────────────────────────────
// Phase 2: posts, feed, comments, moderation
// ─────────────────────────────────────────

export type PostType = 'post' | 'announcement' | 'video';
export type PostStatus = 'draft' | 'scheduled' | 'published' | 'archived';

export interface PostMedia {
  id: string;
  kind: 'image' | 'file';
  file_name: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  position: number;
  url: string;
  storage_path?: string;
}

export interface LockedPost {
  id: string;
  type: PostType;
  title: string;
  publish_at: string;
  pinned: false;
  locked: true;
}

export interface FeedPost {
  id: string;
  type: PostType;
  title: string;
  body: string;
  publish_at: string;
  pinned: boolean;
  comments_enabled: boolean;
  author_name: string | null;
  author_is_specialist: boolean;
  like_count: number;
  comment_count: number;
  liked_by_me: boolean;
  media: PostMedia[];
  video: { id: string; duration_seconds: number | null; cover_url: string | null } | null;
  /** Feed only: up to 3 comments shown under the post (pinned first, then oldest, with replies). */
  preview_comments?: CommunityComment[];
  locked: false;
}

export type FeedItem = FeedPost | LockedPost;

export interface FeedPage {
  pinned: FeedItem[];
  items: FeedItem[];
  next_cursor: string | null;
}

export interface CommentAuthor {
  name: string;
  image: string | null;
  is_admin: boolean;
  is_specialist: boolean;
  is_me: boolean;
}

export interface CommunityComment {
  id: string;
  parent_id: string | null;
  body: string | null;
  status: 'visible' | 'hidden' | 'deleted';
  created_at: string;
  edited_at: string | null;
  author: CommentAuthor;
  like_count: number;
  liked_by_me: boolean;
  reported_by_me: boolean;
  pinned: boolean;
  can_pin: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

export interface CommentThread extends CommunityComment {
  replies: CommunityComment[];
}

export interface CommentsPage {
  total_threads: number;
  items: CommentThread[];
  has_more: boolean;
}

export interface AdminPost {
  id: string;
  type: PostType;
  title: string;
  body?: string;
  excerpt?: string;
  status: PostStatus;
  publish_at: string | null;
  pinned: boolean;
  comments_enabled: boolean;
  notify_on_publish: boolean;
  created_at: string;
  updated_at: string;
  author_name: string | null;
  like_count: number;
  comment_count: number;
  view_count: number;
  media?: PostMedia[];
  author_id?: string | null;
  can_edit?: boolean;
}

export interface PostInput {
  type: 'post' | 'announcement';
  title: string;
  body: string;
  status: PostStatus;
  publish_at: string | null;
  pinned: boolean;
  comments_enabled: boolean;
  notify_on_publish: boolean;
  media: { storage_path: string; kind: 'image' | 'file'; file_name: string | null; mime_type: string | null; size_bytes: number | null }[];
}

export interface UploadedFile {
  storage_path: string;
  kind: 'image' | 'file';
  file_name: string;
  mime_type: string;
  size_bytes: number;
  url: string;
}

export interface ModerationItem {
  id: string;
  body: string;
  status: 'visible' | 'hidden' | 'deleted';
  created_at: string;
  parent_id: string | null;
  hidden_reason: string | null;
  user_id: string;
  author_name: string | null;
  author_email: string | null;
  author_role: string;
  post_id: string;
  post_title: string;
  member_id: string | null;
  open_reports: number;
  reports: { reason: string | null; reporter: string | null; created_at: string }[] | null;
  author_banned: boolean;
}

export interface Ban {
  id: string;
  user_id: string;
  reason: string;
  until: string | null;
  created_at: string;
  name: string | null;
  email: string | null;
  created_by_name: string | null;
}

export interface MemberExtras {
  user_id: string;
  ban: { id: string; reason: string; until: string | null; created_at: string } | null;
  grantable_posts: { id: string; title: string; publish_at: string; granted: boolean }[];
}

// Member side

export async function fetchFeed(token: string, cursor?: string | null, type: 'all' | PostType = 'all') {
  const qs = new URLSearchParams({ limit: '10', type });
  if (cursor) qs.set('cursor', cursor);
  return (await apiFetchWithToken<Ok<FeedPage>>(`/community/feed?${qs}`, token)).data;
}

export async function fetchPost(token: string, id: string) {
  return (await apiFetchWithToken<Ok<FeedItem>>(`/community/posts/${id}`, token)).data;
}

export async function likePost(token: string, id: string, liked: boolean) {
  return (
    await apiFetchWithToken<Ok<{ liked: boolean; like_count: number }>>(`/community/posts/${id}/like`, token, {
      method: liked ? 'POST' : 'DELETE',
    })
  ).data;
}

export async function fetchComments(token: string, postId: string, offset = 0) {
  return (
    await apiFetchWithToken<Ok<CommentsPage>>(`/community/posts/${postId}/comments?limit=30&offset=${offset}`, token)
  ).data;
}

export async function postComment(token: string, postId: string, body: string, parentId?: string | null) {
  return (
    await apiFetchWithToken<Ok<CommunityComment>>(`/community/posts/${postId}/comments`, token, {
      method: 'POST',
      body: JSON.stringify({ body, parent_id: parentId ?? null }),
    })
  ).data;
}

export async function editComment(token: string, id: string, body: string) {
  return (
    await apiFetchWithToken<Ok<CommunityComment>>(`/community/comments/${id}`, token, {
      method: 'PATCH',
      body: JSON.stringify({ body }),
    })
  ).data;
}

export async function deleteComment(token: string, id: string) {
  await apiFetchWithToken(`/community/comments/${id}`, token, { method: 'DELETE' });
}

export async function likeComment(token: string, id: string, liked: boolean) {
  return (
    await apiFetchWithToken<Ok<{ liked: boolean; like_count: number }>>(`/community/comments/${id}/like`, token, {
      method: liked ? 'POST' : 'DELETE',
    })
  ).data;
}

export async function reportComment(token: string, id: string, reason: string | null) {
  await apiFetchWithToken(`/community/comments/${id}/report`, token, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

// Admin side

export async function fetchAdminPosts(
  token: string,
  params: { status: 'all' | PostStatus; type: 'all' | 'text' | PostType; q: string; offset?: number },
) {
  const qs = new URLSearchParams({ status: params.status, type: params.type, q: params.q, limit: '30', offset: String(params.offset ?? 0) });
  return (await apiFetchWithToken<Ok<{ total: number; items: AdminPost[] }>>(`${A}/posts?${qs}`, token)).data;
}

export async function fetchAdminPost(token: string, id: string) {
  return (await apiFetchWithToken<Ok<AdminPost>>(`${A}/posts/${id}`, token)).data;
}

export async function savePost(token: string, input: PostInput, id?: string) {
  return (
    await apiFetchWithToken<Ok<AdminPost>>(id ? `${A}/posts/${id}` : `${A}/posts`, token, {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(input),
    })
  ).data;
}

export async function deletePost(token: string, id: string) {
  await apiFetchWithToken(`${A}/posts/${id}`, token, { method: 'DELETE' });
}

/** Multipart upload; apiFetch would force a JSON content type, so this uses fetch directly. */
export async function uploadFile(token: string, file: File): Promise<UploadedFile> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${API_BASE}${A}/uploads`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.error || `HTTP ${res.status}`);
  return body.data as UploadedFile;
}

export async function fetchModeration(token: string, filter: 'reported' | 'hidden' | 'recent', offset = 0) {
  return (
    await apiFetchWithToken<Ok<{ total: number; items: ModerationItem[] }>>(
      `${A}/comments?filter=${filter}&limit=50&offset=${offset}`,
      token,
    )
  ).data;
}

export async function moderate(token: string, id: string, action: 'hide' | 'restore' | 'delete' | 'dismiss', reason?: string | null) {
  await apiFetchWithToken(`${A}/comments/${id}/moderate`, token, {
    method: 'POST',
    body: JSON.stringify({ action, reason: reason ?? null }),
  });
}

export async function fetchBans(token: string) {
  return (await apiFetchWithToken<Ok<Ban[]>>(`${A}/bans`, token)).data;
}

export async function banUser(token: string, userId: string, reason: string, until: string | null) {
  await apiFetchWithToken(`${A}/bans`, token, {
    method: 'POST',
    body: JSON.stringify({ user_id: userId, reason, until }),
  });
}

export async function liftBan(token: string, banId: string) {
  await apiFetchWithToken(`${A}/bans/${banId}`, token, { method: 'DELETE' });
}

export async function fetchMemberExtras(token: string, memberId: string) {
  return (await apiFetchWithToken<Ok<MemberExtras>>(`${A}/members/${memberId}/extras`, token)).data;
}

export async function setGrant(token: string, memberId: string, postId: string, granted: boolean) {
  await apiFetchWithToken(`${A}/members/${memberId}/grants/${postId}`, token, { method: granted ? 'POST' : 'DELETE' });
}

// ─────────────────────────────────────────
// Phase 3: video library
// ─────────────────────────────────────────

export interface LibraryVideo {
  id: string;
  post_id: string;
  title: string;
  excerpt: string;
  publish_at: string;
  duration_seconds: number | null;
  category_id: string | null;
  category_name: string | null;
  cover_url: string | null;
  position_seconds: number;
  completed: boolean;
  locked: false;
}

export interface LockedVideo {
  id: string;
  post_id: string;
  title: string;
  publish_at: string;
  duration_seconds: number | null;
  category_name: string | null;
  locked: true;
}

export type LibraryItem = LibraryVideo | LockedVideo;

export interface LibraryPage {
  categories: { id: string; name: string }[];
  items: LibraryItem[];
  has_more: boolean;
}

export interface PlaybackStart {
  session_id: string;
  player_url: string;
  expires: number;
  start_seconds: number;
  watermark: string;
  heartbeat_seconds: number;
}

export type VideoStatus = 'uploading' | 'processing' | 'ready' | 'failed';

export interface AdminVideo {
  id: string;
  post_id: string;
  author_id: string | null;
  author_name: string | null;
  can_edit?: boolean;
  video_status: VideoStatus;
  duration_seconds: number | null;
  encode_progress: number;
  category_id: string | null;
  category_name: string | null;
  cover_path: string | null;
  cover_url: string | null;
  created_at: string;
  title: string;
  body?: string;
  excerpt?: string;
  status: PostStatus;
  publish_at: string | null;
  pinned: boolean;
  comments_enabled: boolean;
  notify_on_publish: boolean;
  view_count: number;
  watchers: number;
  completions: number;
  like_count: number;
  comment_count: number;
}

export interface VideoInput {
  title: string;
  body: string;
  status: PostStatus;
  publish_at: string | null;
  pinned: boolean;
  comments_enabled: boolean;
  notify_on_publish: boolean;
  category_id: string | null;
  cover_path: string | null;
}

export interface UploadCredentials {
  endpoint: string;
  library_id: string;
  video_id: string;
  expire: number;
  signature: string;
}

export interface VideoCategory {
  id: string;
  name: string;
  position: number;
  video_count: number;
}

export interface SharingSignal {
  user_id: string;
  name: string | null;
  email: string | null;
  member_id: string | null;
  ips: number;
  devices: number;
  replaced: number;
  last_play: string;
}

export interface PlaybackLogEntry {
  id: string;
  ip: string | null;
  user_agent: string | null;
  started_at: string;
  last_seen_at: string;
  ended_reason: string | null;
  title: string;
}

// Member side

export async function fetchLibrary(token: string, params: { category_id?: string | null; q?: string; offset?: number }) {
  const qs = new URLSearchParams({ limit: '24', offset: String(params.offset ?? 0), q: params.q ?? '' });
  if (params.category_id) qs.set('category_id', params.category_id);
  return (await apiFetchWithToken<Ok<LibraryPage>>(`/community/videos?${qs}`, token)).data;
}

export async function fetchContinueWatching(token: string) {
  return (await apiFetchWithToken<Ok<LibraryVideo[]>>('/community/videos/continue', token)).data;
}

export async function fetchVideo(token: string, id: string) {
  return (await apiFetchWithToken<Ok<LibraryItem>>(`/community/videos/${id}`, token)).data;
}

export async function startPlayback(token: string, id: string) {
  return (await apiFetchWithToken<Ok<PlaybackStart>>(`/community/videos/${id}/play`, token, { method: 'POST' })).data;
}

/** Throws an Error whose `status` is 409 when another device took over. */
export async function sendProgress(
  token: string,
  id: string,
  body: { session_id: string; position_seconds: number; duration_seconds: number | null; ended: boolean },
  keepalive = false,
) {
  const res = await fetch(`${API_BASE}/community/videos/${id}/progress`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    keepalive,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data?.error || `HTTP ${res.status}`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return ((await res.json()) as Ok<{ completed: boolean }>).data;
}

export function stopPlayback(token: string, id: string, sessionId: string) {
  // keepalive lets the request finish while the page is closing
  return fetch(`${API_BASE}/community/videos/${id}/stop`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ session_id: sessionId }),
    keepalive: true,
  }).catch(() => undefined);
}

// Admin side

export async function fetchVideoConfig(token: string) {
  return (await apiFetchWithToken<Ok<{ configured: boolean }>>(`${A}/videos/config`, token)).data;
}

export async function fetchAdminVideos(token: string, params: { q: string; category_id?: string | null; offset?: number }) {
  const qs = new URLSearchParams({ q: params.q, limit: '30', offset: String(params.offset ?? 0) });
  if (params.category_id) qs.set('category_id', params.category_id);
  return (await apiFetchWithToken<Ok<{ total: number; items: AdminVideo[] }>>(`${A}/videos?${qs}`, token)).data;
}

export async function fetchAdminVideo(token: string, id: string) {
  return (await apiFetchWithToken<Ok<AdminVideo>>(`${A}/videos/${id}`, token)).data;
}

export async function createVideo(token: string, input: VideoInput) {
  return (
    await apiFetchWithToken<Ok<{ post_id: string; video_id: string; upload: UploadCredentials }>>(`${A}/videos`, token, {
      method: 'POST',
      body: JSON.stringify(input),
    })
  ).data;
}

export async function updateVideo(token: string, id: string, input: VideoInput) {
  return (
    await apiFetchWithToken<Ok<AdminVideo>>(`${A}/videos/${id}`, token, { method: 'PUT', body: JSON.stringify(input) })
  ).data;
}

export async function deleteVideo(token: string, id: string) {
  await apiFetchWithToken(`${A}/videos/${id}`, token, { method: 'DELETE' });
}

export async function retryVideoUpload(token: string, id: string) {
  return (await apiFetchWithToken<Ok<UploadCredentials>>(`${A}/videos/${id}/upload`, token, { method: 'POST' })).data;
}

export async function syncVideo(token: string, id: string) {
  return (await apiFetchWithToken<Ok<AdminVideo>>(`${A}/videos/${id}/sync`, token, { method: 'POST' })).data;
}

export async function fetchCategories(token: string) {
  return (await apiFetchWithToken<Ok<VideoCategory[]>>(`${A}/video-categories`, token)).data;
}

export async function saveCategory(token: string, name: string, position: number, id?: string) {
  await apiFetchWithToken(id ? `${A}/video-categories/${id}` : `${A}/video-categories`, token, {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify({ name, position }),
  });
}

export async function deleteCategory(token: string, id: string) {
  await apiFetchWithToken(`${A}/video-categories/${id}`, token, { method: 'DELETE' });
}

export async function fetchSharingSignals(token: string) {
  return (await apiFetchWithToken<Ok<SharingSignal[]>>(`${A}/sharing`, token)).data;
}

export async function fetchMemberPlayback(token: string, memberId: string) {
  return (await apiFetchWithToken<Ok<PlaybackLogEntry[]>>(`${A}/members/${memberId}/playback`, token)).data;
}

export async function pinComment(token: string, id: string, pinned: boolean) {
  await apiFetchWithToken(`/community/comments/${id}/pin`, token, { method: pinned ? 'POST' : 'DELETE' });
}

// ─────────────────────────────────────────
// Phase 4: notifications
// ─────────────────────────────────────────

export type NotificationKind =
  | 'new_post' | 'new_video' | 'announcement' | 'comment_reply' | 'admin_reply'
  | 'membership_activated' | 'expiring_soon' | 'expired' | 'custom';

export interface CommunityNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export interface NotificationPrefs {
  email: boolean;
  push: boolean;
  new_posts: boolean;
  announcements: boolean;
  replies: boolean;
  reminders: boolean;
  push_devices: number;
  email_available: boolean;
  push_available: boolean;
}

export type Audience = 'all' | 'active' | 'expiring' | 'expired' | 'pending' | 'non_members' | 'everyone';

export interface DeliveryStats {
  by_status: { channel: 'email' | 'push'; status: 'pending' | 'sent' | 'failed' | 'skipped'; n: number }[];
  recent_failures: { channel: string; error: string | null; attempts: number; created_at: string; title: string; email: string | null }[];
  email_available: boolean;
  push_available: boolean;
}

export async function fetchNotifications(token: string, before?: string) {
  const qs = new URLSearchParams({ limit: '20' });
  if (before) qs.set('before', before);
  return (await apiFetchWithToken<Ok<{ unread: number; items: CommunityNotification[] }>>(`/community/notifications?${qs}`, token)).data;
}

export async function fetchUnreadCount(token: string) {
  return (await apiFetchWithToken<Ok<{ unread: number }>>('/community/notifications/unread', token)).data.unread;
}

export async function markNotificationsRead(token: string, ids: string[] | 'all') {
  return (
    await apiFetchWithToken<Ok<{ unread: number }>>('/community/notifications/read', token, {
      method: 'POST',
      body: JSON.stringify(ids === 'all' ? { all: true } : { ids }),
    })
  ).data.unread;
}

export async function fetchNotificationPrefs(token: string) {
  return (await apiFetchWithToken<Ok<NotificationPrefs>>('/community/notification-prefs', token)).data;
}

export async function saveNotificationPrefs(token: string, prefs: Partial<NotificationPrefs>) {
  return (
    await apiFetchWithToken<Ok<NotificationPrefs>>('/community/notification-prefs', token, {
      method: 'PUT',
      body: JSON.stringify(prefs),
    })
  ).data;
}

export async function fetchPushKey() {
  return (await apiFetch<Ok<{ public_key: string | null }>>('/community/push/key')).data.public_key;
}

export async function savePushSubscription(token: string, sub: PushSubscriptionJSON) {
  await apiFetchWithToken('/community/push-subscriptions', token, {
    method: 'POST',
    body: JSON.stringify({ endpoint: sub.endpoint, keys: sub.keys }),
  });
}

export async function removePushSubscription(token: string, endpoint: string) {
  await apiFetchWithToken('/community/push-subscriptions', token, {
    method: 'DELETE',
    body: JSON.stringify({ endpoint }),
  });
}

export async function sendCustomNotification(token: string, input: { audience: Audience; title: string; body: string; link: string | null }) {
  return (
    await apiFetchWithToken<Ok<{ recipients: number }>>(`${A}/notifications`, token, {
      method: 'POST',
      body: JSON.stringify(input),
    })
  ).data;
}

export async function fetchDeliveryStats(token: string) {
  return (await apiFetchWithToken<Ok<DeliveryStats>>(`${A}/notifications/stats`, token)).data;
}

// ─────────────────────────────────────────
// Phase 5: analytics
// ─────────────────────────────────────────

export interface AnalyticsBucket {
  start: string; // YYYY-MM-DD, first day of the day or month
  new_members: number;
  payments: number;
  paying_members: number | null; // null for buckets that haven't started yet
  minutes_watched: number;
  active_members: number;
  revenue: Record<string, number>;
}

export interface CommunityAnalytics {
  range: { from: string; to: string; bucket: 'day' | 'month'; timezone: string };
  summary: {
    new_members: number;
    payments: number;
    renewal_payments: number;
    paying_at_start: number;
    paying_now: number;
    lapsed: number;
    revenue: { currency: string; amount: number }[];
    renewals_due: number;
    renewals_done: number;
    renewal_rate: number | null;
  };
  engagement: {
    views: number;
    likes: number;
    comments: number;
    plays: number;
    watchers: number;
    completions: number;
    minutes_watched: number;
    active_members: number;
  };
  series: AnalyticsBucket[];
  top_posts: { id: string; title: string; type: 'post' | 'announcement' | 'video'; publish_at: string; is_video: boolean; views: number; likes: number; comments: number }[];
  videos: { id: string; title: string; duration_seconds: number | null; publish_at: string; watchers: number; completed: number; avg_percent: number; minutes_in_range: number }[];
}

export async function fetchAnalytics(token: string, from: string, to: string) {
  const qs = new URLSearchParams({ from, to });
  return (await apiFetchWithToken<Ok<CommunityAnalytics>>(`${A}/analytics?${qs}`, token)).data;
}

// ─────────────────────────────────────────
// Calendar events
// ─────────────────────────────────────────

export type MeetingProvider = 'zoom' | 'meet' | 'teams' | 'other';

export interface CommunityEvent {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string;
  meeting_url: string;
  provider: MeetingProvider;
  host_name: string | null;
  status: 'scheduled' | 'cancelled';
  cancelled_at: string | null;
  can_edit: boolean;
}

export interface EventsPage {
  /** true for members without an active subscription: no events are sent. */
  locked: boolean;
  items: CommunityEvent[];
}

export interface EventInput {
  title: string;
  description: string;
  starts_at: string;
  ends_at: string;
  meeting_url: string;
  host_name: string | null;
  /** Email the members about it (new event, or a change of title, time or link). */
  notify: boolean;
}

export async function fetchEvents(token: string, from: Date, to: Date) {
  const qs = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() });
  return (await apiFetchWithToken<Ok<EventsPage>>(`/community/events?${qs}`, token)).data;
}

export async function fetchUpcomingEvents(token: string) {
  return (await apiFetchWithToken<Ok<EventsPage>>('/community/events/upcoming', token)).data;
}

export async function fetchEvent(token: string, id: string) {
  return (await apiFetchWithToken<Ok<CommunityEvent>>(`/community/events/${id}`, token)).data;
}

export async function saveEvent(token: string, input: EventInput, id?: string) {
  return (
    await apiFetchWithToken<Ok<CommunityEvent & { notified: boolean }>>(
      id ? `/admin/community/events/${id}` : '/admin/community/events',
      token,
      { method: id ? 'PUT' : 'POST', body: JSON.stringify(input) },
    )
  ).data;
}

export async function cancelEvent(token: string, id: string) {
  return (
    await apiFetchWithToken<Ok<CommunityEvent & { notified: boolean }>>(`/admin/community/events/${id}/cancel`, token, {
      method: 'POST',
    })
  ).data;
}

export async function deleteEvent(token: string, id: string) {
  await apiFetchWithToken<Ok<unknown>>(`/admin/community/events/${id}`, token, { method: 'DELETE' });
}
