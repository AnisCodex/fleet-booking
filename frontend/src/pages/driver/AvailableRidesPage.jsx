import { useEffect, useState } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import { listRides, acceptRide } from '../../services/rideService';

export default function AvailableRidesPage() {
  const [rides, setRides] = useState(null);
  const [error, setError] = useState('');
  const [acceptingId, setAcceptingId] = useState(null);

  function load() {
    listRides()
      .then((all) => setRides(all.filter((r) => r.status === 'REQUESTED')))
      .catch(() => setError('Could not load available rides.'));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAccept(id) {
    if (acceptingId) return;
    setAcceptingId(id);
    setError('');
    try {
      await acceptRide(id);
      load();
    } catch (err) {
      // A 409 here means another driver won the race — this is expected
      // behavior, not a bug, so we surface it as a normal message.
      setError(err.response?.data?.message || 'Could not accept this ride.');
      load();
    } finally {
      setAcceptingId(null);
    }
  }

  return (
    <DashboardLayout title="Available rides">
      <h2 className="text-lg font-bold text-gray-900 mb-4">Available rides</h2>

      {error && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2 mb-4">
          {error}
        </div>
      )}

      {rides === null && <p className="text-sm text-gray-500">Loading…</p>}

      {rides && rides.length === 0 && (
        <div className="bg-white border border-gray-200 rounded p-8 text-center text-sm text-gray-500">
          No ride requests right now.
        </div>
      )}

      {rides && rides.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rides.map((ride) => (
            <div key={ride.id} className="bg-white border border-gray-200 rounded p-4">
              <p className="text-sm font-bold text-gray-900 mb-1">Booking #{ride.id}</p>
              <p className="text-sm text-gray-600">From: {ride.pickup}</p>
              <p className="text-sm text-gray-600">To: {ride.destination}</p>
              <p className="text-sm text-gray-600">Customer: {ride.customer?.name || '—'}</p>
              <p className="text-sm text-gray-600 mb-3">
                Requested: {new Date(ride.requested_time).toLocaleString()}
              </p>
              <p className="text-sm font-semibold mb-3">₹{Number(ride.estimated_fare).toFixed(2)}</p>
              <button
                onClick={() => handleAccept(ride.id)}
                disabled={acceptingId === ride.id}
                className="w-full bg-brand text-white text-sm rounded py-2 hover:bg-brand-dark disabled:opacity-60"
              >
                {acceptingId === ride.id ? 'Accepting…' : 'Accept ride'}
              </button>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
