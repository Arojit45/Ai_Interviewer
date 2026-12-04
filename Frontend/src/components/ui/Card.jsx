import { cn } from '../../utils/formatters';

export function Card({ className = '', children, ...props }) {
  return (
    <div
      className={cn(
        'bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl shadow-[0_4px_20px_-8px_rgba(91,79,233,0.08)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className = '', children }) {
  return <div className={cn('px-6 pt-6 pb-3', className)}>{children}</div>;
}

export function CardTitle({ className = '', children }) {
  return (
    <h2 className={cn('text-[16px] font-semibold text-[var(--color-text-primary)] leading-snug', className)}>
      {children}
    </h2>
  );
}

export function CardDescription({ className = '', children }) {
  return (
    <p className={cn('mt-1 text-[13px] text-[var(--color-text-secondary)]', className)}>
      {children}
    </p>
  );
}

export function CardContent({ className = '', children }) {
  return <div className={cn('px-6 pb-6', className)}>{children}</div>;
}
