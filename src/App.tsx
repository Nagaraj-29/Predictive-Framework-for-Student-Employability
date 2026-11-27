import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';

import AdminLogin from './pages/AdminLogin';
import Login from './pages/Login';
import Register from './pages/Register';

import AiCareerHub from './pages/student/AiCareerHub';
import CareerRecommendations from './pages/student/CareerRecommendations';
import PlacementPrediction from './pages/student/PlacementPrediction';
import PredictionHistory from './pages/student/PredictionHistory';
import StudentDashboard from './pages/student/StudentDashboard';
import StudentProfile from './pages/student/StudentProfile';

import AcademicVerification from './pages/admin/AcademicVerification';
import AdminDashboard from './pages/admin/AdminDashboard';
import ModelPerformance from './pages/admin/ModelPerformance';
import PlacementAnalytics from './pages/admin/PlacementAnalytics';
import PredictionManagement from './pages/admin/PredictionManagement';
import StudentManagement from './pages/admin/StudentManagement';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin/login" element={<AdminLogin />} />

          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute role="student">
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/profile"
            element={
              <ProtectedRoute role="student">
                <StudentProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/predict"
            element={
              <ProtectedRoute role="student">
                <PlacementPrediction />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/ai-hub"
            element={
              <ProtectedRoute role="student">
                <AiCareerHub />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/history"
            element={
              <ProtectedRoute role="student">
                <PredictionHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/recommendations"
            element={
              <ProtectedRoute role="student">
                <CareerRecommendations />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/academic-verification"
            element={
              <ProtectedRoute role="admin">
                <AcademicVerification />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/students"
            element={
              <ProtectedRoute role="admin">
                <StudentManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/predictions"
            element={
              <ProtectedRoute role="admin">
                <PredictionManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/analytics"
            element={
              <ProtectedRoute role="admin">
                <PlacementAnalytics />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/model-performance"
            element={
              <ProtectedRoute role="admin">
                <ModelPerformance />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
