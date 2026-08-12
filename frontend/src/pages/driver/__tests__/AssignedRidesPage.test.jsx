import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import AssignedRidesPage from '../AssignedRidesPage.jsx';
import { renderAsUser, DRIVER_USER } from '../../../test/renderAsUser.jsx';

vi.mock('../../../services/rideService', () => ({
  listRides: vi.fn(() =>
    Promise.resolve([
      { id: 5, pickup: '111 First St', destination: '222 Second St', status: 'STARTED' },
      { id: 6, pickup: '333 Third St', destination: '444 Fourth St', status: 'REQUESTED' }, // should be filtered out
    ])
  ),
}));

describe('AssignedRidesPage', () => {
  it('renders only non-REQUESTED (assigned) rides without crashing', async () => {
    renderAsUser(<AssignedRidesPage />, DRIVER_USER);

    await waitFor(() => {
      expect(screen.getByText('#5')).toBeInTheDocument();
    });
    expect(screen.queryByText('#6')).not.toBeInTheDocument();
  });
});
