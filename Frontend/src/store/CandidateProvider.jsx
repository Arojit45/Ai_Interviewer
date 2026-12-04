import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CandidateContext } from './candidateContextValue';
import {
  getCandidateId,
  getUserSettings,
  saveUserSettings,
  setActiveSessionId,
  setCandidateId as persistCandidateId,
} from './sessionRecovery';

export function CandidateProvider({ children }) {
  const queryClient = useQueryClient();
  const [candidateId, setCandidateIdState] = useState(() => getCandidateId());
  const [settings, setSettingsState] = useState(() => getUserSettings());

  const updateCandidateId = useCallback(
    (nextId) => {
      const saved = persistCandidateId(nextId);
      setCandidateIdState(saved);
      setActiveSessionId(null);
      queryClient.clear();
      return saved;
    },
    [queryClient]
  );

  const updateSettings = useCallback((partial) => {
    const next = saveUserSettings(partial);
    setSettingsState(next);
    return next;
  }, []);

  return (
    <CandidateContext.Provider
      value={{
        candidateId,
        updateCandidateId,
        settings,
        updateSettings,
      }}
    >
      {children}
    </CandidateContext.Provider>
  );
}
