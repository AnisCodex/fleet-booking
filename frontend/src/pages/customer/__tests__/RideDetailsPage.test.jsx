import { describe, it, expect, vi, afterEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import RideDetailsPage from '../RideDetailsPage.jsx';
import { renderAsUserWithRoute, CUSTOMER_USER } from '../../../test/renderAsUser.jsx';

const mockRide = {
  id: 7,
  pickup: '123 Main St',
  destination: '456 Oak Ave',
  status: 'ACCEPTED',
  estimated_fare: '230.00',
  requested_time: '2030-01-01T10:00:00.000Z',
  notes: 'Ring the bell',
  driver: { name: 'Dave Driver' },
  history: [
    { id: 1, previous_status: null, new_status: 'REQUESTED', timestamp: '2030-01-01T09:00:00.000Z' },
    { id: 2, previous_status: 'REQUESTED', new_status: 'ACCEPTED', timestamp: '2030-01-01T09:05:00.000Z' },
  ],
};

vi.mock('../../../services/rideService', () => ({
  getRide: vi.fn(() => Promise.resolve(mockRide)),
  cancelRide: vi.fn(() => Promise.resolve({ ...mockRide, status: 'CANCELLED' })),
}));

afterEach(() => {
  vi.restoreAllMocks();
});

describe('RideDetailsPage', () => {
  it('renders ride details and status history without crashing', async () => {
    renderAsUserWithRoute(<RideDetailsPage />, CUSTOMER_USER, {
      path: '/customer/rides/:id',
      initialEntry: '/customer/rides/7',
    });

    await waitFor(() => {
      expect(screen.getAllByText(/Ride #7/i).length).toBeGreaterThan(0);
    });
    expect(screen.getByText('123 Main St')).toBeInTheDocument();
    expect(screen.getByText('Dave Driver')).toBeInTheDocument();
    expect(screen.getByText(/Created as REQUESTED/i)).toBeInTheDocument();
    expect(screen.getByText(/REQUESTED → ACCEPTED/i)).toBeInTheDocument();
    // Cancellable status should show the cancel button
    expect(screen.getByRole('button', { name: /Cancel ride/i })).toBeInTheDocument();
  });
});
