import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';

export function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this information from the server.',
  onRetry,
  action,
}) {
  return (
    <Card className="border-[var(--color-danger)]/30">
      <CardContent className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-[var(--color-danger-light)] text-[var(--color-danger)] shrink-0">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--color-text-primary)]">{title}</h3>
            <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">{message}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onRetry && (
            <Button variant="secondary" size="sm" onClick={onRetry}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
          )}
          {action}
        </div>
      </CardContent>
    </Card>
  );
}
