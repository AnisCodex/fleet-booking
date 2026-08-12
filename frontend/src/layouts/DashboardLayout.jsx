import { useAuth } from '../context/AuthContext.jsx';
import { useNavigate, Link, useLocation } from 'react-router-dom';

const NAV_LINKS = {
  CUSTOMER: [
    { to: '/customer', label: 'My Bookings' },
    { to: '/customer/new', label: 'New Ride' },
  ],
  DRIVER: [
    { to: '/driver', label: 'Available Rides' },
    { to: '/driver/assigned', label: 'Assigned Rides' },
  ],
  ADMIN: [
    { to: '/admin', label: 'Dashboard' },
  ],
};

export default function DashboardLayout({ title, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const links = user ? NAV_LINKS[user.role] || [] : [];

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div>
              <h1 className="text-lg font-bold text-gray-900">Fleet Booking Platform</h1>
              <p className="text-xs text-gray-500">{title}</p>
            </div>
            <nav className="flex gap-4">
              {links.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`text-sm px-2 py-1 rounded ${
                    location.pathname === link.to
                      ? 'text-brand font-semibold'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-700">
              {user?.name} <span className="text-gray-400">({user?.role})</span>
            </span>
            <button
              onClick={handleLogout}
              className="text-sm px-3 py-1.5 border border-gray-300 rounded hover:bg-gray-50"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
