import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import AdminDashboardPage from '../AdminDashboardPage.jsx';
import { renderAsUser, ADMIN_USER } from '../../../test/renderAsUser.jsx';

vi.mock('../../../services/rideService', () => ({
  getMetrics: vi.fn(() =>
    Promise.resolve({
      total_rides: '10',
      requested_rides: '3',
      active_rides: '4',
      completed_rides: '2',
      cancelled_rides: '1',
      total_completed_revenue: '412.00',
    })
  ),
  listRides: vi.fn(() =>
    Promise.resolve([
      {
        id: 8,
        pickup: '111 First St',
        destination: '222 Second St',
        status: 'COMPLETED',
        estimated_fare: '146.00',
        customer: { name: 'Chris Customer' },
        driver: { name: 'Dave Driver' },
      },
    ])
  ),
}));

describe('AdminDashboardPage', () => {
  it('renders metrics and the ride table without crashing', async () => {
    renderAsUser(<AdminDashboardPage />, ADMIN_USER);

    await waitFor(() => {
      expect(screen.getByText('10')).toBeInTheDocument(); // total rides metric
    });
    expect(screen.getByText(/₹412.00/)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('#8')).toBeInTheDocument();
    });
    expect(screen.getByText('Dave Driver')).toBeInTheDocument();
  });
});
