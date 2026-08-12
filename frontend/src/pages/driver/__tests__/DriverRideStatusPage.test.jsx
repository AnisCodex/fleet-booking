import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor, fireEvent } from '@testing-library/react';
import DriverRideStatusPage from '../DriverRideStatusPage.jsx';
import { renderAsUserWithRoute, DRIVER_USER } from '../../../test/renderAsUser.jsx';

const mockRide = {
  id: 9,
  pickup: '111 First St',
  destination: '222 Second St',
  status: 'ACCEPTED',
  estimated_fare: '146.00',
  customer: { name: 'Chris Customer' },
};

const updateRideStatus = vi.fn(() => Promise.resolve({ ...mockRide, status: 'DRIVER_ARRIVING' }));

vi.mock('../../../services/rideService', () => ({
  getRide: vi.fn(() => Promise.resolve(mockRide)),
  updateRideStatus: (...args) => updateRideStatus(...args),
}));

describe('DriverRideStatusPage', () => {
  it('renders and shows the correct next-action button for ACCEPTED status', async () => {
    renderAsUserWithRoute(<DriverRideStatusPage />, DRIVER_USER, {
      path: '/driver/rides/:id',
      initialEntry: '/driver/rides/9',
    });

    await waitFor(() => {
      expect(screen.getAllByText(/Ride #9/i).length).toBeGreaterThan(0);
    });
    expect(screen.getByRole('button', { name: /Mark as arriving/i })).toBeInTheDocument();
  });

  it('calls updateRideStatus with the correct next status when the action button is clicked', async () => {
    renderAsUserWithRoute(<DriverRideStatusPage />, DRIVER_USER, {
      path: '/driver/rides/:id',
      initialEntry: '/driver/rides/9',
    });

    await waitFor(() => screen.getByRole('button', { name: /Mark as arriving/i }));
    fireEvent.click(screen.getByRole('button', { name: /Mark as arriving/i }));

    await waitFor(() => {
      expect(updateRideStatus).toHaveBeenCalledWith('9', 'DRIVER_ARRIVING');
    });
  });
});
