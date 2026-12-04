import { Card, CardContent } from '../../components/ui/Card';

export function MotivationCard({ averageScore, completedCount }) {
  let heading = "You're on the right track!";
  let subtitle = 'Keep practicing to achieve your goals.';

  if (completedCount === 0) {
    heading = 'Evaluation in progress';
    subtitle = 'Your personalized readiness summary will update shortly.';
  } else if (averageScore !== null && averageScore >= 80) {
    heading = 'Strong interview momentum!';
    subtitle = 'Try Hard difficulty or System Design to push further.';
  } else if (averageScore !== null && averageScore < 45) {
    heading = 'Every session builds clarity!';
    subtitle = 'Review feedback tips and try another focused session.';
  }

  return (
    <Card className="h-full relative overflow-hidden border-[var(--color-primary)]/15 bg-gradient-to-br from-[#F2F1FF] via-[#F6F5FF] to-[#E8EBFF]">
      <div
        className="pointer-events-none absolute -top-8 -right-8 h-28 w-28 rounded-full bg-[#7C6FF7]/15 blur-xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-10 -left-10 h-28 w-28 rounded-full bg-[#5B4FE9]/12 blur-xl"
        aria-hidden="true"
      />

      <CardContent className="relative h-full py-7 flex flex-col items-center justify-center text-center">
        {/* Crisp target bullseye illustration */}
        <svg viewBox="0 0 64 64" className="h-14 w-14 mb-3.5" aria-hidden="true">
          <circle cx="32" cy="34" r="22" fill="#FFFFFF" stroke="#5B4FE9" strokeWidth="4" />
          <circle cx="32" cy="34" r="14" fill="#EEF0FF" stroke="#6E63F2" strokeWidth="4" />
          <circle cx="32" cy="34" r="6" fill="#5B4FE9" />
          {/* Arrow */}
          <line x1="32" y1="34" x2="52" y2="14" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="52,14 44,15 51,22" fill="#5B4FE9" />
        </svg>

        <h2 className="text-[18px] font-bold text-[var(--color-text-primary)] leading-snug">
          {heading}
        </h2>
        <p className="mt-1.5 text-[13px] text-[var(--color-text-secondary)] max-w-[240px]">
          {subtitle}
        </p>
      </CardContent>
    </Card>
  );
}
