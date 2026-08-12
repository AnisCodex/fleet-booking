import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import MyBookingsPage from '../MyBookingsPage.jsx';
import { renderAsUser, CUSTOMER_USER } from '../../../test/renderAsUser.jsx';

vi.mock('../../../services/rideService', () => ({
  listRides: vi.fn(() =>
    Promise.resolve([
      {
        id: 1,
        pickup: '123 Main St',
        destination: '456 Oak Ave',
        status: 'REQUESTED',
        estimated_fare: '230.00',
      },
    ])
  ),
}));

describe('MyBookingsPage', () => {
  it('renders bookings after loading without crashing', async () => {
    renderAsUser(<MyBookingsPage />, CUSTOMER_USER);
    expect(screen.getByText(/Loading/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('123 Main St')).toBeInTheDocument();
    });
    expect(screen.getByText('456 Oak Ave')).toBeInTheDocument();
    expect(screen.getByText(/REQUESTED/i)).toBeInTheDocument();
  });
});
