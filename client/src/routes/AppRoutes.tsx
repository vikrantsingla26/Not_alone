import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from '../components/layout/Layout.js';
import { LandingPage } from '../features/landing/LandingPage.js';
import { LoginPage } from '../features/auth/LoginPage.js';
import { OnboardingPage } from '../features/onboarding/OnboardingPage.js';
import { DashboardPage } from '../features/dashboard/DashboardPage.js';
import { EventsDiscoveryPage } from '../features/events/EventsDiscoveryPage.js';
import { EventDetailsPage } from '../features/events/EventDetailsPage.js';
import { CreateEventPage } from '../features/events/CreateEventPage.js';
import { CommunitiesPage } from '../features/communities/CommunitiesPage.js';
import { DiscoverPage } from '../features/discover/DiscoverPage.js';
import { AboutPage } from '../features/about/AboutPage.js';
import { ContactPage } from '../features/contact/ContactPage.js';
import { NearbyPage } from '../features/nearby/NearbyPage.js';
import { MessagesPage } from '../features/messages/MessagesPage.js';
import { UserProfilePage } from '../features/profile/UserProfilePage.js';
import { AdminDashboardPage } from '../features/admin/AdminDashboardPage.js';
import { PrivacyPage } from '../features/legal/PrivacyPage.js';
import { TermsPage } from '../features/legal/TermsPage.js';
import { CommunityGuidelinesPage } from '../features/legal/CommunityGuidelinesPage.js';
import { ProtectedRoute, AdminRoute, PublicOnlyRoute } from './ProtectedRoute.js';

export const AppRoutes: React.FC = () => {
  return (
    <Layout>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/discover" element={<DiscoverPage />} />
        <Route path="/events" element={<EventsDiscoveryPage />} />
        <Route path="/events/:id" element={<EventDetailsPage />} />
        <Route path="/communities" element={<CommunitiesPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/community-guidelines" element={<CommunityGuidelinesPage />} />

        {/* Public Only (e.g. login) */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        {/* Protected before onboarding completed */}
        <Route element={<ProtectedRoute requireOnboarding={false} />}>
          <Route path="/onboarding" element={<OnboardingPage />} />
        </Route>

        {/* Protected after onboarding */}
        <Route element={<ProtectedRoute requireOnboarding={true} />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/nearby" element={<NearbyPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/profile/:id" element={<UserProfilePage />} />
          <Route path="/events/create" element={<CreateEventPage />} />
          <Route path="/connections" element={<Navigate to="/dashboard" replace />} />
          <Route path="/notifications" element={<Navigate to="/dashboard" replace />} />
          <Route path="/settings" element={<Navigate to="/dashboard" replace />} />
        </Route>

        {/* Admin Only */}
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
        </Route>

        {/* Fallback to Home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
};

export default AppRoutes;
