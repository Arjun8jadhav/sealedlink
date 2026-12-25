import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { AdminAuthPage } from '@/pages/admin/AdminAuthPage';
import { DashboardPage } from '@/pages/admin/DashboardPage';
import { FormBuilderPage } from '@/pages/admin/FormBuilderPage';
import { ResponseDetailPage } from '@/pages/admin/ResponseDetailPage';
import LandingPage from '@/pages/LandingPage';
import { PublicFormPage } from '@/pages/public/PublicFormPage';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { admin, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 text-sm text-stone-500">
        Loading...
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  return <>{children}</>;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/p/:hashId" element={<PublicFormPage />} />
          <Route path="/admin/login" element={<AdminAuthPage />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/forms/new"
            element={
              <ProtectedRoute>
                <FormBuilderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/forms/:id/edit"
            element={
              <ProtectedRoute>
                <FormBuilderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/forms/:id/response"
            element={
              <ProtectedRoute>
                <ResponseDetailPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
export default App;
