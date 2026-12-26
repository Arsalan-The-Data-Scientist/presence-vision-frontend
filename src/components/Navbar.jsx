import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axiosInstance from '../services/axios';

const AuthContext = createContext(null);

const AUTH_ENDPOINTS_NO_REFRESH = [
  '/authentication/refresh_user_tokens',
  '/authentication/user_logout',
  '/authentication/login',
];

const PUBLIC_PATHS = ['/', '/about', '/features', '/pricing', '/contact', '/privacy', '/login'];

let authInitPromise = null;
let inflightRefreshPromise = null;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();
  const location = useLocation();
  const mountedRef = useRef(true);
  const pathnameRef = useRef(location.pathname);
  pathnameRef.current = location.pathname;

  const clearSession = useCallback(({ redirectToLogin = false } = {}) => {
    localStorage.removeItem('store_time');
    authInitPromise = null;
    if (mountedRef.current) {
      setUser(null);
    }
    if (redirectToLogin && !PUBLIC_PATHS.includes(pathnameRef.current)) {
      navigate('/login', { replace: true });
    }
  }, [navigate]);

  // Single-flight token refresh shared by proactive timer & 401/403 interceptor
  const refreshToken = useCallback(async ({ redirectOnFailure = false } = {}) => {
    if (inflightRefreshPromise) {
      return inflightRefreshPromise;
    }

    inflightRefreshPromise = (async () => {
      try {
        await axiosInstance.get('/authentication/refresh_user_tokens', {
          _skipAuthRefresh: true,
        });
        localStorage.setItem('store_time', Date.now().toString());
        return true;
      } catch (error) {
        clearSession({ redirectToLogin: redirectOnFailure });
        return false;
      } finally {
        inflightRefreshPromise = null;
      }
    })();

    return inflightRefreshPromise;
  }, [clearSession]);

  const fetchUserDetails = useCallback(async () => {
    const response = await axiosInstance.get('/authentication/get_user_details', {
      _skipAuthRefresh: true,
    });
    return response.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await axiosInstance.post(
        '/authentication/user_logout',
        null,
        { _skipAuthRefresh: true }
      );
    } finally {
      clearSession({ redirectToLogin: true });
    }
  }, [clearSession]);

  // Attach reactive 401/403 refresh-and-retry interceptor once
  useEffect(() => {
    const interceptorId = axiosInstance.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error?.config;
        const status = error?.response?.status;
        const url = originalRequest?.url || '';

        const isAuthEndpoint = AUTH_ENDPOINTS_NO_REFRESH.some((path) => url.includes(path));
        if (
          !originalRequest ||
          originalRequest._retry ||
          originalRequest._skipAuthRefresh ||
          isAuthEndpoint ||
          (status !== 401 && status !== 403)
        ) {
          return Promise.reject(error);
        }

        originalRequest._retry = true;
        const refreshed = await refreshToken({ redirectOnFailure: false });
        if (!refreshed) {
          return Promise.reject(error);
        }

        return axiosInstance(originalRequest);
      }
    );

    return () => {
      axiosInstance.interceptors.response.eject(interceptorId);
    };
  }, [refreshToken]);

  // Initial session recovery + proactive refresh timer
  useEffect(() => {
    mountedRef.current = true;

    const initializeAuth = async () => {
      if (!authInitPromise) {
        authInitPromise = (async () => {
          try {
            return await fetchUserDetails();
          } catch (err) {
            const status = err?.response?.status;
            if (status === 401 || status === 403) {
              const refreshed = await refreshToken({ redirectOnFailure: false });
              if (refreshed) {
                try {
                  return await fetchUserDetails();
                } catch {
                  return null;
                }
              }
            }
            return null;
          }
        })();
      }

      const authenticatedUser = await authInitPromise;
      // Allow future re-checks if unauthenticated so post-login flows aren't stuck
      if (!authenticatedUser) {
        authInitPromise = null;
      }

      if (!mountedRef.current) return;
      setUser(authenticatedUser);
      setLoading(false);
    };

    initializeAuth();

    const REFRESH_INTERVAL = 9 * 60 * 1000;
    const checkAndRefresh = () => {
      const storeTime = localStorage.getItem('store_time');
      if (!storeTime) return;
      const parsed = Number.parseInt(storeTime, 10);
      if (Number.isNaN(parsed)) return;

      if (Date.now() - parsed >= REFRESH_INTERVAL) {
        refreshToken({ redirectOnFailure: false });
      }
    };

    const timer = setInterval(checkAndRefresh, 60 * 1000);

    return () => {
      mountedRef.current = false;
      clearInterval(timer);
    };
  }, [fetchUserDetails, refreshToken]);

  return (
    <AuthContext.Provider
      value={{ user, setUser, logout, refreshToken, loading }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}