import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import { createRide } from '../../services/rideService';

export default function CreateRidePage() {
  const [form, setForm] = useState({
    pickup: '',
    destination: '',
    estimatedDistance: '',
    requestedTime: '',
    notes: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return; // guards against double-click / repeated submit
    setError('');

    if (!form.pickup.trim() || !form.destination.trim() || !form.estimatedDistance || !form.requestedTime) {
      setError('Please fill in all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      const ride = await createRide({
        ...form,
        estimatedDistance: Number(form.estimatedDistance),
        requestedTime: new Date(form.requestedTime).toISOString(),
      });
      navigate(`/customer/rides/${ride.id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create the booking. Please try again.');
      setSubmitting(false);
    }
  }

  return (
    <DashboardLayout title="Create ride">
      <div className="max-w-lg bg-white border border-gray-200 rounded p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Request a ride</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="pickup" className="block text-sm font-medium text-gray-700 mb-1">Pickup location *</label>
            <input
              id="pickup"
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
              value={form.pickup}
              onChange={(e) => update('pickup', e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="destination" className="block text-sm font-medium text-gray-700 mb-1">Destination *</label>
            <input
              id="destination"
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
              value={form.destination}
              onChange={(e) => update('destination', e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="estimatedDistance" className="block text-sm font-medium text-gray-700 mb-1">Estimated distance (km) *</label>
            <input
              id="estimatedDistance"
              type="number"
              min="0.1"
              step="0.1"
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
              value={form.estimatedDistance}
              onChange={(e) => update('estimatedDistance', e.target.value)}
            />
            <p className="text-xs text-gray-500 mt-1">Fare is calculated automatically by the server.</p>
          </div>
          <div>
            <label htmlFor="requestedTime" className="block text-sm font-medium text-gray-700 mb-1">Requested pickup time *</label>
            <input
              id="requestedTime"
              type="datetime-local"
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
              value={form.requestedTime}
              onChange={(e) => update('requestedTime', e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
            <textarea
              id="notes"
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
              rows={3}
              value={form.notes}
              onChange={(e) => update('notes', e.target.value)}
            />
          </div>

          {error && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="bg-brand text-white rounded px-4 py-2 text-sm font-medium hover:bg-brand-dark disabled:opacity-60"
          >
            {submitting ? 'Booking…' : 'Book ride'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
