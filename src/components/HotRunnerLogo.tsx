import { useState } from 'react';
import logoProAppsImg from '../assets/logo-pro-apps.png?inline';

interface HotRunnerLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function HotRunnerLogo({ size = 'md', className = '' }: HotRunnerLogoProps) {
  const [imgError, setImgError] = useState(false);

  const heightClass =
    size === 'sm' ? 'h-6 sm:h-7' : size === 'lg' ? 'h-9' : 'h-7';
  const iconSizeClass =
    size === 'sm' ? 'w-6 h-6 sm:w-7 sm:h-7' : size === 'lg' ? 'w-9 h-9' : 'w-7 h-7';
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
      {!imgError ? (
        <img
          src={logoProAppsImg}
          alt="Logo PRO Apps"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`${iconSizeClass} rounded-md object-contain shrink-0`}
        />
      ) : (
        <span
          aria-hidden="true"
          className={`${iconSizeClass} rounded-md bg-[#268977] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0`}
        >
          PA
        </span>
      )}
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
