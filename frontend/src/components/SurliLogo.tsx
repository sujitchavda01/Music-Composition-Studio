import React from 'react';

interface SurliLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
}

export const SurliLogo: React.FC<SurliLogoProps> = ({ size = 'md', showSubtitle = true }) => {
  const iconSizes = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-12 h-12',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <div className="flex items-center space-x-3 select-none">
      {/* Surli Emblem: Swara / Resonator Core */}
      <div
        className={`${iconSizes[size]} relative rounded-xl bg-gradient-to-br from-amber-400 via-rose-500 to-indigo-600 p-[1.5px] shadow-lg shadow-amber-500/20 group hover:shadow-amber-500/40 transition-all`}
      >
        <div className="w-full h-full rounded-[10px] bg-[#0d0d14] flex items-center justify-center relative overflow-hidden">
          {/* Subtle harmonic wave backdrop */}
          <div className="absolute inset-0 bg-gradient-to-tr from-amber-500/10 via-purple-500/15 to-transparent opacity-80" />

          <svg
            className="w-5/6 h-5/6 relative z-10"
            viewBox="0 0 40 40"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Glowing resonant waves */}
            <path
              d="M6 20C9 12 13 10 16 20C19 30 23 28 26 20C29 12 33 14 36 20"
              stroke="url(#surli-gold)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M10 20C12 15 14 14 16 20C18 26 21 25 24 20C27 15 29 16 32 20"
              stroke="url(#surli-purple)"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeOpacity="0.75"
            />

            {/* Central harmonic nodes */}
            <circle cx="16" cy="20" r="2.2" fill="#F59E0B" />
            <circle cx="26" cy="20" r="1.8" fill="#EC4899" />
            <circle cx="20" cy="14" r="1.2" fill="#818CF8" />

            <defs>
              <linearGradient id="surli-gold" x1="6" y1="10" x2="36" y2="30" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FDE047" />
                <stop offset="0.5" stopColor="#F59E0B" />
                <stop offset="1" stopColor="#F43F5E" />
              </linearGradient>
              <linearGradient id="surli-purple" x1="10" y1="14" x2="32" y2="26" gradientUnits="userSpaceOnUse">
                <stop stopColor="#C084FC" />
                <stop offset="1" stopColor="#6366F1" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* Brand Typography */}
      <div className="flex flex-col">
        <div className="flex items-center space-x-2">
          <span
            className={`${textSizes[size]} font-black tracking-tight bg-gradient-to-r from-amber-300 via-pink-300 to-indigo-200 bg-clip-text text-transparent font-mono-daw`}
          >
            SURLI
          </span>
          <span className="text-[9px] font-mono-daw uppercase tracking-wider font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
            STUDIO
          </span>
        </div>
        {showSubtitle && (
          <span className="text-[10px] font-mono-daw text-slate-400 tracking-wider">
            AI Music Composition
          </span>
        )}
      </div>
    </div>
  );
};
