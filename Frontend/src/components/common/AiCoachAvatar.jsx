export function AiCoachAvatar({ size = 'md', isSpeaking = false }) {
  const dims = size === 'sm' ? 'h-12 w-12' : size === 'lg' ? 'h-24 w-24' : 'h-16 w-16';

  return (
    <div
      className={`${dims} relative rounded-2xl bg-gradient-to-b from-[#EEF1FF] to-[#E1E5FD] border border-[#D4DAFA] flex items-center justify-center shrink-0 overflow-hidden`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 80 80" className="w-[88%] h-[88%]" fill="none">
        {/* Headphone band */}
        <path
          d="M17 41C17 26.5 27.3 16 40 16C52.7 16 63 26.5 63 41"
          stroke="#5B4FE9"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        {/* Left & Right Earcups */}
        <rect x="11" y="34" width="8" height="16" rx="4" fill="#4A3ED6" />
        <rect x="61" y="34" width="8" height="16" rx="4" fill="#4A3ED6" />
        {/* Head */}
        <rect x="20" y="22" width="40" height="34" rx="14" fill="#FFFFFF" stroke="#CFD6F7" strokeWidth="2" />
        {/* Visor */}
        <rect x="25" y="29" width="30" height="18" rx="9" fill="#131B2E" />
        {/* Friendly Eyes */}
        <circle cx="34" cy="37" r="2.6" fill="#70A5FF" />
        <circle cx="46" cy="37" r="2.6" fill="#70A5FF" />
        {/* Smile */}
        <path
          d={isSpeaking ? 'M35 42.5C37 44.8 43 44.8 45 42.5' : 'M36 42.5C38 43.8 42 43.8 44 42.5'}
          stroke="#70A5FF"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Shoulders */}
        <path
          d="M22 72C22 62.6 30 58 40 58C50 58 58 62.6 58 72"
          fill="#FFFFFF"
          stroke="#CFD6F7"
          strokeWidth="2"
        />
        <circle cx="40" cy="65" r="3" fill="#5B4FE9" opacity="0.85" />
      </svg>
    </div>
  );
}
