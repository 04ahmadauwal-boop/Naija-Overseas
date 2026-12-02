/** Square brand mark on its own (forest square, marigold cap). */
export function LogoMark({ className = "w-9 h-9", dark = false }) {
  const line = dark ? "#214a36" : "#f6f2e9";
  return (
    <div className={`${className} ${dark ? "bg-paper" : "bg-green-700"} flex items-center justify-center shrink-0`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" className="w-[64%] h-[64%]">
        <circle cx="12" cy="16" r="7" stroke={line} strokeWidth="1.5" fill="none" />
        <path d="M5.2 16 Q8.6 13.4 12 16 Q15.4 18.6 18.8 16" stroke={line} strokeWidth="1.1" strokeOpacity="0.6" fill="none" />
        <path d="M12 9 C10.3 12.5 10.3 19.5 12 23" stroke={line} strokeWidth="1.1" strokeOpacity="0.6" fill="none" />
        <polygon points="12,1 20,5.2 12,9.4 4,5.2" fill="#f4b81f" />
        <line x1="20" y1="5.2" x2="20" y2="10.6" stroke="#f4b81f" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export default function Logo({ variant = 'light', size = 'md' }) {
  const isDark = variant === 'dark';

  const iconCls = { sm: 'w-8 h-8', md: 'w-9 h-9', lg: 'w-10 h-10' }[size] || 'w-9 h-9';
  const textCls = { sm: 'text-[15px]', md: 'text-[17px]', lg: 'text-[19px]' }[size] || 'text-[17px]';

  return (
    <div className="flex items-center gap-2.5 shrink-0">

      {/* Mark — flat forest square, marigold cap */}
      <div className={`${iconCls} ${isDark ? 'bg-paper' : 'bg-green-700'} flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 24 24" fill="none" className="w-[64%] h-[64%]" aria-hidden="true">
          <circle cx="12" cy="16" r="7" stroke={isDark ? '#214a36' : '#f6f2e9'} strokeWidth="1.5" fill="none" />
          <path d="M5.2 16 Q8.6 13.4 12 16 Q15.4 18.6 18.8 16" stroke={isDark ? '#214a36' : '#f6f2e9'} strokeWidth="1.1" strokeOpacity="0.6" fill="none" />
          <path d="M12 9 C10.3 12.5 10.3 19.5 12 23" stroke={isDark ? '#214a36' : '#f6f2e9'} strokeWidth="1.1" strokeOpacity="0.6" fill="none" />
          <polygon points="12,1 20,5.2 12,9.4 4,5.2" fill="#f4b81f" />
          <line x1="20" y1="5.2" x2="20" y2="10.6" stroke="#f4b81f" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      </div>

      {/* Wordmark */}
      <div className="flex flex-col leading-none gap-1">
        <span className={`text-[9px] font-semibold tracking-[0.3em] uppercase ${isDark ? 'text-white/60' : 'text-gray-500'}`}>
          Education
        </span>
        <span className={`font-display ${textCls} font-semibold tracking-[-0.015em] ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Naija <span className="italic font-normal">&amp;</span> Overseas
        </span>
      </div>

    </div>
  );
}
