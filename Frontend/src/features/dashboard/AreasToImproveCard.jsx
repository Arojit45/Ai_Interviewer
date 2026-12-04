import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Lightbulb } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';

export function AreasToImproveCard({ topImprovements }) {
  const items = topImprovements.slice(0, 3);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between gap-3 pb-2">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center">
            <Lightbulb className="h-4 w-4" aria-hidden="true" />
          </div>
          <CardTitle className="text-[17px]">Areas to Improve</CardTitle>
        </div>
        <Link
          to="/performance"
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] shrink-0"
        >
          Get Better Tips
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>

      <CardContent className="flex-1 pt-3">
        {items.length === 0 ? (
          <p className="text-[13px] text-[var(--color-text-secondary)] py-6">
            Improvement areas will appear here after your first evaluated report.
          </p>
        ) : (
          <ul className="space-y-3.5">
            {items.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-0.5 h-5 w-5 rounded-full bg-[#FFF4E0] text-[#D97706] flex items-center justify-center shrink-0">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="text-[13px] font-medium text-[var(--color-text-primary)] leading-snug">
                  {item}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
