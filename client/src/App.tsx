import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { RecruiterRoute, ApplicantRoute } from './components/auth/ProtectedRoutes';
import { LandingPage } from './pages/LandingPage';
import { PricingPage } from './pages/PricingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { RecruiterLayout } from './layouts/RecruiterLayout';
import { ApplicantLayout } from './layouts/ApplicantLayout';
import { RecruiterOverviewPage } from './pages/recruiter/RecruiterOverviewPage';
import { RecruiterJobsPage } from './pages/recruiter/RecruiterJobsPage';
import { RecruiterApplicationsPage } from './pages/recruiter/RecruiterApplicationsPage';
import { RecruiterAiScreeningPage } from './pages/recruiter/RecruiterAiScreeningPage';
import { RecruiterCandidatesPage } from './pages/recruiter/RecruiterCandidatesPage';
import { RecruiterPipelinePage } from './pages/recruiter/RecruiterPipelinePage';
import { RecruiterInterviewsPage } from './pages/recruiter/RecruiterInterviewsPage';
import { RecruiterAnalyticsPage } from './pages/recruiter/RecruiterAnalyticsPage';
import { RecruiterModuleShell } from './pages/recruiter/RecruiterModuleShell';
import { ApplicantDashboardPage } from './pages/applicant/ApplicantDashboardPage';
import { MyApplicationsPage } from './pages/applicant/MyApplicationsPage';
import { ApplicantProfilePage } from './pages/applicant/ApplicantProfilePage';
import { ApplicantNotificationsPage } from './pages/applicant/ApplicantNotificationsPage';
import { ApplicantModuleShell } from './pages/applicant/ApplicantModuleShell';
import { PublicJobPage } from './pages/public/PublicJobPage';

export function App() {
  return (
    <ErrorBoundary fallbackTitle="Application error">
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
          <Routes>
            {/* Public Authentication, Landing & Job Detail Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/dashboard" element={<Navigate to="/recruiter/overview" replace />} />
            <Route path="/jobs/:jobSlug" element={<PublicJobPage />} />

            {/* Recruiter Workspace Routes (10 Modules - Protected by RecruiterRoute) */}
            <Route
              path="/recruiter"
              element={
                <RecruiterRoute>
                  <RecruiterLayout />
                </RecruiterRoute>
              }
            >
              <Route index element={<Navigate to="/recruiter/overview" replace />} />
              <Route path="overview" element={<RecruiterOverviewPage />} />
              <Route path="jobs" element={<RecruiterJobsPage />} />
              <Route path="candidates" element={<RecruiterCandidatesPage />} />
              <Route path="applications" element={<RecruiterApplicationsPage />} />
              <Route path="ai-screening" element={<RecruiterAiScreeningPage />} />
              <Route path="pipeline" element={<RecruiterPipelinePage />} />
              <Route path="interviews" element={<RecruiterInterviewsPage />} />
              <Route path="analytics" element={<RecruiterAnalyticsPage />} />
              <Route path="team" element={<RecruiterModuleShell moduleKey="team" />} />
              <Route path="settings" element={<RecruiterModuleShell moduleKey="settings" />} />
            </Route>

            {/* Applicant Portal Routes (6 Modules - Protected by ApplicantRoute) */}
            <Route
              path="/applicant"
              element={
                <ApplicantRoute>
                  <ApplicantLayout />
                </ApplicantRoute>
              }
            >
              <Route index element={<Navigate to="/applicant/dashboard" replace />} />
              <Route path="dashboard" element={<ApplicantDashboardPage />} />
              <Route path="jobs" element={<ApplicantModuleShell moduleKey="jobs" />} />
              <Route path="applications" element={<MyApplicationsPage />} />
              <Route path="profile" element={<ApplicantProfilePage />} />
              <Route path="notifications" element={<ApplicantNotificationsPage />} />
              <Route path="settings" element={<ApplicantModuleShell moduleKey="settings" />} />
            </Route>

            {/* Fallback to Home */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
