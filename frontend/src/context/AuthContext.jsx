import { createContext, useContext, useState } from 'react';
import { loginRequest } from '../services/rideService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('fleet_user');
    return stored ? JSON.parse(stored) : null;
  });

  async function login(email, password) {
    const { token, user: loggedInUser } = await loginRequest(email, password);
    localStorage.setItem('fleet_token', token);
    localStorage.setItem('fleet_user', JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    return loggedInUser;
  }

  function logout() {
    localStorage.removeItem('fleet_token');
    localStorage.removeItem('fleet_user');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
