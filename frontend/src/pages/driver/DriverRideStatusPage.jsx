import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { getRide, updateRideStatus } from '../../services/rideService';

const NEXT_STATUS = {
  ACCEPTED: 'DRIVER_ARRIVING',
  DRIVER_ARRIVING: 'STARTED',
  STARTED: 'COMPLETED',
};

const NEXT_LABEL = {
  ACCEPTED: 'Mark as arriving',
  DRIVER_ARRIVING: 'Start ride',
  STARTED: 'Complete ride',
};

export default function DriverRideStatusPage() {
  const { id } = useParams();
  const [ride, setRide] = useState(null);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);
  const navigate = useNavigate();

  function load() {
    getRide(id)
      .then(setRide)
      .catch(() => setError('Could not load this ride.'));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleAdvance() {
    if (updating) return;
    const next = NEXT_STATUS[ride.status];
    if (!next) return;

    setUpdating(true);
    setError('');
    try {
      await updateRideStatus(id, next);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update ride status.');
    } finally {
      setUpdating(false);
    }
  }

  if (error && !ride) {
    return (
      <DashboardLayout title="Ride status">
        <p className="text-sm text-red-700">{error}</p>
      </DashboardLayout>
    );
  }

  if (!ride) {
    return (
      <DashboardLayout title="Ride status">
        <p className="text-sm text-gray-500">Loading…</p>
      </DashboardLayout>
    );
  }

  const nextAction = NEXT_STATUS[ride.status];

  return (
    <DashboardLayout title={`Ride #${ride.id}`}>
      <button onClick={() => navigate(-1)} className="text-sm text-brand hover:underline mb-4">
        ← Back
      </button>

      <div className="bg-white border border-gray-200 rounded p-6 max-w-lg">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900">Ride #{ride.id}</h2>
          <StatusBadge status={ride.status} />
        </div>

        <dl className="grid grid-cols-2 gap-4 text-sm mb-6">
          <div>
            <dt className="text-gray-500">Pickup</dt>
            <dd className="font-medium">{ride.pickup}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Destination</dt>
            <dd className="font-medium">{ride.destination}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Customer</dt>
            <dd className="font-medium">{ride.customer?.name || '—'}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Fare</dt>
            <dd className="font-medium">₹{Number(ride.estimated_fare).toFixed(2)}</dd>
          </div>
        </dl>

        {error && (
          <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2 mb-4">
            {error}
          </div>
        )}

        {nextAction ? (
          <button
            onClick={handleAdvance}
            disabled={updating}
            className="w-full bg-brand text-white text-sm rounded py-2 hover:bg-brand-dark disabled:opacity-60"
          >
            {updating ? 'Updating…' : NEXT_LABEL[ride.status]}
          </button>
        ) : (
          <p className="text-sm text-gray-500">This ride has no further status updates.</p>
        )}
      </div>
    </DashboardLayout>
  );
}
