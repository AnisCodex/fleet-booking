import { render } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext.jsx';

export function renderAsUser(ui, user) {
  localStorage.setItem('fleet_user', JSON.stringify(user));
  localStorage.setItem('fleet_token', 'fake-token');
  return render(
    <MemoryRouter>
      <AuthProvider>{ui}</AuthProvider>
    </MemoryRouter>
  );
}

// For pages that read route params via useParams (e.g. /rides/:id)
export function renderAsUserWithRoute(ui, user, { path, initialEntry }) {
  localStorage.setItem('fleet_user', JSON.stringify(user));
  localStorage.setItem('fleet_token', 'fake-token');
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <Routes>
          <Route path={path} element={ui} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

export const CUSTOMER_USER = { id: 1, name: 'Chris Customer', email: 'customer@demo.com', role: 'CUSTOMER' };
export const DRIVER_USER = { id: 2, name: 'Dave Driver', email: 'driver1@demo.com', role: 'DRIVER' };
export const ADMIN_USER = { id: 4, name: 'Amy Admin', email: 'admin@demo.com', role: 'ADMIN' };
