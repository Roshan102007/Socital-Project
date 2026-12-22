import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { AuthPage } from './pages/AuthPage';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { StudentRoles } from './pages/student/StudentRoles';
import { StudentAssessment } from './pages/student/StudentAssessment';
import { StudentResults } from './pages/student/StudentResults';
import { StudentRoadmap } from './pages/student/StudentRoadmap';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminRoles } from './pages/admin/AdminRoles';
import { AdminResources } from './pages/admin/AdminResources';
import type { UserRole } from './types/pathpilot';

function RequireRole({ role, children }: { role: UserRole; children: ReactNode }) {
  const { currentUser } = useApp();
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  if (currentUser.role !== role) {
    return (
      <Navigate
        to={currentUser.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'}
        replace
      />
    );
  }
  return <>{children}</>;
}

function RootRedirect() {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={currentUser.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'}
      replace
    />
  );
}

function PublicOnlyAuth({ mode }: { mode: 'login' | 'register' }) {
  const { currentUser } = useApp();
  if (currentUser) {
    return (
      <Navigate
        to={currentUser.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'}
        replace
      />
    );
  }
  return <AuthPage mode={mode} />;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<PublicOnlyAuth mode="login" />} />
          <Route path="/register" element={<PublicOnlyAuth mode="register" />} />

          {/* Student Portal Routes */}
          <Route
            path="/student/dashboard"
            element={
              <RequireRole role="student">
                <StudentDashboard />
              </RequireRole>
            }
          />
          <Route
            path="/student/roles"
            element={
              <RequireRole role="student">
                <StudentRoles />
              </RequireRole>
            }
          />
          <Route
            path="/student/assessment/:roleId"
            element={
              <RequireRole role="student">
                <StudentAssessment />
              </RequireRole>
            }
          />
          <Route
            path="/student/results"
            element={
              <RequireRole role="student">
                <StudentResults />
              </RequireRole>
            }
          />
          <Route
            path="/student/roadmap"
            element={
              <RequireRole role="student">
                <StudentRoadmap />
              </RequireRole>
            }
          />

          {/* Admin / Faculty Portal Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <RequireRole role="admin">
                <AdminDashboard />
              </RequireRole>
            }
          />
          <Route
            path="/admin/roles"
            element={
              <RequireRole role="admin">
                <AdminRoles />
              </RequireRole>
            }
          />
          <Route
            path="/admin/resources"
            element={
              <RequireRole role="admin">
                <AdminResources />
              </RequireRole>
            }
          />

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
