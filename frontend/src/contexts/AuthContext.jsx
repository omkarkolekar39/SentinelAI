import { createContext, useEffect, useState } from 'react';

import { getCurrentUser, loginRequest, registerRequest } from '../api/authEndpoints';
import { clearSession, getSession, setSession } from '../store/sessionStore';

export const AuthContext = createContext({
  isLoading: true,
  token: null,
  user: null,
  login: async () => {},
  register: async () => {},
  logout: () => {},
  refreshProfile: async () => {},
});

export function AuthProvider({ children }) {
  const [token, setToken] = useState(getSession()?.token ?? null);
  const [user, setUser] = useState(getSession()?.user ?? null);
  const [isLoading, setIsLoading] = useState(Boolean(token));

  async function refreshProfile(activeToken = token) {
    if (!activeToken) {
      setUser(null);
      setIsLoading(false);
      return null;
    }

    try {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setSession({ token: activeToken, user: currentUser });
      return currentUser;
    } catch {
      clearSession();
      setToken(null);
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    async function loadProfile() {
      if (!token) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
        setSession({ token, user: currentUser });
      } catch {
        clearSession();
        setToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }

    loadProfile();
  }, [token]);

  useEffect(() => {
    const handleExpiry = () => {
      clearSession();
      setToken(null);
      setUser(null);
    };

    window.addEventListener('sentinelai:session-expired', handleExpiry);
    return () => window.removeEventListener('sentinelai:session-expired', handleExpiry);
  }, []);

  async function login(credentials) {
    const response = await loginRequest(credentials);
    const nextUser = {
      username: response.username,
      role: response.role,
      requested_role: response.requested_role,
      approval_status: response.approval_status,
      is_approved: true,
    };
    setToken(response.access_token);
    setUser(nextUser);
    setSession({ token: response.access_token, user: nextUser });
    await refreshProfile(response.access_token);
    return response;
  }

  async function register(payload) {
    return registerRequest(payload);
  }

  function logout() {
    clearSession();
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        isLoading,
        token,
        user,
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
