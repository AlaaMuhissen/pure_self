import { AuthenticateWithRedirectCallback } from "@clerk/clerk-react";
import { Route, Routes } from "react-router-dom";
import HomePage from "../../pages/HomePage";
import AuthPage from "../../pages/AuthPage";
import SpecialistSessionsPage from "../../pages/Specialistsessionspage";    
import MyBookingsPage from "../../pages/Mybookingspage";
import BookingPage from "../../pages/Bookingpage";
import MainLayout from "../layout/MainLayout";
import ContentDetailPage from "../../pages/Contentdetailpage";
import ProfilePage from "../../pages/Profilepage";
import LandingPage from "../../pages/LandingPage";
import SpecialistDashboard from "../../pages/Specialistdashboard";
import AdminDashboard from "../../pages/Admindashboard";
import PrivateSectionPage from "../../pages/Privatesectionpage";
import PatientReportsPage from "../../pages/Patientreportspage";
import MyJourneyPage from "../../pages/Myjourneypage";
import EditProfilePage from "../../pages/Editprofilepage";
import SpecialistReportsTabPage from "../../pages/Specialistreportstabpage";
import SpecialistSchedulePage from "../../pages/Specialistschedulepage";
import AdminUsersPage from "../../pages/AdminUsersPage";
import ContentReviewsPage from "../../pages/Contentreviewspage";
import AdminReviewsPage from "../../pages/Adminreviewspage";
import SpecialistProfilePage from "../../pages/Specialistprofilepage";
import AdminLandingPage from "../../pages/AdminLandingPage";

export function AppRouter() {
  return (
    <Routes>
      <Route path="/sso-callback" element={<AuthenticateWithRedirectCallback />} />

      <Route element={<MainLayout/>}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/content/:id" element={<ContentDetailPage />} />
        <Route path="/content/:id/reviews" element={<ContentReviewsPage />} />
        <Route path="/specialist" element={<SpecialistDashboard />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/users" element={<AdminUsersPage />} />
        <Route path="/admin/landing" element={<AdminLandingPage />} />
        <Route path="/admin/reviews" element={<AdminReviewsPage />} />
        <Route path="/private-section" element={<PrivateSectionPage />} />
        <Route path="/my-reports" element={<PatientReportsPage />} />
        <Route path="/my-bookings" element={<MyBookingsPage />} />
        <Route path="/booking" element={<BookingPage />} />
        <Route path="/booking/:therapistId" element={<BookingPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/specialist/sessions" element={<SpecialistSessionsPage />} />
        <Route path="/my-journey" element={<MyJourneyPage />} />
        <Route path="/edit-profile" element={<EditProfilePage />} />
        <Route path="/specialist/reports" element={<SpecialistReportsTabPage />} />
        <Route path="/specialist/profile" element={<SpecialistProfilePage />} />
        <Route path="/specialist/schedule" element={<SpecialistSchedulePage />} />
        <Route path="/specialist-dashboard" element={<SpecialistDashboard />} />
        
        <Route path="/auth" element={<AuthPage />} />
        <Route path="*" element={<h1>صفحة غير موجودة</h1>} />
      </Route>

      {/* no navbar here */}
    </Routes>
  )
}