import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { listRides } from '../../services/rideService';

export default function MyBookingsPage() {
  const [rides, setRides] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    listRides()
      .then(setRides)
      .catch(() => setError('Could not load your bookings.'));
  }, []);

  return (
    <DashboardLayout title="My bookings">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-900">My bookings</h2>
        <Link to="/customer/new" className="bg-brand text-white text-sm px-4 py-2 rounded hover:bg-brand-dark">
          + New ride
        </Link>
      </div>

      {error && <p className="text-sm text-red-700">{error}</p>}

      {rides === null && !error && <p className="text-sm text-gray-500">Loading…</p>}

      {rides && rides.length === 0 && (
        <div className="bg-white border border-gray-200 rounded p-8 text-center text-sm text-gray-500">
          You haven't booked any rides yet.
        </div>
      )}

      {rides && rides.length > 0 && (
        <div className="bg-white border border-gray-200 rounded overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-600">
              <tr>
                <th className="px-4 py-2">ID</th>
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
                  <td className="px-4 py-2">{ride.pickup}</td>
                  <td className="px-4 py-2">{ride.destination}</td>
                  <td className="px-4 py-2"><StatusBadge status={ride.status} /></td>
                  <td className="px-4 py-2">₹{Number(ride.estimated_fare).toFixed(2)}</td>
                  <td className="px-4 py-2">
                    <Link to={`/customer/rides/${ride.id}`} className="text-brand hover:underline">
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
