export const queryKeys = {
  sessions: {
    all: ['sessions'],
    list: (params) => ['sessions', 'list', params],
    detail: (sessionId) => ['sessions', 'detail', sessionId],
  },
  questions: {
    list: (sessionId) => ['sessions', sessionId, 'questions'],
    current: (sessionId) => ['sessions', sessionId, 'questions', 'current'],
  },
  answers: {
    list: (sessionId) => ['sessions', sessionId, 'answers'],
    detail: (sessionId, answerId) => ['sessions', sessionId, 'answers', answerId],
  },
  evaluation: {
    status: (sessionId) => ['sessions', sessionId, 'evaluation-status'],
  },
  reports: {
    detail: (sessionId) => ['sessions', sessionId, 'report'],
  },
};
