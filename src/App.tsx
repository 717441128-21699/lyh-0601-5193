import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import MonitoringData from '@/pages/MonitoringData';
import MonitoringDetail from '@/pages/MonitoringDetail';
import WarningCenter from '@/pages/WarningCenter';
import ApprovalManagement from '@/pages/ApprovalManagement';
import ApprovalDetail from '@/pages/ApprovalDetail';
import MiningPlan from '@/pages/MiningPlan';
import RiskPrediction from '@/pages/RiskPrediction';
import DiagnosisReport from '@/pages/DiagnosisReport';
import ReportDetail from '@/pages/ReportDetail';
import UserManagement from '@/pages/UserManagement';
import WellManagement from '@/pages/WellManagement';
import { useAuthStore } from '@/store/authStore';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { isAuthenticated, token, checkAuth } = useAuthStore();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const verifyAuth = async () => {
      if (token && isAuthenticated) {
        setChecking(false);
        return;
      }
      if (token) {
        const result = await checkAuth();
        if (!result) {
          setChecking(false);
          return;
        }
      }
      setChecking(false);
    };
    verifyAuth();
  }, [checkAuth, isAuthenticated, token]);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-900">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || !token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, token } = useAuthStore();

  if (isAuthenticated && token) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="monitoring-data" element={<MonitoringData />} />
          <Route path="monitoring/:id" element={<MonitoringDetail />} />
          <Route path="warning-center" element={<WarningCenter />} />
          <Route path="approvals" element={<ApprovalManagement />} />
          <Route path="approvals/:id" element={<ApprovalDetail />} />
          <Route path="mining-plans" element={<MiningPlan />} />
          <Route path="risk-prediction" element={<RiskPrediction />} />
          <Route path="risk-prediction/:id" element={<RiskPrediction />} />
          <Route path="reports" element={<DiagnosisReport />} />
          <Route path="reports/:id" element={<ReportDetail />} />
          <Route path="system/users" element={<UserManagement />} />
          <Route path="system/wells" element={<WellManagement />} />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}
