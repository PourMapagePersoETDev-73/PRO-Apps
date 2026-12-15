interface HotRunnerLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function HotRunnerLogo({ size = 'md', className = '' }: HotRunnerLogoProps) {
  const heightClass =
    size === 'sm' ? 'h-5 sm:h-6' : size === 'lg' ? 'h-8' : 'h-6';
  const textClass =
    size === 'sm'
      ? 'text-[13px] sm:text-sm'
      : size === 'lg'
        ? 'text-lg'
        : 'text-sm';
  const subTextClass =
    size === 'sm'
      ? 'text-[7.5px]'
      : size === 'lg'
        ? 'text-[9.5px]'
        : 'text-[8px]';

  return (
    <span
      className={`inline-flex items-center gap-2 select-none ${heightClass} ${className}`}
      aria-label="PRO Apps"
    >
      <svg
        viewBox="0 0 36 32"
        className="h-full w-auto shrink-0"
        fill="none"
        aria-hidden="true"
      >
        <rect x="2" y="2" width="32" height="28" rx="6" fill="#0B192C" />
        {/* Manifold distribution bar */}
        <rect x="6" y="7" width="24" height="5" rx="1.5" fill="#0284C7" />
        {/* Dual hot runner nozzles */}
        <path
          d="M11 12H15V20L13 25L11 20V12Z"
          fill="#F97316"
        />
        <path
          d="M21 12H25V20L23 25L21 20V12Z"
          fill="#F97316"
        />
        {/* Melt channel highlight */}
        <circle cx="13" cy="9.5" r="1.2" fill="#E0F2FE" />
        <circle cx="23" cy="9.5" r="1.2" fill="#E0F2FE" />
        <path d="M13 9.5H23" stroke="#E0F2FE" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
      <span className="flex flex-col justify-center leading-none">
        <span className={`font-extrabold tracking-tight text-slate-900 ${textClass}`}>
          PRO <span className="text-sky-600">Apps</span>
        </span>
        <span className={`font-bold uppercase tracking-wider text-slate-500 mt-0.5 ${subTextClass}`}>
          Ingénierie
        </span>
      </span>
    </span>
  );
}
