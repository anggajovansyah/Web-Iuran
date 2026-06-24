import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';

// Auth pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Layouts
import AdminLayout from './layouts/AdminLayout';
import UserLayout from './layouts/UserLayout';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminVerification from './pages/admin/AdminVerification';
import AdminUserManagement from './pages/admin/AdminUserManagement';
import AdminAuditLog from './pages/admin/AdminAuditLog';
import AdminUserTransactions from './pages/admin/AdminUserTransactions';
import AdminSettings from './pages/admin/AdminSettings';

// User pages
import UserDashboard from './pages/user/UserDashboard';
import PaymentPage from './pages/user/PaymentPage';
import TransactionHistory from './pages/user/TransactionHistory';
import UserProfile from './pages/user/UserProfile';

function ProtectedRoute({ children, requiredRole }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-10 h-10 border-4 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole === 'admin') {
    const adminRoles = ['ROLE_SUPERADMIN', 'ROLE_ADMIN_PUSAT', 'ROLE_ADMIN_PROV', 'ROLE_ADMIN_KOTA', 'ROLE_ADMIN_KAB'];
    if (!adminRoles.includes(user.role_id)) {
      return <Navigate to="/user/dashboard" replace />;
    }
  }

  return children;
}

function RootRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-10 h-10 border-4 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  const adminRoles = ['ROLE_SUPERADMIN', 'ROLE_ADMIN_PUSAT', 'ROLE_ADMIN_PROV', 'ROLE_ADMIN_KOTA', 'ROLE_ADMIN_KAB'];
  if (adminRoles.includes(user.role_id)) {
    return <Navigate to="/admin/dashboard" replace />;
  }
  return <Navigate to="/user/dashboard" replace />;
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Admin */}
      <Route path="/admin" element={
        <ProtectedRoute requiredRole="admin">
          <AdminLayout />
        </ProtectedRoute>
      }>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="verification" element={<AdminVerification />} />
        <Route path="users" element={<AdminUserManagement />} />
        <Route path="audit-log" element={<AdminAuditLog />} />
        <Route path="users/:userId/transactions" element={<AdminUserTransactions />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>

      {/* User */}
      <Route path="/user" element={
        <ProtectedRoute>
          <UserLayout />
        </ProtectedRoute>
      }>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<UserDashboard />} />
        <Route path="payment" element={<PaymentPage />} />
        <Route path="transactions" element={<TransactionHistory />} />
        <Route path="profile" element={<UserProfile />} />
      </Route>

      {/* Root redirect */}
      <Route path="/" element={<RootRedirect />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
