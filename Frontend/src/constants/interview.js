export const INTERVIEW_TOPICS = [
  {
    id: 'Java',
    label: 'Java',
    category: 'Core Language',
    description: 'Concurrency, JVM internals, collections, immutability',
  },
  {
    id: 'Spring Boot',
    label: 'Spring Boot',
    category: 'Backend Framework',
    description: 'Auto-configuration, JPA, transactions, security',
  },
  {
    id: 'React',
    label: 'React',
    category: 'Frontend UI',
    description: 'Hooks, reconciliation, rendering performance',
  },
  {
    id: 'JavaScript',
    label: 'JavaScript',
    category: 'Web Language',
    description: 'Event loop, closures, prototypes, async flows',
  },
  {
    id: 'SQL',
    label: 'SQL',
    category: 'Databases',
    description: 'Joins, B-Tree indexing, isolation levels, tuning',
  },
  {
    id: 'Data Structures and Algorithms',
    label: 'Data Structures & Algorithms',
    category: 'Problem Solving',
    description: 'Complexity tradeoffs, caches, graphs, heaps',
  },
  {
    id: 'System Design',
    label: 'System Design',
    category: 'Architecture',
    description: 'Scalability, idempotency, rate limiting, async queues',
  },
  {
    id: 'Behavioral',
    label: 'Behavioral',
    category: 'Collaboration',
    description: 'STAR stories, technical conflicts, incident ownership',
  },
  {
    id: 'HR',
    label: 'HR',
    category: 'Alignment',
    description: 'Motivation, prioritization, feedback, growth goals',
  },
];

export const DIFFICULTY_OPTIONS = [
  { value: 'EASY', label: 'Easy', hint: 'Foundational concepts and clear explanations' },
  { value: 'MEDIUM', label: 'Medium', hint: 'Practical production scenarios and tradeoffs' },
  { value: 'HARD', label: 'Hard', hint: 'Deep internals, edge cases, and scale architecture' },
];

export const QUESTION_COUNT_PRESETS = [3, 5, 8, 10];

export const SESSION_STATUS = {
  CREATED: 'CREATED',
  IN_PROGRESS: 'IN_PROGRESS',
  EVALUATION_PENDING: 'EVALUATION_PENDING',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  FAILED: 'FAILED',
};

export const VOICE_STATES = {
  IDLE: 'IDLE',
  SPEAKING: 'SPEAKING',
  LISTENING: 'LISTENING',
  PROCESSING: 'PROCESSING',
  REVIEWING: 'REVIEWING',
  ERROR: 'ERROR',
  COMPLETED: 'COMPLETED',
};
