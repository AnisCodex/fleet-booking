import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from '../LoginPage.jsx';
import { AuthProvider } from '../../context/AuthContext.jsx';

vi.mock('../../services/rideService', () => ({
  loginRequest: vi.fn(() =>
    Promise.resolve({
      token: 'fake-token',
      user: { id: 1, name: 'Chris Customer', email: 'customer@demo.com', role: 'CUSTOMER' },
    })
  ),
}));

function renderLogin() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('LoginPage', () => {
  it('renders the login form without crashing', () => {
    renderLogin();
    expect(screen.getByText(/Fleet Booking Platform/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password/i)).toBeInTheDocument();
  });

  it('submits credentials and does not throw', async () => {
    renderLogin();
    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'customer@demo.com' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: 'Password123!' } });
    fireEvent.click(screen.getByRole('button', { name: /Sign in/i }));

    await waitFor(() => {
      expect(localStorage.getItem('fleet_token')).toBe('fake-token');
    });
  });
});
