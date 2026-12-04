import { Card, CardContent } from '../ui/Card';

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <Card>
      <CardContent className="py-12 px-6 text-center max-w-lg mx-auto">
        {Icon && (
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-primary-light)] text-[var(--color-primary)]">
            <Icon className="h-6 w-6" aria-hidden="true" />
          </div>
        )}
        <h3 className="text-[17px] font-semibold text-[var(--color-text-primary)]">{title}</h3>
        {description && (
          <p className="mt-2 text-[14px] text-[var(--color-text-secondary)] leading-relaxed">
            {description}
          </p>
        )}
        {action && <div className="mt-6 flex justify-center">{action}</div>}
      </CardContent>
    </Card>
  );
}
