import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, PlayCircle, Sparkles } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { ErrorState } from '../../components/feedback/ErrorState';
import {
  DIFFICULTY_OPTIONS,
  INTERVIEW_TOPICS,
  QUESTION_COUNT_PRESETS,
} from '../../constants/interview';
import { sessionsApi } from '../../services/api/sessionsApi';
import { queryKeys } from '../../services/api/queryKeys';
import { setActiveSessionId } from '../../store/sessionRecovery';
import { cn } from '../../utils/formatters';

const SUGGESTED_ROLES = [
  'Senior Java Backend Engineer',
  'Fullstack React & Spring Developer',
  'Frontend React Engineer',
  'Software Engineer',
];

export default function InterviewSetupPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [targetRole, setTargetRole] = useState('Backend Software Engineer');
  const [selectedTopics, setSelectedTopics] = useState(['Java', 'Spring Boot']);
  const [difficulty, setDifficulty] = useState('MEDIUM');
  const [questionCount, setQuestionCount] = useState(5);
  const [validationErrors, setValidationErrors] = useState({});

  const createAndStartMutation = useMutation({
    mutationFn: async (payload) => {
      const created = await sessionsApi.createSession(payload);
      const started = await sessionsApi.startSession(created.id);
      return started;
    },
    onSuccess: (session) => {
      setActiveSessionId(session.id);
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions.all });
      navigate(`/interview/${session.id}`);
    },
  });

  const toggleTopic = (topicId) => {
    setValidationErrors((prev) => ({ ...prev, topics: undefined }));
    setSelectedTopics((prev) => {
      if (prev.includes(topicId)) {
        return prev.filter((t) => t !== topicId);
      }
      if (prev.length >= 10) {
        return prev;
      }
      return [...prev, topicId];
    });
  };

  const validate = () => {
    const errors = {};
    if (!targetRole.trim()) {
      errors.targetRole = 'Please enter a target role (for example, Senior Java Engineer).';
    } else if (targetRole.trim().length > 120) {
      errors.targetRole = 'Target role must be 120 characters or fewer.';
    }

    if (selectedTopics.length === 0) {
      errors.topics = 'Select at least 1 topic for your interview.';
    } else if (selectedTopics.length > 10) {
      errors.topics = 'You can select up to 10 topics.';
    }

    const numericCount = Number(questionCount);
    if (!Number.isInteger(numericCount) || numericCount < 1 || numericCount > 20) {
      errors.questionCount = 'Question count must be between 1 and 20.';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    createAndStartMutation.mutate({
      targetRole: targetRole.trim(),
      topics: selectedTopics,
      difficulty,
      questionCount: Number(questionCount),
    });
  };

  const estimatedMinutes = Math.max(3, Number(questionCount || 1) * 3);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-[28px] font-bold tracking-tight text-[var(--color-text-primary)]">
          Configure Mock Interview
        </h1>
        <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
          Select your target role, technical topics, difficulty level, and session length.
        </p>
      </header>

      {createAndStartMutation.isError && (
        <ErrorState
          title="Could not create interview session"
          message={createAndStartMutation.error?.message}
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* Target Role */}
          <Card>
            <CardHeader>
              <CardTitle>1. Target Role</CardTitle>
              <CardDescription>
                Used to tailor question context and evaluation expectations.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                id="target-role-input"
                label="Role title"
                value={targetRole}
                onChange={(e) => {
                  setTargetRole(e.target.value);
                  setValidationErrors((prev) => ({ ...prev, targetRole: undefined }));
                }}
                placeholder="e.g., Senior Java Backend Engineer"
                error={validationErrors.targetRole}
                maxLength={120}
              />
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_ROLES.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      setTargetRole(role);
                      setValidationErrors((prev) => ({ ...prev, targetRole: undefined }));
                    }}
                    className={cn(
                      'px-2.5 py-1 rounded-md text-[12px] font-medium border transition-colors duration-150 cursor-pointer',
                      targetRole === role
                        ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)] border-[var(--color-primary)]/30'
                        : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:text-[var(--color-text-primary)]'
                    )}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Technical Topics */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle>2. Select Interview Topics</CardTitle>
                <CardDescription>
                  Choose one or more subjects. Questions are balanced across your selection.
                </CardDescription>
              </div>
              <Badge tone="primary">{selectedTopics.length} selected</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {INTERVIEW_TOPICS.map((topic) => {
                  const isSelected = selectedTopics.includes(topic.id);
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => toggleTopic(topic.id)}
                      aria-pressed={isSelected}
                      className={cn(
                        'text-left p-3.5 rounded-xl border transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-2',
                        isSelected
                          ? 'bg-[var(--color-primary-light)]/70 border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]/30'
                          : 'bg-[var(--color-surface)] border-[var(--color-border)] hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-secondary)]/50'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-text-muted)] block">
                            {topic.category}
                          </span>
                          <span className="text-[14px] font-semibold text-[var(--color-text-primary)] mt-0.5 block">
                            {topic.label}
                          </span>
                        </div>
                        <span
                          className={cn(
                            'h-5 w-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5',
                            isSelected
                              ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white'
                              : 'border-[var(--color-border-strong)] bg-[var(--color-surface)]'
                          )}
                        >
                          {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        </span>
                      </div>
                      <span className="text-[12px] text-[var(--color-text-secondary)] leading-snug">
                        {topic.description}
                      </span>
                    </button>
                  );
                })}
              </div>
              {validationErrors.topics && (
                <p className="text-[13px] text-[var(--color-danger)]" role="alert">
                  {validationErrors.topics}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Difficulty & Question Count */}
          <Card>
            <CardHeader>
              <CardTitle>3. Difficulty & Session Length</CardTitle>
              <CardDescription>
                Tailor depth and question count to match your study session.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <span className="block text-[14px] font-medium text-[var(--color-text-primary)] mb-2">
                  Difficulty Level
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {DIFFICULTY_OPTIONS.map((opt) => {
                    const active = difficulty === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDifficulty(opt.value)}
                        aria-pressed={active}
                        className={cn(
                          'p-3.5 rounded-xl border text-left transition-colors duration-150 cursor-pointer',
                          active
                            ? 'bg-[var(--color-primary-light)]/70 border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]/30'
                            : 'bg-[var(--color-surface)] border-[var(--color-border)] hover:border-[var(--color-border-strong)]'
                        )}
                      >
                        <span className="text-[14px] font-semibold text-[var(--color-text-primary)] block">
                          {opt.label}
                        </span>
                        <span className="text-[12px] text-[var(--color-text-secondary)] mt-1 block leading-snug">
                          {opt.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <span className="block text-[14px] font-medium text-[var(--color-text-primary)] mb-2">
                    Quick Question Presets
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {QUESTION_COUNT_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setQuestionCount(preset);
                          setValidationErrors((prev) => ({ ...prev, questionCount: undefined }));
                        }}
                        className={cn(
                          'h-10 px-4 rounded-lg text-[14px] font-medium border transition-colors duration-150 cursor-pointer',
                          Number(questionCount) === preset
                            ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                            : 'bg-[var(--color-surface)] text-[var(--color-text-primary)] border-[var(--color-border-strong)] hover:bg-[var(--color-surface-secondary)]'
                        )}
                      >
                        {preset} Qs
                      </button>
                    ))}
                  </div>
                </div>

                <Input
                  id="question-count-input"
                  label="Custom question count (1–20)"
                  type="number"
                  min={1}
                  max={20}
                  value={questionCount}
                  onChange={(e) => {
                    setQuestionCount(e.target.value);
                    setValidationErrors((prev) => ({ ...prev, questionCount: undefined }));
                  }}
                  error={validationErrors.questionCount}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Summary Panel */}
        <Card className="lg:sticky lg:top-8">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              <CardTitle>Interview Summary</CardTitle>
            </div>
            <CardDescription>Review your setup before entering the interview room.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="space-y-3 text-[14px]">
              <div className="flex justify-between gap-3 py-2 border-b border-[var(--color-border)]">
                <dt className="text-[var(--color-text-secondary)]">Target Role</dt>
                <dd className="font-medium text-[var(--color-text-primary)] text-right">
                  {targetRole.trim() || 'Not specified'}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2 border-b border-[var(--color-border)]">
                <dt className="text-[var(--color-text-secondary)]">Difficulty</dt>
                <dd className="font-medium text-[var(--color-text-primary)]">{difficulty}</dd>
              </div>
              <div className="flex justify-between gap-3 py-2 border-b border-[var(--color-border)]">
                <dt className="text-[var(--color-text-secondary)]">Questions</dt>
                <dd className="font-medium text-[var(--color-text-primary)]">
                  {questionCount} (~{estimatedMinutes} min)
                </dd>
              </div>
              <div className="py-2">
                <dt className="text-[var(--color-text-secondary)] mb-2">Selected Topics</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {selectedTopics.length === 0 ? (
                    <span className="text-[13px] text-[var(--color-text-muted)]">None selected</span>
                  ) : (
                    selectedTopics.map((t) => (
                      <Badge key={t} tone="primary">
                        {t}
                      </Badge>
                    ))
                  )}
                </dd>
              </div>
            </dl>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              loading={createAndStartMutation.isPending}
            >
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              Start Interview
            </Button>

            <p className="text-[12px] text-[var(--color-text-secondary)] leading-relaxed text-center">
              Questions are read aloud using browser speech synthesis. You can edit any captured
              transcript or type manually at any time.
            </p>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
