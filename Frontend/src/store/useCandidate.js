import { useContext } from 'react';
import { CandidateContext } from './candidateContextValue';

export function useCandidate() {
  const ctx = useContext(CandidateContext);
  if (!ctx) {
    throw new Error('useCandidate must be used within CandidateProvider');
  }
  return ctx;
}
