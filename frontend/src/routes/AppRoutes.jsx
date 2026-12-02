import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import DevVerificationPage from '../pages/DevVerificationPage';
import LoginPage from '../pages/LoginPage';
import SignupPage from '../pages/SignupPage';
import AdminLoginPage from '../pages/AdminLoginPage';
import ProtectedRoute from '../components/ProtectedRoute';
import AdminDashboardShell from '../pages/AdminDashboardShell';
import ContestsPage from '../pages/admin/ContestsPage';
import ContestDetailPage from '../pages/admin/ContestDetailPage';
import EventsPage from '../pages/admin/EventsPage';
import ChallengesPage from '../pages/admin/ChallengesPage';
import ParticipantsPage from '../pages/admin/ParticipantsPage';
import SettingsPage from '../pages/admin/SettingsPage';
import AttemptsPage from '../pages/admin/AttemptsPage';
import ResultsPage from '../pages/admin/ResultsPage';
import ParticipantDashboardShell from '../pages/ParticipantDashboardShell';
import ContestWorkspacePage from '../pages/participant/ContestWorkspacePage';
import ContestResultPage from '../pages/participant/ContestResultPage';
import ChallengePage from '../pages/participant/ChallengePage';
import HeroPage from '../pages/HeroPage';
import ROLES from '../constants/roles';

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/dev" element={<DevVerificationPage />} />

      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />

      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <AdminDashboardShell />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/contests"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <ContestsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/contests/:contestId"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <ContestDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <EventsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events/:eventId/challenges"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <ChallengesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/participants"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <ParticipantsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <SettingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/attempts"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <AttemptsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/results"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <ResultsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/participant/dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARTICIPANT]}>
            <ParticipantDashboardShell />
          </ProtectedRoute>
        }
      />
      <Route
        path="/participant/contests/:contestId/workspace"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARTICIPANT]}>
            <ContestWorkspacePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/participant/contests/:contestId/result"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARTICIPANT]}>
            <ContestResultPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/participant/events/:eventId/challenges"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARTICIPANT]}>
            <ChallengePage />
          </ProtectedRoute>
        }
      />

      <Route path="/" element={<HeroPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
