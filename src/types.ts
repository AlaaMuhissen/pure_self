import type { ReactNode } from "react";

export type ContentType = "video" | "book" | "article" | "session";

export type MeetingType = "zoom" | "in_person";

export type AdminContentFull = AdminContentRow & {
  details?: Partial<
    ContentVideoDetails &
      ContentBookDetails &
      ContentArticleDetails &
      ContentSessionDetails
  > | null;
};

// export type AdminContentFormState = {
//   type: ContentType;
//   title?: string;
//   description?: string;
//   image_url?: string;
//   price?: number | null;
//   currency?: string | null;
//   is_free?: boolean;
//   is_published?: boolean;
//   preview_body?: string | null;
//   content_body?: string | null;

//   video_url?: string;
//   video_seconds?: number | null;
//   provider?: string | null;

//   source_url?: string | null;
//   reading_minutes?: number | null;
//   author?: string | null;

//   therapist_id?: string | null;
//   session_minutes?: number | null;
//   meeting_type?: MeetingType | null;
// };
export type AppProvidersProps = {
  children: ReactNode;
};


export type ContentMeta  = { id: string; title: string; type: string; image_url: string | null };


export type PatientReportRow = {
  id: string;
  patient_id: string;
  specialist_id: string;
  specialist_name: string;
  specialist_email: string;
  specialist_image: string | null;
  report_date: string;
  recommendations: string | null;
  created_at: string;
};

export type PatientProfileRow = {
  user_id: string;
  notes: string | null;
  default_session_link: string | null;
  specialist_id?: string | null;
};
export type ContinueItem = {
  content_id: string;
  status: 'not_started' | 'in_progress' | 'completed';
  progress_percent: number;
  last_position_seconds: number | null;
  last_reading_location: string | null;
  updated_at: string;
  type: string;
  title: string;
  description?: string | null;
  image_url?: string | null;
  is_free?: boolean;
  is_published?: boolean;
};

export type ProgressCardItem = {
  id: string;
  title: string;
  type: ContinueItem["type"];
  image_url: string;
};

/* ─── Types ─── */
export type SpecialistProfile = {
  user_id: string;
  available: boolean;
  bio: string | null;
  tags: string[];
  hourly_price: number | null;
};

export type WhyCard = {
  id: string;
  icon: string;
  title: string;
  description: string;
  sort_order: number;
};

export type SavePayload = {
  available: boolean;
  bio: string | null;
  tags: string[];
  hourly_price: number | null;
};

export type SpecialistRow = {
  user_id: string;
  available: boolean;
  bio: string | null;
  tags: string[] | null;
  hourly_price: number | string;
  name: string | null;
  email: string | null;
  profile_image: string | null;
  palette_id: string | null;
};
export type ContentDetailResponse = {
  success?: boolean;
  access?: boolean;
  item: ContentItem;
  details?: ContentDetails;
};
/* ─── Rating data per content item ─── */
export type RatingSummary = { avg_rating: number | null; review_count: number };
/* ─── Review types ─── */
export type Review = {
  id: string;
  user_id: string;
  internal_user_id: string | null;
  display_name: string | null;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
};
export type ReviewStats = { avg_rating: number | null; review_count: number };




export type ExistingBooking = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  source: "booking" | "block";
};

export type BookingResponse = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  specialist_id: string;
};
/* ─── Types ─── */
export type ReviewItem = {
  id: string;
  content_id: string;
  content_title: string;
  content_type: string;
  user_id: string;
  internal_user_id: string | null;
  display_name: string | null;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
};

export type ContentStat = {
  content_id: string;
  content_title: string;
  content_type: string;
  avg_rating: number;
  review_count: number;
  five: number; four: number; three: number; two: number; one: number;
};

export type BlockItem = {
  id: string;
  specialist_id: string;
  starts_at: string;
  ends_at: string;
  block_type: "manual" | "holiday";
  note: string | null;
  created_at: string;
};

export type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed";

export type SpecialistBookingRow = {
  id: string;
  user_id: string;
  user_name?: string | null;
  user_image?: string | null;
  starts_at: string;
  ends_at: string;
  status: BookingStatus;
  created_at: string;
};


export type PatientRow = {
  patient_id: string;
  name: string;
  email: string;
  profile_image: string | null;
  reports_count?: number;
  next_session?: string | null;
};

export type ReportRow = {
  id: string;
  patient_id: string;
  specialist_id: string;
  booking_id: string | null;
  report_date: string;
  summary: string | null;
  recommendations: string | null;
  created_at: string;
};
export type ReviewsResponse = {
  reviews: Omit<ReviewItem, "content_title" | "content_type">[];
  stats: { avg_rating: number | null; review_count: number };
};

export type Quote = { id: number; quote_text: string; author: string; updated_at: string };

export type Role = "user" | "admin" | "specialist";

export type AppUser = {
  id: string;
  clerk_user_id: string;
  email?: string | null;
  username?: string | null;
  name: string | null;
  role?: Role;
  subscription_active?: boolean;
  theme?: string | null;
  profile_image?: string | null;
  created_at?: string;
};

export type UserRow = {
  id: string;
  name: string;
  username: string;
  email: string;
  profile_image: string | null;
  subscription_active: boolean;
  role: string;
  created_at: string;
};


export type BookingSlot = {
  id: string;
  time: string;
  startHour: number;
  startMin: number;
  isAvailable: boolean;
};


export type UpdateMePayload = {
  name?: string;
  username?: string;
  email?: string;
  palette_id?: string;
  profile_image?: string | null;
};

export interface ColorPalette {
  id: string;
  name: string;
  primary: string; // hex
  secondary: string; // hex
  accent: string; // hex
}



export type Therapist =  {
  id: string;
  name: string;
  specialty: string;
  bio: string;
  rating: number;
  imageUrl: string;
  sessionPrice: number;
}

export interface TrustItem {
  id: string;
  icon: string;
  title: string;
  description: string;
  sort_order: number;
}

export interface SessionReport {
  id: string;
  date: string;
  summary: string;
  recommendations: string;
}

export interface PatientRecord {
  id: string;
  name: string;
  email: string;
  lastSession: string;
  nextSession: string;
  notes: string;
  sessionLink: string;
  reports: SessionReport[];
}

export interface FeatureItem {
  id: string;
  icon: string;
  title: string;
  description: string;
  sort_order: number;
}

export interface ContentItem {
  id: string;
  type: ContentType;

  title: string;
  description: string | null;

  image_url: string | null;

  price: number | null;        // numeric in DB (can be null)
  currency: string;            // default 'dollar'
  is_free: boolean;            // default false

  preview_body: string | null; // free preview
  content_body: string | null; // subscriber full content

  is_published: boolean;       // default true
  created_at: string;          // timestamptz
}

export interface ContentVideoDetails {
  content_id: string;
  video_url: string;
  video_seconds: number | null;
  provider: string | null;
}

export interface ContentBookDetails {
  content_id: string;
  pdf_url: string | null;
  pages: number | null;
  isbn: string | null;
}

export interface ContentArticleDetails {
  content_id: string;
  source_url: string | null;
  reading_minutes: number | null;
}

export interface ContentSessionDetails {
  content_id: string;
  therapist_id: string | null;
  session_minutes: number | null;
  meeting_type: "zoom" | "in_person" | null;
}

export type ContentDetails =
  | ContentVideoDetails
  | ContentBookDetails
  | ContentArticleDetails
  | ContentSessionDetails
  | null;

export type ContentWithDetails = {
  item: ContentItem;
  details: ContentDetails;
};




export type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
};

export type AdminContentRow = {
  id: string;
  type: ContentType;
  title: string;
  description?: string | null;
  image_url?: string | null;
  price?: number | null;
  currency?: string | null;
  is_free: boolean;
  preview_body?: string | null;
  content_body?: string | null;
  is_published: boolean;
  created_at: string;
};

export type ContentRow = {
  id: string;
  title: string;
  type: ContentType;
  price?: number | string | null;
  is_free?: boolean;
};

export type UserAccessRow = {
  content_id: string;
};

export type AdminPayload = {
  type?: ContentType;
  title?: string;
  description?: string;
  image_url?: string | null;
  price?: number | null;
  currency?: string;
  is_free?: boolean;
  is_published?: boolean;
  preview_body?: string | null;
  content_body?: string | null;

  video_url?: string;
  video_seconds?: number | null;
  provider?: string | null;

  source_url?: string | null;
  reading_minutes?: number | null;
  author?: string | null;

  // book fields
  pdf_url?: string | null;
  pages?: number | null;
  isbn?: string | null;

  therapist_id?: string | null;
  session_minutes?: number;
  meeting_type?: "zoom" | "in_person" | null;
};


export type VideoDetails = {
  content_id: string;
  video_url: string;
  video_seconds: number | null;
  provider: string | null;
};

export type BookDetails = {
  content_id: string;
  pdf_url: string | null;
  pages: number | null;
  isbn: string | null;
};

export type ArticleDetails = {
  content_id: string;
  source_url: string | null;
  reading_minutes: number | null;
};

export type SessionDetails = {
  content_id: string;
  therapist_id: string | null;
  session_minutes: number | null;
  meeting_type: "zoom" | "in_person" | null;
};


export type ContentListParams = {
  type?: ContentType;
  published?: boolean;
  freeOnly?: boolean;
  q?: string;
  limit?: number;
  offset?: number;
};
