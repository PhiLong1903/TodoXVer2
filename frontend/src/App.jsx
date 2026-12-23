import { Toaster } from "sonner";
import { BrowserRouter, Routes, Route } from "react-router";
import ErrorBoundary from "@/components/ErrorBoundary";
import ProtectedRoute from "@/components/ProtectedRoute";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import AdminDashboard from "./pages/AdminDashboard";
import AdminSupportPage from "./pages/AdminSupportPage";
import AdminTemplatesPage from "./pages/AdminTemplatesPage";
import AdminUsersPage from "./pages/AdminUsersPage";
import AdminVipRequestsPage from "./pages/AdminVipRequestsPage";
import ForbiddenPage from "./pages/ForbiddenPage";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import NotFound from "./pages/NotFound";
import ProfilePage from "./pages/ProfilePage";
import RegisterPage from "./pages/RegisterPage";
import StaffDashboard from "./pages/StaffDashboard";
import StaffSupportPage from "./pages/StaffSupportPage";
import StaffTemplatesPage from "./pages/StaffTemplatesPage";
import StaffVipRequestsPage from "./pages/StaffVipRequestsPage";
import SupportPage from "./pages/SupportPage";
import TemplatesPage from "./pages/TemplatesPage";
import UpgradeVipPage from "./pages/UpgradeVipPage";

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ThemeProvider>
          <Toaster richColors position="top-right" />
          <BrowserRouter>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/templates" element={<TemplatesPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/403" element={<ForbiddenPage />} />

              {/* Authenticated member routes (Free, VIP, Staff, Admin) */}
              <Route
                path="/upgrade"
                element={
                  <ProtectedRoute
                    allowedRoles={["customer", "vip", "user", "admin"]}
                  >
                    <UpgradeVipPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/support"
                element={
                  <ProtectedRoute
                    allowedRoles={["customer", "vip", "user", "admin"]}
                  >
                    <SupportPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute
                    allowedRoles={["customer", "vip", "user", "admin"]}
                  >
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />

              {/* Staff routes (user & admin) */}
              <Route
                path="/staff/dashboard"
                element={
                  <ProtectedRoute allowedRoles={["user", "admin"]}>
                    <StaffDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/staff/vip-requests"
                element={
                  <ProtectedRoute allowedRoles={["user", "admin"]}>
                    <StaffVipRequestsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/staff/support"
                element={
                  <ProtectedRoute allowedRoles={["user", "admin"]}>
                    <StaffSupportPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/staff/templates"
                element={
                  <ProtectedRoute allowedRoles={["user", "admin"]}>
                    <StaffTemplatesPage />
                  </ProtectedRoute>
                }
              />

              {/* Admin routes */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <AdminUsersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/vip-requests"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <AdminVipRequestsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/support"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <AdminSupportPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/templates"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <AdminTemplatesPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </ThemeProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
