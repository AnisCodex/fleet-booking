import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import CreateRidePage from '../CreateRidePage.jsx';
import { renderAsUser, CUSTOMER_USER } from '../../../test/renderAsUser.jsx';

vi.mock('../../../services/rideService', () => ({
  createRide: vi.fn(() => Promise.resolve({ id: 42, status: 'REQUESTED' })),
}));

describe('CreateRidePage', () => {
  it('renders the booking form without crashing', () => {
    renderAsUser(<CreateRidePage />, CUSTOMER_USER);
    expect(screen.getByText(/Request a ride/i)).toBeInTheDocument();
    expect(screen.getByText(/Pickup location/i)).toBeInTheDocument();
    expect(screen.getByText(/Estimated distance/i)).toBeInTheDocument();
  });

  it('shows a validation error when required fields are empty', () => {
    renderAsUser(<CreateRidePage />, CUSTOMER_USER);
    fireEvent.click(screen.getByRole('button', { name: /Book ride/i }));
    expect(screen.getByText(/Please fill in all required fields/i)).toBeInTheDocument();
  });

  it('disables the submit button while submitting (duplicate-submit guard)', async () => {
    renderAsUser(<CreateRidePage />, CUSTOMER_USER);

    fireEvent.change(screen.getByLabelText(/Pickup location/i), { target: { value: '123 Main St' } });
    fireEvent.change(screen.getByLabelText(/Destination/i), { target: { value: '456 Oak Ave' } });
    fireEvent.change(screen.getByLabelText(/Estimated distance/i), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText(/Requested pickup time/i), { target: { value: '2030-01-01T10:00' } });

    const button = screen.getByRole('button', { name: /Book ride/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(button).toBeDisabled();
    });
  });
});
