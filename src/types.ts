/**
 * types.ts — src/
 *
 * Single source of truth for all shared TypeScript types.
 *
 * Sections:
 *   1.  Primitives & enums
 *   2.  User & session
 *   3.  Content (items + type-specific details)
 *   4.  Reviews & ratings
 *   5.  Bookings & scheduling
 *   6.  Specialist
 *   7.  Admin
 *   8.  User journey & progress
 *   9.  API helpers
 */

import type { ReactNode } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// 1. Primitives & enums
// ─────────────────────────────────────────────────────────────────────────────

export type ContentType  = 'video' | 'book' | 'article' | 'session';
export type MeetingType  = 'zoom'  | 'in_person';
export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';
export type Role          = 'user'    | 'admin'     | 'specialist';

// ─────────────────────────────────────────────────────────────────────────────
// 2. User & session
// ─────────────────────────────────────────────────────────────────────────────

export type AppUser = {
  id:                  string;
  clerk_user_id:       string;
  email?:              string | null;
  username?:           string | null;
  name:                string | null;
  role?:               Role;
  subscription_active?: boolean;
  theme?:              string | null;
  profile_image?:      string | null;
  created_at?:         string;
};

export type UserRow = {
  id:                  string;
  name:                string;
  username:            string;
  email:               string;
  profile_image:       string | null;
  subscription_active: boolean;
  role:                string;
  created_at:          string;
};

export type UpdateMePayload = {
  name?:          string;
  username?:      string;
  email?:         string;
  profile_image?: string | null;
};

export type AppProvidersProps = { children: ReactNode };

// ─────────────────────────────────────────────────────────────────────────────
// 3. Content
// ─────────────────────────────────────────────────────────────────────────────

export type ContentItem = {
  id:           string;
  type:         ContentType;
  title:        string;
  description:  string | null;
  image_url:    string | null;
  price:        number | null;
  currency:     string;
  is_free:      boolean;
  preview_body: string | null;
  content_body: string | null;
  is_published: boolean;
  created_at:   string;
};

/** Lightweight reference — used in lists, breadcrumbs, etc. */
export type ContentMeta = {
  id:        string;
  title:     string;
  type:      string;
  image_url: string | null;
};

// Type-specific detail rows (one canonical definition each)

export type ContentVideoDetails = {
  content_id:    string;
  video_url:     string;
  video_seconds: number | null;
  provider:      string | null;
};

export type ContentBookDetails = {
  content_id: string;
  pdf_url:    string | null;
  pages:      number | null;
  isbn:       string | null;
};

export type ContentArticleDetails = {
  content_id:      string;
  source_url:      string | null;
  reading_minutes: number | null;
  author:          string | null;
  pdf_url:         string | null;
};

export type ContentSessionDetails = {
  content_id:      string;
  therapist_id:    string | null;
  session_minutes: number | null;
  meeting_type:    MeetingType | null;
};

export type ContentDetails =
  | ContentVideoDetails
  | ContentBookDetails
  | ContentArticleDetails
  | ContentSessionDetails
  | null;


// ─── Short aliases — used in contentApi.ts and detail hooks ──────────────────
// These mirror the Content*Details types above. Both names are exported so
// existing imports don't need to change.

export type VideoDetails   = ContentVideoDetails;
export type BookDetails    = ContentBookDetails;
export type ArticleDetails = ContentArticleDetails;
export type SessionDetails = ContentSessionDetails;

/** @deprecated Use ContentDetails instead */
export type ContentWithDetails = {
  item:    ContentItem;
  details: ContentDetails;
};

export type ContentListParams = {
  type?:      ContentType;
  published?: boolean;
  freeOnly?:  boolean;
  q?:         string;
  limit?:     number;
  offset?:    number;
};

export type ContentDetailResponse = {
  success?: boolean;
  access?:  boolean;
  item:     ContentItem;
  details?: ContentDetails;
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. Reviews & ratings
// ─────────────────────────────────────────────────────────────────────────────

/** Summary returned from GET /content/:id/reviews */
export type RatingSummary = {
  avg_rating:   number | null;
  review_count: number;
};


/** @deprecated Use RatingSummary instead — identical shape */
export type ReviewStats = RatingSummary;

export type Review = {
  id:               string;
  user_id:          string;
  internal_user_id: string | null;
  display_name:     string | null;
  rating:           number;
  comment:          string | null;
  created_at:       string;
  updated_at:       string;
};

export type ReviewsResponse = {
  reviews: Omit<ReviewItem, 'content_title' | 'content_type'>[];
  stats:   RatingSummary;
};

// ─────────────────────────────────────────────────────────────────────────────
// 5. Bookings & scheduling
// ─────────────────────────────────────────────────────────────────────────────

export type BookingSlot = {
  id:          string;
  time:        string;
  startHour:   number;
  startMin:    number;
  isAvailable: boolean;
};

export type ExistingBooking = {
  id:        string;
  starts_at: string;
  ends_at:   string;
  status:    string;
  source:    'booking' | 'block';
};

export type BookingResponse = {
  id:            string;
  starts_at:     string;
  ends_at:       string;
  status:        string;
  specialist_id: string;
};

export type BlockItem = {
  id:            string;
  specialist_id: string;
  starts_at:     string;
  ends_at:       string;
  block_type:    'manual' | 'holiday';
  note:          string | null;
  created_at:    string;
};

// ─────────────────────────────────────────────────────────────────────────────
// 6. Specialist
// ─────────────────────────────────────────────────────────────────────────────

export type SpecialistProfile = {
  user_id:      string;
  available:    boolean;
  bio:          string | null;
  tags:         string[];
  hourly_price: number | null;
};

export type SpecialistRow = {
  user_id:       string;
  available:     boolean;
  bio:           string | null;
  tags:          string[] | null;
  hourly_price:  number | null;
  name:          string | null;
  email:         string | null;
  profile_image: string | null;
};

export type SavePayload = {
  available:    boolean;
  bio:          string | null;
  tags:         string[];
  hourly_price: number | null;
};

export type WhyCard = {
  id:          string;
  icon:        string;
  title:       string;
  description: string;
  sort_order:  number;
};

export type SpecialistBookingRow = {
  id:         string;
  user_id:    string;
  user_name?: string | null;
  user_image?: string | null;
  starts_at:  string;
  ends_at:    string;
  status:     BookingStatus;
  created_at: string;
};

export type PatientRow = {
  patient_id:    string;
  name:          string;
  email:         string;
  profile_image: string | null;
  reports_count?: number;
  next_session?:  string | null;
};

export type ReportRow = {
  id:              string;
  patient_id:      string;
  specialist_id:   string;
  booking_id:      string | null;
  report_date:     string;
  summary:         string | null;
  recommendations: string | null;
  created_at:      string;
};

export type PatientReportRow = {
  id:               string;
  patient_id:       string;
  specialist_id:    string;
  specialist_name:  string;
  specialist_email: string;
  specialist_image: string | null;
  report_date:      string;
  recommendations:  string | null;
  created_at:       string;
};

export type PatientProfileRow = {
  user_id:              string;
  notes:                string | null;
  default_session_link: string | null;
  specialist_id?:       string | null;
};

// ─────────────────────────────────────────────────────────────────────────────
// 7. Admin
// ─────────────────────────────────────────────────────────────────────────────

/** Single row returned from GET /admin/users/:id/content-access */
export type UserAccessRow = {
  content_id: string;
};

/** Lightweight projection used in admin user access panels. */
export type ContentRow = {
  id:       string;
  title:    string;
  type:     ContentType;
  price?:   number | null;
  is_free?: boolean;
};

export type AdminContentRow = {
  id:           string;
  type:         ContentType;
  title:        string;
  description?: string | null;
  image_url?:   string | null;
  price?:       number | null;
  currency?:    string | null;
  is_free:      boolean;
  is_published: boolean;
  created_at:   string;
};

export type AdminContentFull = AdminContentRow & {
  preview_body?: string | null;
  content_body?: string | null;
  details?:      Partial<
    ContentVideoDetails &
    ContentBookDetails  &
    ContentArticleDetails &
    ContentSessionDetails
  > | null;
};

export type AdminPayload = {
  type?:            ContentType;
  title?:           string;
  description?:     string;
  image_url?:       string | null;
  price?:           number | null;
  currency?:        string;
  is_free?:         boolean;
  is_published?:    boolean;
  preview_body?:    string | null;
  content_body?:    string | null;
  // Video
  video_url?:       string;
  video_seconds?:   number | null;
  provider?:        string | null;
  // Article
  source_url?:      string | null;
  reading_minutes?: number | null;
  author?:          string | null;
  // Book
  pdf_url?:         string | null;
  pages?:           number | null;
  isbn?:            string | null;
  // Session
  therapist_id?:    string | null;
  session_minutes?: number;
  meeting_type?:    MeetingType | null;
};

export type ReviewItem = {
  id:               string;
  content_id:       string;
  content_title:    string;
  content_type:     string;
  user_id:          string;
  internal_user_id: string | null;
  display_name:     string | null;
  rating:           number;
  comment:          string | null;
  created_at:       string;
  updated_at:       string;
};

export type ContentStat = {
  content_id:    string;
  content_title: string;
  content_type:  string;
  avg_rating:    number;
  review_count:  number;
  five:  number;
  four:  number;
  three: number;
  two:   number;
  one:   number;
};

export type Quote = {
  id:         number;
  quote_text: string;
  author:     string;
  updated_at: string;
};

// ─────────────────────────────────────────────────────────────────────────────
// 8. User journey & progress
// ─────────────────────────────────────────────────────────────────────────────

export type ContinueItem = {
  content_id:            string;
  status:                'not_started' | 'in_progress' | 'completed';
  progress_percent:      number;
  last_position_seconds: number | null;
  last_reading_location: string | null;
  updated_at:            string;
  type:                  string;
  title:                 string;
  description?:          string | null;
  image_url?:            string | null;
  is_free?:              boolean;
  is_published?:         boolean;
};

export type ProgressCardItem = {
  id:        string;
  title:     string;
  type:      ContinueItem['type'];
  image_url: string;
};

// ─────────────────────────────────────────────────────────────────────────────
// 9. API helpers
// ─────────────────────────────────────────────────────────────────────────────


export type FeatureItem = {
  id:          string;
  icon:        string;
  title:       string;
  description: string;
  sort_order:  number;
};

export type TrustItem = {
  id:          string;
  icon:        string;
  title:       string;
  description: string;
  sort_order:  number;
};

export type ApiResponse<T> = {
  success: boolean;
  data?:   T;
  error?:  string;
};