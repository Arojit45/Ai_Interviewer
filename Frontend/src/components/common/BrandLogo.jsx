export function BrandLogo({ showSubtitle = true, size = 'md' }) {
  const iconBox = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';

  return (
    <div className="inline-flex items-center gap-2.5">
      <div
        className={`${iconBox} rounded-xl bg-gradient-to-br from-[#5B4FE9] to-[#7465F5] text-white flex items-center justify-center shadow-xs shrink-0`}
        aria-hidden="true"
      >
        {/* Crisp audio-wave brand icon matching AI Mock Interview */}
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="9" width="2.5" height="6" rx="1.25" fill="currentColor" opacity="0.85" />
          <rect x="7.5" y="5" width="2.5" height="14" rx="1.25" fill="currentColor" />
          <rect x="12" y="3" width="2.5" height="18" rx="1.25" fill="currentColor" />
          <rect x="16.5" y="6.5" width="2.5" height="11" rx="1.25" fill="currentColor" />
          <rect x="21" y="10" width="2" height="4" rx="1" fill="currentColor" opacity="0.85" />
        </svg>
      </div>
      <div>
        <span className="text-[15px] font-bold tracking-tight text-[var(--color-text-primary)] block leading-tight">
          AI Mock Interview
        </span>
        {showSubtitle && (
          <span className="text-[11px] font-medium text-[var(--color-text-secondary)] block leading-tight">
            Voice Interview Studio
          </span>
        )}
      </div>
    </div>
  );
}
