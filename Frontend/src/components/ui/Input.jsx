import { cn } from '../../utils/formatters';

export function Input({ label, id, error, hint, className = '', ...props }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-[14px] font-medium text-[var(--color-text-primary)]">
          {label}
        </label>
      )}
      <input
        id={id}
        className={cn(
          'w-full h-10 px-3.5 rounded-lg bg-[var(--color-surface)] text-[14px] text-[var(--color-text-primary)]',
          'border transition-colors duration-150 placeholder:text-[var(--color-text-muted)]',
          error
            ? 'border-[var(--color-danger)] focus:border-[var(--color-danger)]'
            : 'border-[var(--color-border-strong)] focus:border-[var(--color-primary)]',
          className
        )}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {error ? (
        <p className="text-[12px] text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[12px] text-[var(--color-text-secondary)]">{hint}</p>
      ) : null}
    </div>
  );
}

export function Textarea({ label, id, error, hint, className = '', ...props }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-[14px] font-medium text-[var(--color-text-primary)]">
          {label}
        </label>
      )}
      <textarea
        id={id}
        className={cn(
          'w-full p-3.5 rounded-lg bg-[var(--color-surface)] text-[15px] leading-relaxed text-[var(--color-text-primary)]',
          'border transition-colors duration-150 placeholder:text-[var(--color-text-muted)] resize-y',
          error
            ? 'border-[var(--color-danger)] focus:border-[var(--color-danger)]'
            : 'border-[var(--color-border-strong)] focus:border-[var(--color-primary)]',
          className
        )}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {error ? (
        <p className="text-[12px] text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[12px] text-[var(--color-text-secondary)]">{hint}</p>
      ) : null}
    </div>
  );
}

export function Select({ label, id, error, hint, children, className = '', ...props }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-[14px] font-medium text-[var(--color-text-primary)]">
          {label}
        </label>
      )}
      <select
        id={id}
        className={cn(
          'w-full h-10 px-3 rounded-lg bg-[var(--color-surface)] text-[14px] text-[var(--color-text-primary)]',
          'border border-[var(--color-border-strong)] focus:border-[var(--color-primary)] transition-colors duration-150',
          className
        )}
        aria-invalid={Boolean(error)}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <p className="text-[12px] text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[12px] text-[var(--color-text-secondary)]">{hint}</p>
      ) : null}
    </div>
  );
}
