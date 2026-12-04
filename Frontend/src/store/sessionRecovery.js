const KEYS = {
  CANDIDATE_ID: 'prepvoice.candidateId',
  ACTIVE_SESSION_ID: 'prepvoice.activeSessionId',
  DRAFT_PREFIX: 'prepvoice.draft.',
  SETTINGS: 'prepvoice.settings',
};

const DEFAULT_CANDIDATE_ID = import.meta.env.VITE_DEFAULT_CANDIDATE_ID || 'demo-candidate';

const DEFAULT_SETTINGS = {
  autoReadQuestions: true,
  speechRate: 1.0,
  preferredVoiceUri: '',
};

export function getCandidateId() {
  try {
    const stored = window.localStorage.getItem(KEYS.CANDIDATE_ID);
    if (stored && stored.trim()) {
      return stored.trim();
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return DEFAULT_CANDIDATE_ID;
}

export function setCandidateId(candidateId) {
  const sanitized = (candidateId || '').trim();
  if (!sanitized) return DEFAULT_CANDIDATE_ID;
  try {
    window.localStorage.setItem(KEYS.CANDIDATE_ID, sanitized);
  } catch {
    // Ignore storage errors
  }
  return sanitized;
}

export function getActiveSessionId() {
  try {
    return window.localStorage.getItem(KEYS.ACTIVE_SESSION_ID) || null;
  } catch {
    return null;
  }
}

export function setActiveSessionId(sessionId) {
  try {
    if (sessionId) {
      window.localStorage.setItem(KEYS.ACTIVE_SESSION_ID, sessionId);
    } else {
      window.localStorage.removeItem(KEYS.ACTIVE_SESSION_ID);
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearActiveSessionIdIfMatches(sessionId) {
  if (getActiveSessionId() === sessionId) {
    setActiveSessionId(null);
  }
}

export function getAnswerDraft(sessionId, questionId) {
  if (!sessionId || !questionId) return null;
  try {
    const raw = window.localStorage.getItem(`${KEYS.DRAFT_PREFIX}${sessionId}.${questionId}`);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveAnswerDraft(sessionId, questionId, draft) {
  if (!sessionId || !questionId) return;
  try {
    window.localStorage.setItem(
      `${KEYS.DRAFT_PREFIX}${sessionId}.${questionId}`,
      JSON.stringify({
        transcript: draft.transcript || '',
        durationSeconds: draft.durationSeconds || 0,
        idempotencyKey: draft.idempotencyKey || '',
        updatedAt: Date.now(),
      })
    );
  } catch {
    // Ignore quota errors
  }
}

export function clearAnswerDraft(sessionId, questionId) {
  if (!sessionId || !questionId) return;
  try {
    window.localStorage.removeItem(`${KEYS.DRAFT_PREFIX}${sessionId}.${questionId}`);
  } catch {
    // Ignore storage errors
  }
}

export function getUserSettings() {
  try {
    const raw = window.localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveUserSettings(partial) {
  const next = { ...getUserSettings(), ...partial };
  try {
    window.localStorage.setItem(KEYS.SETTINGS, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}
