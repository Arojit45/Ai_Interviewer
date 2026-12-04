import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CandidateContext } from './candidateContextValue';
import { registerUnauthorizedHandler } from '../services/api/httpClient';
import { authApi } from '../services/api/authApi';
import {
  clearAuthSession,
  getAuthToken,
  getAuthUser,
  getUserSettings,
  saveAuthSession,
  saveUserSettings,
} from './sessionRecovery';

export function CandidateProvider({ children }) {
  const queryClient = useQueryClient();
  const [accessToken, setAccessToken] = useState(() => getAuthToken());
  const [user, setUser] = useState(() => getAuthUser());
  const [settings, setSettingsState] = useState(() => getUserSettings());

  const logout = useCallback(() => {
    clearAuthSession();
    setAccessToken(null);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const setAuthSession = useCallback(
    (authResponse) => {
      if (!authResponse?.accessToken || !authResponse?.user) {
        return;
      }
      saveAuthSession(authResponse.accessToken, authResponse.user);
      setAccessToken(authResponse.accessToken);
      setUser(authResponse.user);
      queryClient.clear();
    },
    [queryClient]
  );

  useEffect(() => registerUnauthorizedHandler(logout), [logout]);

  // Keep user profile synchronized when an existing token is present on load
  useEffect(() => {
    if (!accessToken) return undefined;
    const controller = new AbortController();
    authApi
      .getMe(controller.signal)
      .then((freshUser) => {
        if (freshUser?.id) {
          saveAuthSession(accessToken, freshUser);
          setUser(freshUser);
        }
      })
      .catch(() => {
        // 401 is handled by httpClient unauthorizedHandler; network errors preserve local state
      });
    return () => controller.abort();
  }, [accessToken]);

  const updateSettings = useCallback((partial) => {
    const next = saveUserSettings(partial);
    setSettingsState(next);
    return next;
  }, []);

  const isAuthenticated = Boolean(accessToken && user);

  return (
    <CandidateContext.Provider
      value={{
        user,
        candidateId: user?.id || null,
        accessToken,
        isAuthenticated,
        setAuthSession,
        logout,
        settings,
        updateSettings,
      }}
    >
      {children}
    </CandidateContext.Provider>
  );
}
