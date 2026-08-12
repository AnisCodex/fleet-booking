import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { listRides, getMetrics } from '../../services/rideService';

const STATUS_OPTIONS = ['', 'REQUESTED', 'ACCEPTED', 'DRIVER_ARRIVING', 'STARTED', 'COMPLETED', 'CANCELLED'];

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState(null);
  const [rides, setRides] = useState(null);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ status: '', driverId: '', customerId: '', dateFrom: '', dateTo: '' });

  function loadMetrics() {
    getMetrics().then(setMetrics).catch(() => setError('Could not load metrics.'));
  }

  function loadRides() {
    const cleaned = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    listRides(cleaned)
      .then(setRides)
      .catch(() => setError('Could not load rides.'));
  }

  useEffect(() => {
    loadMetrics();
    loadRides();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleFilterChange(field, value) {
    setFilters((f) => ({ ...f, [field]: value }));
  }

  function applyFilters(e) {
    e.preventDefault();
    loadRides();
  }

  return (
    <DashboardLayout title="Admin dashboard">
      <h2 className="text-lg font-bold text-gray-900 mb-4">Operational metrics</h2>

      {error && <p className="text-sm text-red-700 mb-4">{error}</p>}

      {metrics && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <MetricCard label="Total rides" value={metrics.total_rides} />
          <MetricCard label="Requested" value={metrics.requested_rides} />
          <MetricCard label="Active" value={metrics.active_rides} />
          <MetricCard label="Completed" value={metrics.completed_rides} />
          <MetricCard label="Cancelled" value={metrics.cancelled_rides} />
          <MetricCard label="Revenue" value={`₹${Number(metrics.total_completed_revenue).toFixed(2)}`} />
        </div>
      )}

      <h2 className="text-lg font-bold text-gray-900 mb-4">All rides</h2>

      <form onSubmit={applyFilters} className="bg-white border border-gray-200 rounded p-4 mb-4 grid grid-cols-2 sm:grid-cols-5 gap-3 items-end">
        <div>
          <label htmlFor="filter-status" className="block text-xs font-medium text-gray-600 mb-1">Status</label>
          <select
            id="filter-status"
            className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s || 'All'}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-driverId" className="block text-xs font-medium text-gray-600 mb-1">Driver ID</label>
          <input
            id="filter-driverId"
            className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
            value={filters.driverId}
            onChange={(e) => handleFilterChange('driverId', e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="filter-customerId" className="block text-xs font-medium text-gray-600 mb-1">Customer ID</label>
          <input
            id="filter-customerId"
            className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
            value={filters.customerId}
            onChange={(e) => handleFilterChange('customerId', e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="filter-dateFrom" className="block text-xs font-medium text-gray-600 mb-1">From date</label>
          <input
            id="filter-dateFrom"
            type="date"
            className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
            value={filters.dateFrom}
            onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="filter-dateTo" className="block text-xs font-medium text-gray-600 mb-1">To date</label>
          <input
            id="filter-dateTo"
            type="date"
            className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
            value={filters.dateTo}
            onChange={(e) => handleFilterChange('dateTo', e.target.value)}
          />
        </div>
        <button type="submit" className="col-span-2 sm:col-span-1 bg-brand text-white text-sm rounded py-1.5 hover:bg-brand-dark">
          Apply filters
        </button>
      </form>

      {rides === null && <p className="text-sm text-gray-500">Loading…</p>}

      {rides && rides.length === 0 && (
        <div className="bg-white border border-gray-200 rounded p-8 text-center text-sm text-gray-500">
          No rides match these filters.
        </div>
      )}

      {rides && rides.length > 0 && (
        <div className="bg-white border border-gray-200 rounded overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-600">
              <tr>
                <th className="px-4 py-2">ID</th>
                <th className="px-4 py-2">Customer</th>
                <th className="px-4 py-2">Driver</th>
                <th className="px-4 py-2">Pickup</th>
                <th className="px-4 py-2">Destination</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Fare</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {rides.map((ride) => (
                <tr key={ride.id} className="border-t border-gray-100">
                  <td className="px-4 py-2">#{ride.id}</td>
                  <td className="px-4 py-2">{ride.customer?.name || '—'}</td>
                  <td className="px-4 py-2">{ride.driver?.name || '—'}</td>
                  <td className="px-4 py-2">{ride.pickup}</td>
                  <td className="px-4 py-2">{ride.destination}</td>
                  <td className="px-4 py-2"><StatusBadge status={ride.status} /></td>
                  <td className="px-4 py-2">₹{Number(ride.estimated_fare).toFixed(2)}</td>
                  <td className="px-4 py-2">
                    <Link to={`/admin/rides/${ride.id}`} className="text-brand hover:underline">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
}

function MetricCard({ label, value }) {
  return (
    <div className="bg-white border border-gray-200 rounded p-4">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className="text-xl font-bold text-gray-900">{value}</p>
    </div>
  );
}
