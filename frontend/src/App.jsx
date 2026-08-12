import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';

import LoginPage from './pages/LoginPage.jsx';
import CreateRidePage from './pages/customer/CreateRidePage.jsx';
import MyBookingsPage from './pages/customer/MyBookingsPage.jsx';
import RideDetailsPage from './pages/customer/RideDetailsPage.jsx';
import AvailableRidesPage from './pages/driver/AvailableRidesPage.jsx';
import AssignedRidesPage from './pages/driver/AssignedRidesPage.jsx';
import DriverRideStatusPage from './pages/driver/DriverRideStatusPage.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import AdminRideDetailsPage from './pages/admin/AdminRideDetailsPage.jsx';

const ROLE_HOME = {
  CUSTOMER: '/customer',
  DRIVER: '/driver',
  ADMIN: '/admin',
};

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_HOME[user.role] || '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<HomeRedirect />} />

      {/* Customer */}
      <Route path="/customer" element={<ProtectedRoute roles={['CUSTOMER']}><MyBookingsPage /></ProtectedRoute>} />
      <Route path="/customer/new" element={<ProtectedRoute roles={['CUSTOMER']}><CreateRidePage /></ProtectedRoute>} />
      <Route path="/customer/rides/:id" element={<ProtectedRoute roles={['CUSTOMER']}><RideDetailsPage /></ProtectedRoute>} />

      {/* Driver */}
      <Route path="/driver" element={<ProtectedRoute roles={['DRIVER']}><AvailableRidesPage /></ProtectedRoute>} />
      <Route path="/driver/assigned" element={<ProtectedRoute roles={['DRIVER']}><AssignedRidesPage /></ProtectedRoute>} />
      <Route path="/driver/rides/:id" element={<ProtectedRoute roles={['DRIVER']}><DriverRideStatusPage /></ProtectedRoute>} />

      {/* Admin */}
      <Route path="/admin" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboardPage /></ProtectedRoute>} />
      <Route path="/admin/rides/:id" element={<ProtectedRoute roles={['ADMIN']}><AdminRideDetailsPage /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
