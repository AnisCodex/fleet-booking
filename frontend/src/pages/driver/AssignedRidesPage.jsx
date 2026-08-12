import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { listRides } from '../../services/rideService';

export default function AssignedRidesPage() {
  const [rides, setRides] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    listRides()
      .then((all) => setRides(all.filter((r) => r.status !== 'REQUESTED')))
      .catch(() => setError('Could not load assigned rides.'));
  }, []);

  return (
    <DashboardLayout title="Assigned rides">
      <h2 className="text-lg font-bold text-gray-900 mb-4">My assigned rides</h2>

      {error && <p className="text-sm text-red-700">{error}</p>}
      {rides === null && !error && <p className="text-sm text-gray-500">Loading…</p>}

      {rides && rides.length === 0 && (
        <div className="bg-white border border-gray-200 rounded p-8 text-center text-sm text-gray-500">
          You have no assigned rides yet. Check Available Rides to accept one.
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
                  <td className="px-4 py-2">
                    <Link to={`/driver/rides/${ride.id}`} className="text-brand hover:underline">
                      Manage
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
