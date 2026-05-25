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



export interface Therapist {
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


export interface BookingSlot {
  id: string;
  time: string;
  isAvailable: boolean;
}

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
