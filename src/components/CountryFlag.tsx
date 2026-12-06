interface CountryFlagProps {
  countryId: string;
  className?: string;
}

export function CountryFlag({ countryId, className = 'w-6 h-4' }: CountryFlagProps) {
  const base = `${className} rounded-[3px] shrink-0 overflow-hidden shadow-xs ring-1 ring-black/10 dark:ring-white/15`;

  switch (countryId) {
    case 'ma':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="24" fill="#c1272d" />
          <polygon
            points="18,6 19.6,10.8 24.6,10.8 20.5,13.8 22.1,18.6 18,15.6 13.9,18.6 15.5,13.8 11.4,10.8 16.4,10.8"
            fill="none"
            stroke="#006233"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'dz':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="18" height="24" fill="#006233" />
          <rect x="18" width="18" height="24" fill="#ffffff" />
          <circle cx="18" cy="12" r="5.5" fill="#d21034" />
          <circle cx="19.6" cy="12" r="4.4" fill="#ffffff" />
          <path d="M18 12 A 4.4 4.4 0 0 1 19.6 8.3 A 5.5 5.5 0 0 0 18 12" fill="#d21034" />
          <polygon points="20.4,9.9 21.1,11.6 22.9,11.6 21.5,12.6 22,14.3 20.4,13.3 18.8,14.3 19.3,12.6 17.9,11.6 19.7,11.6" fill="#d21034" />
        </svg>
      );
    case 'tn':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="24" fill="#e70013" />
          <circle cx="18" cy="12" r="6.5" fill="#ffffff" />
          <circle cx="18.3" cy="12" r="4.4" fill="#e70013" />
          <circle cx="19.6" cy="12" r="3.5" fill="#ffffff" />
          <polygon points="20.2,10.2 20.8,11.6 22.3,11.6 21.1,12.5 21.5,13.9 20.2,13.1 18.9,13.9 19.3,12.5 18.1,11.6 19.6,11.6" fill="#e70013" />
        </svg>
      );
    case 'ly':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="6" fill="#e70013" />
          <rect y="6" width="36" height="12" fill="#111111" />
          <rect y="18" width="36" height="6" fill="#239e46" />
          <circle cx="17.5" cy="12" r="3.4" fill="#ffffff" />
          <circle cx="18.6" cy="12" r="2.8" fill="#111111" />
          <polygon points="20.4,10.6 20.8,11.7 22,11.7 21,12.3 21.4,13.4 20.4,12.7 19.4,13.4 19.8,12.3 18.8,11.7 20,11.7" fill="#ffffff" />
        </svg>
      );
    case 'eg':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="8" fill="#ce1126" />
          <rect y="8" width="36" height="8" fill="#ffffff" />
          <rect y="16" width="36" height="8" fill="#111111" />
          <rect x="16.5" y="9.5" width="3" height="5" rx="0.6" fill="#c09300" />
        </svg>
      );
    case 'jo':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="8" fill="#111111" />
          <rect y="8" width="36" height="8" fill="#ffffff" />
          <rect y="16" width="36" height="8" fill="#007a3d" />
          <polygon points="0,0 16,12 0,24" fill="#ce1126" />
          <circle cx="5.5" cy="12" r="1.7" fill="#ffffff" />
        </svg>
      );
    case 'lb':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="6" fill="#ed1c24" />
          <rect y="6" width="36" height="12" fill="#ffffff" />
          <rect y="18" width="36" height="6" fill="#ed1c24" />
          <polygon points="18,7 13,15.5 23,15.5" fill="#00a651" />
          <rect x="17" y="15" width="2" height="2" fill="#00a651" />
        </svg>
      );
    case 'sy':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="8" fill="#ce1126" />
          <rect y="8" width="36" height="8" fill="#ffffff" />
          <rect y="16" width="36" height="8" fill="#111111" />
          <circle cx="13" cy="12" r="1.7" fill="#007a3d" />
          <circle cx="23" cy="12" r="1.7" fill="#007a3d" />
        </svg>
      );
    case 'iq':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="8" fill="#ce1126" />
          <rect y="8" width="36" height="8" fill="#ffffff" />
          <rect y="16" width="36" height="8" fill="#111111" />
          <rect x="11" y="11" width="14" height="2" rx="0.5" fill="#007a3d" />
        </svg>
      );
    case 'sa':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="24" fill="#006c35" />
          <rect x="9" y="8" width="18" height="3" rx="1" fill="#ffffff" />
          <rect x="8" y="14.5" width="20" height="1.5" rx="0.7" fill="#ffffff" />
        </svg>
      );
    case 'ae':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect x="9" width="27" height="8" fill="#00732f" />
          <rect x="9" y="8" width="27" height="8" fill="#ffffff" />
          <rect x="9" y="16" width="27" height="8" fill="#111111" />
          <rect width="9" height="24" fill="#ff0000" />
        </svg>
      );
    case 'kw':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="8" fill="#007a3d" />
          <rect y="8" width="36" height="8" fill="#ffffff" />
          <rect y="16" width="36" height="8" fill="#ce1126" />
          <polygon points="0,0 10,8 10,16 0,24" fill="#111111" />
        </svg>
      );
    case 'qa':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="24" fill="#8d1b3d" />
          <polygon points="0,0 11,0 13,2.4 11,4.8 13,7.2 11,9.6 13,12 11,14.4 13,16.8 11,19.2 13,21.6 11,24 0,24" fill="#ffffff" />
        </svg>
      );
    case 'om':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect x="10" width="26" height="8" fill="#ffffff" />
          <rect x="10" y="8" width="26" height="8" fill="#db161b" />
          <rect x="10" y="16" width="26" height="8" fill="#008000" />
          <rect width="10" height="24" fill="#db161b" />
          <circle cx="5" cy="5.5" r="2" fill="#ffffff" />
        </svg>
      );
    case 'bh':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="24" fill="#ce1126" />
          <polygon points="0,0 10,0 14,2.4 10,4.8 14,7.2 10,9.6 14,12 10,14.4 14,16.8 10,19.2 14,21.6 10,24 0,24" fill="#ffffff" />
        </svg>
      );
    case 'ye':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="8" fill="#ce1126" />
          <rect y="8" width="36" height="8" fill="#ffffff" />
          <rect y="16" width="36" height="8" fill="#111111" />
        </svg>
      );
    case 'fr':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="12" height="24" fill="#002654" />
          <rect x="12" width="12" height="24" fill="#ffffff" />
          <rect x="24" width="12" height="24" fill="#ce1126" />
        </svg>
      );
    case 'ca':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="9" height="24" fill="#d80621" />
          <rect x="9" width="18" height="24" fill="#ffffff" />
          <rect x="27" width="9" height="24" fill="#d80621" />
          <polygon points="18,6 20,10.5 23,10 21,13 22.5,15.5 18.8,15 18.8,18.5 17.2,18.5 17.2,15 13.5,15.5 15,13 13,10 16,10.5" fill="#d80621" />
        </svg>
      );
    case 'gb':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="24" fill="#012169" />
          <path d="M0,0 L36,24 M36,0 L0,24" stroke="#ffffff" strokeWidth="4.5" />
          <path d="M0,0 L36,24 M36,0 L0,24" stroke="#c8102e" strokeWidth="2.2" />
          <path d="M18,0 V24 M0,12 H36" stroke="#ffffff" strokeWidth="6.5" />
          <path d="M18,0 V24 M0,12 H36" stroke="#c8102e" strokeWidth="3.8" />
        </svg>
      );
    case 'us':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="24" fill="#ffffff" />
          <rect y="0" width="36" height="2.4" fill="#b22234" />
          <rect y="4.8" width="36" height="2.4" fill="#b22234" />
          <rect y="9.6" width="36" height="2.4" fill="#b22234" />
          <rect y="14.4" width="36" height="2.4" fill="#b22234" />
          <rect y="19.2" width="36" height="2.4" fill="#b22234" />
          <rect y="21.6" width="36" height="2.4" fill="#b22234" />
          <rect width="16" height="12.5" fill="#3c3b6e" />
          <circle cx="4" cy="3.5" r="0.9" fill="#ffffff" />
          <circle cx="8" cy="3.5" r="0.9" fill="#ffffff" />
          <circle cx="12" cy="3.5" r="0.9" fill="#ffffff" />
          <circle cx="6" cy="6.5" r="0.9" fill="#ffffff" />
          <circle cx="10" cy="6.5" r="0.9" fill="#ffffff" />
          <circle cx="4" cy="9.5" r="0.9" fill="#ffffff" />
          <circle cx="8" cy="9.5" r="0.9" fill="#ffffff" />
          <circle cx="12" cy="9.5" r="0.9" fill="#ffffff" />
        </svg>
      );
    case 'au':
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="24" fill="#00008b" />
          <rect width="16" height="12" fill="#012169" />
          <path d="M8,0 V12 M0,6 H16" stroke="#ffffff" strokeWidth="3.2" />
          <path d="M8,0 V12 M0,6 H16" stroke="#c8102e" strokeWidth="1.8" />
          <circle cx="27" cy="6" r="1.4" fill="#ffffff" />
          <circle cx="24" cy="11" r="1.1" fill="#ffffff" />
          <circle cx="30" cy="12" r="1.1" fill="#ffffff" />
          <circle cx="27" cy="17" r="1.4" fill="#ffffff" />
          <circle cx="8" cy="18" r="2" fill="#ffffff" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 36 24" className={base} aria-hidden="true">
          <rect width="36" height="24" fill="#cbd5e1" />
        </svg>
      );
  }
}
