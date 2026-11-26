import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import SurveyBuilderPage from './pages/SurveyBuilderPage';
import SurveyAnalyticsPage from './pages/SurveyAnalyticsPage';
import PublicSurveyPage from './pages/PublicSurveyPage';
import MyResponsesPage from './pages/MyResponsesPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="app-shell">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/s/:slug" element={<PublicSurveyPage />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute roles={['owner', 'admin']}>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/surveys/new"
                element={
                  <ProtectedRoute roles={['owner', 'admin']}>
                    <SurveyBuilderPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/surveys/:id/edit"
                element={
                  <ProtectedRoute roles={['owner', 'admin']}>
                    <SurveyBuilderPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/surveys/:id/analytics"
                element={
                  <ProtectedRoute roles={['owner', 'admin']}>
                    <SurveyAnalyticsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-responses"
                element={
                  <ProtectedRoute roles={['owner', 'respondent', 'admin']}>
                    <MyResponsesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="*"
                element={
                  <div className="container container-narrow">
                    <div className="card">
                      <h1>Page not found</h1>
                      <p className="muted" style={{ marginBottom: 0 }}>
                        The requested SurveyHub page does not exist.
                      </p>
                    </div>
                  </div>
                }
              />
            </Routes>
          </main>
          <footer className="footer">
            <div className="container row-between">
              <span>SurveyHub — Survey and Polling Builder</span>
              <span>Express • Mongoose • React • Context API</span>
            </div>
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
