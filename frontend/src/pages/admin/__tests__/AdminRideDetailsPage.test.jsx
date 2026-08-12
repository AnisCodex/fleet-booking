import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import AdminRideDetailsPage from '../AdminRideDetailsPage.jsx';
import { renderAsUserWithRoute, ADMIN_USER } from '../../../test/renderAsUser.jsx';

const mockRide = {
  id: 11,
  pickup: '111 First St',
  destination: '222 Second St',
  status: 'COMPLETED',
  estimated_fare: '146.00',
  requested_time: '2030-01-01T10:00:00.000Z',
  customer: { name: 'Chris Customer', email: 'customer@demo.com' },
  driver: { name: 'Dave Driver', email: 'driver1@demo.com' },
  history: [
    { id: 1, previous_status: null, new_status: 'REQUESTED', timestamp: '2030-01-01T09:00:00.000Z' },
    { id: 2, previous_status: 'REQUESTED', new_status: 'ACCEPTED', timestamp: '2030-01-01T09:05:00.000Z' },
  ],
};

vi.mock('../../../services/rideService', () => ({
  getRide: vi.fn(() => Promise.resolve(mockRide)),
}));

describe('AdminRideDetailsPage', () => {
  it('renders full ride details and history without crashing', async () => {
    renderAsUserWithRoute(<AdminRideDetailsPage />, ADMIN_USER, {
      path: '/admin/rides/:id',
      initialEntry: '/admin/rides/11',
    });

    await waitFor(() => {
      expect(screen.getAllByText(/Ride #11/i).length).toBeGreaterThan(0);
    });
    expect(screen.getByText(/Chris Customer/)).toBeInTheDocument();
    expect(screen.getByText(/Dave Driver/)).toBeInTheDocument();
    expect(screen.getByText(/Created as REQUESTED/i)).toBeInTheDocument();
  });
});
