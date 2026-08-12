import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import AvailableRidesPage from '../AvailableRidesPage.jsx';
import { renderAsUser, DRIVER_USER } from '../../../test/renderAsUser.jsx';

vi.mock('../../../services/rideService', () => ({
  listRides: vi.fn(() =>
    Promise.resolve([
      {
        id: 3,
        pickup: '111 First St',
        destination: '222 Second St',
        status: 'REQUESTED',
        estimated_fare: '146.00',
        requested_time: '2030-01-01T10:00:00.000Z',
        customer: { name: 'Chris Customer' },
      },
    ])
  ),
  acceptRide: vi.fn(() => Promise.resolve({ id: 3, status: 'ACCEPTED' })),
}));

describe('AvailableRidesPage', () => {
  it('renders open ride requests without crashing', async () => {
    renderAsUser(<AvailableRidesPage />, DRIVER_USER);

    await waitFor(() => {
      expect(screen.getByText(/Booking #3/i)).toBeInTheDocument();
    });
    expect(screen.getByText('Chris Customer', { exact: false })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Accept ride/i })).toBeInTheDocument();
  });
});
