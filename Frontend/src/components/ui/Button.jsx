import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/formatters';

const VARIANTS = {
  primary:
    'bg-gradient-to-r from-[#5B4FE9] to-[#6B5DF2] text-white hover:from-[#4A3ED6] hover:to-[#5B4FE9] border border-transparent shadow-[0_6px_18px_-6px_rgba(91,79,233,0.45)]',
  secondary:
    'bg-[var(--color-surface)] text-[var(--color-text-primary)] border border-[var(--color-border-strong)] hover:bg-[var(--color-surface-secondary)]',
  ghost:
    'bg-transparent text-[var(--color-text-secondary)] border border-transparent hover:bg-[var(--color-primary-light)] hover:text-[var(--color-primary)]',
  danger:
    'bg-[var(--color-danger)] text-white hover:bg-[#c93b3b] border border-transparent shadow-xs',
  dangerOutline:
    'bg-[var(--color-surface)] text-[var(--color-danger)] border border-[var(--color-danger)]/35 hover:bg-[var(--color-danger-light)]',
};

const SIZES = {
  sm: 'h-9 px-3.5 text-[13px] gap-1.5',
  md: 'h-10 px-4 text-[14px] gap-2',
  lg: 'h-11 px-6 text-[15px] gap-2',
};

export function Button({
  type = 'button',
  variant = 'primary',
  size = 'md',
  pill = false,
  loading = false,
  disabled = false,
  className = '',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer select-none',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        pill ? 'rounded-full' : 'rounded-xl',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}
