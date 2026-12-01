import { AuthenticateWithRedirectCallback } from "@clerk/clerk-react";
import { Route, Routes } from "react-router-dom";
import { lazy, Suspense } from "react";
import MainLayout from "../layout/MainLayout";

// ── Public ──────────────────────────────────────────────────────────
import LandingPage        from "../../features/public/landing/LandingPage";
import AuthPage           from "../../features/public/auth/AuthPage";
import HomePage           from "../../features/public/home/HomePage";
import BookingPage        from "../../features/public/booking/BookingPage";
import PrivateSectionPage from "../../features/public/private-section/PrivateSectionPage";

// ── Content ─────────────────────────────────────────────────────────
import ContentDetailPage  from "../../features/content/detail/ContentDetailPage";
import ContentReviewsPage from "../../features/content/reviews/ContentReviewsPage";

// ── User ────────────────────────────────────────────────────────────
import ProfilePage        from "../../features/user/profile/ProfilePage";
import EditProfilePage    from "../../features/user/edit-profile/EditProfilePage";
import MyJourneyPage      from "../../features/user/my-journey/MyJourneyPage";
import PatientReportsPage from "../../features/user/patient-reports/PatientReportsPage";
import MyBookingsPage from "../../features/user/my-bookings/MyBookingsPage";

// ── Admin ────────────────────────────────────────────────────────────
import AdminDashboard     from "../../features/admin/dashboard/AdminDashboard";
import AdminLandingPage   from "../../features/admin/landing/AdminLanding";
import AdminUsersPage     from "../../features/admin/users/AdminUsers";
import AdminReviewsPage   from "../../features/admin/reviews/AdminReviews";
// Loaded on demand: it carries the rich text editor, which members never need
const AdminCommunityPage = lazy(() => import("../../features/admin/community/AdminCommunity"));

// ── Community ───────────────────────────────────────────────────────
import CommunityPage      from "../../features/community/page/CommunityPage";
import CommunityPostPage  from "../../features/community/post/PostPage";
import CommunityVideoPage from "../../features/community/videos/VideoPage";
import CommunityNotificationsPage from "../../features/community/notifications/NotificationsPage";

// ── Specialist ───────────────────────────────────────────────────────
import SpecialistDashboard      from "../../features/specialist/dashboard/SpecialistDashboard";
import SpecialistSessionsPage   from "../../features/specialist/sessions/SpecialistSessionsPage";
import SpecialistReportsTabPage from "../../features/specialist/reportsTab/SpecialistReportsTabPage";
import SpecialistProfilePage    from "../../features/specialist/profile/SpecialistProfilePage";
import SpecialistSchedulePage   from "../../features/specialist/schedule/SpecialistSchedulePage";

export function AppRouter() {
  return (
    <Routes>
      <Route path="/sso-callback" element={<AuthenticateWithRedirectCallback />} />

      <Route element={<MainLayout />}>

        {/* ── Public ── */}
        <Route path="/"               element={<LandingPage />} />
        <Route path="/auth"           element={<AuthPage />} />
        <Route path="/home"           element={<HomePage />} />
        <Route path="/private-section" element={<PrivateSectionPage />} />
        <Route path="/booking"        element={<BookingPage />} />
        <Route path="/booking/:therapistId" element={<BookingPage />} />

        {/* /my-bookings: reuses BookingPage until a dedicated list page exists */}
        <Route path="/my-bookings"    element={<MyBookingsPage />} />

        {/* ── Community ── */}
        <Route path="/community"      element={<CommunityPage />} />
        <Route path="/community/posts/:id" element={<CommunityPostPage />} />
        <Route path="/community/videos/:id" element={<CommunityVideoPage />} />
        <Route path="/community/notifications" element={<CommunityNotificationsPage />} />

        {/* ── Content ── */}
        <Route path="/content/:id"          element={<ContentDetailPage />} />
        <Route path="/content/:id/reviews"  element={<ContentReviewsPage />} />

        {/* ── User ── */}
        <Route path="/profile"        element={<ProfilePage />} />
        <Route path="/edit-profile"   element={<EditProfilePage />} />
        <Route path="/my-journey"     element={<MyJourneyPage />} />
        <Route path="/my-reports"     element={<PatientReportsPage />} />

        {/* ── Admin ── */}
        <Route path="/admin"          element={<AdminDashboard />} />
        <Route path="/admin/landing"  element={<AdminLandingPage />} />
        <Route path="/admin/users"    element={<AdminUsersPage />} />
        <Route path="/admin/reviews"  element={<AdminReviewsPage />} />
        <Route path="/admin/community" element={<Suspense fallback={null}><AdminCommunityPage /></Suspense>} />
        <Route path="/specialist/community" element={<Suspense fallback={null}><AdminCommunityPage /></Suspense>} />

        {/* ── Specialist ── */}
        <Route path="/specialist"              element={<SpecialistDashboard />} />
        <Route path="/specialist-dashboard"    element={<SpecialistDashboard />} />
        <Route path="/specialist/sessions"     element={<SpecialistSessionsPage />} />
        <Route path="/specialist/reports"      element={<SpecialistReportsTabPage />} />
        <Route path="/specialist/profile"      element={<SpecialistProfilePage />} />
        <Route path="/specialist/schedule"     element={<SpecialistSchedulePage />} />

        {/* ── Fallback ── */}
        <Route path="*" element={<h1>صفحة غير موجودة</h1>} />

      </Route>
    </Routes>
  );
}