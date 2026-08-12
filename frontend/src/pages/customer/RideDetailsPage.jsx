import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { getRide, cancelRide } from '../../services/rideService';

const POLL_INTERVAL_MS = 10000;

export default function RideDetailsPage() {
  const { id } = useParams();
  const [ride, setRide] = useState(null);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const navigate = useNavigate();
  const timerRef = useRef(null);

  function load() {
    getRide(id)
      .then(setRide)
      .catch(() => setError('Could not load this ride.'));
  }

  useEffect(() => {
    load();
    // Real-time updates use simple polling here rather than WebSockets —
    // see README "Real-time updates" for the reasoning and future alternative.
    timerRef.current = setInterval(load, POLL_INTERVAL_MS);
    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleCancel() {
    if (cancelling) return;
    setCancelling(true);
    try {
      await cancelRide(id);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not cancel this ride.');
    } finally {
      setCancelling(false);
    }
  }

  if (error) {
    return (
      <DashboardLayout title="Ride details">
        <p className="text-sm text-red-700">{error}</p>
      </DashboardLayout>
    );
  }

  if (!ride) {
    return (
      <DashboardLayout title="Ride details">
        <p className="text-sm text-gray-500">Loading…</p>
      </DashboardLayout>
    );
  }

  const canCancel = ['REQUESTED', 'ACCEPTED', 'DRIVER_ARRIVING'].includes(ride.status);

  return (
    <DashboardLayout title={`Ride #${ride.id}`}>
      <button onClick={() => navigate(-1)} className="text-sm text-brand hover:underline mb-4">
        ← Back
      </button>

      <div className="bg-white border border-gray-200 rounded p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900">Ride #{ride.id}</h2>
          <StatusBadge status={ride.status} />
        </div>

        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-gray-500">Pickup</dt>
            <dd className="font-medium">{ride.pickup}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Destination</dt>
            <dd className="font-medium">{ride.destination}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Requested time</dt>
            <dd className="font-medium">{new Date(ride.requested_time).toLocaleString()}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Fare</dt>
            <dd className="font-medium">₹{Number(ride.estimated_fare).toFixed(2)}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Driver</dt>
            <dd className="font-medium">{ride.driver ? ride.driver.name : 'Not yet assigned'}</dd>
          </div>
          {ride.notes && (
            <div className="col-span-2">
              <dt className="text-gray-500">Notes</dt>
              <dd className="font-medium">{ride.notes}</dd>
            </div>
          )}
        </dl>

        {canCancel && (
          <button
            onClick={handleCancel}
            disabled={cancelling}
            className="mt-6 border border-red-300 text-red-700 rounded px-4 py-2 text-sm hover:bg-red-50 disabled:opacity-60"
          >
            {cancelling ? 'Cancelling…' : 'Cancel ride'}
          </button>
        )}
      </div>

      <div className="bg-white border border-gray-200 rounded p-6">
        <h3 className="text-sm font-bold text-gray-900 mb-3">Status history</h3>
        {ride.history.length === 0 ? (
          <p className="text-sm text-gray-500">No history yet.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {ride.history.map((h) => (
              <li key={h.id} className="flex items-center justify-between border-b border-gray-100 pb-2">
                <span>
                  {h.previous_status ? `${h.previous_status} → ${h.new_status}` : `Created as ${h.new_status}`}
                </span>
                <span className="text-gray-500">{new Date(h.timestamp).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </DashboardLayout>
  );
}
