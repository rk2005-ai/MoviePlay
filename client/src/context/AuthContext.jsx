import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/authApi';
import { userApi } from '../api/userApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [watchlistIds, setWatchlistIds] = useState(new Set());

  const syncWatchlistFromUser = useCallback((userData) => {
    if (userData?.watchlist) {
      setWatchlistIds(new Set(userData.watchlist.map((id) => id.toString())));
    } else {
      setWatchlistIds(new Set());
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await authApi.getMe();
      setUser(data.user);
      syncWatchlistFromUser(data.user);
    } catch {
      setUser(null);
      setWatchlistIds(new Set());
    } finally {
      setLoading(false);
    }
  }, [syncWatchlistFromUser]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    setUser(data.user);
    syncWatchlistFromUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    setUser(data.user);
    syncWatchlistFromUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setWatchlistIds(new Set());
    }
  };

  const updateProfile = async (payload) => {
    const data = await authApi.updateProfile(payload);
    setUser(data.user);
    return data.user;
  };

  const addToWatchlist = async (mediaId) => {
    const data = await userApi.addToWatchlist(mediaId);
    setWatchlistIds(new Set((data.watchlist || []).map((id) => id.toString())));
  };

  const removeFromWatchlist = async (mediaId) => {
    const data = await userApi.removeFromWatchlist(mediaId);
    setWatchlistIds(new Set((data.watchlist || []).map((id) => id.toString())));
  };

  const isInWatchlist = useCallback(
    (mediaId) => watchlistIds.has(mediaId?.toString()),
    [watchlistIds]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        watchlistIds,
        isInWatchlist,
        addToWatchlist,
        removeFromWatchlist,
        login,
        register,
        logout,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
