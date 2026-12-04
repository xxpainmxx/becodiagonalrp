interface HouseCrestProps {
  emblemKey: string;
  primaryColor: string;
  accentColor: string;
  className?: string;
}

export function HouseCrest({ emblemKey, primaryColor, accentColor, className = 'h-16 w-16' }: HouseCrestProps) {
  return (
    <svg viewBox="0 0 96 112" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      {/* Heraldic Shield Frame */}
      <path
        d="M48 6L84 18V54C84 78.5 67.8 97.4 48 106C28.2 97.4 12 78.5 12 54V18L48 6Z"
        fill={accentColor}
        stroke={primaryColor}
        strokeWidth="2.5"
      />
      <path
        d="M48 13L77 22.8V53.5C77 73.6 63.7 89.2 48 96.8C32.3 89.2 19 73.6 19 53.5V22.8L48 13Z"
        stroke={primaryColor}
        strokeOpacity="0.45"
        strokeWidth="1"
      />

      {emblemKey === 'scales' && (
        <g stroke={primaryColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="48" y1="28" x2="48" y2="76" />
          <line x1="30" y1="38" x2="66" y2="38" />
          <path d="M30 38L23 56H37L30 38Z" fill={primaryColor} fillOpacity="0.18" />
          <path d="M66 38L59 56H73L66 38Z" fill={primaryColor} fillOpacity="0.18" />
          <path d="M38 76H58" />
          <circle cx="48" cy="27" r="3" fill={primaryColor} />
        </g>
      )}

      {emblemKey === 'raven' && (
        <g stroke={primaryColor} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M48 26C56 26 64 33 65 44L72 52L58 55L55 75L48 67L41 75L38 55L24 52L31 44C32 33 40 26 48 26Z"
            fill={primaryColor}
            fillOpacity="0.2"
          />
          <path d="M48 34V62" />
          <path d="M38 44L48 50L58 44" />
        </g>
      )}

      {emblemKey === 'serpent_flask' && (
        <g stroke={primaryColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M43 27H53V38L64 56C66.5 60 65.2 66.5 61 70C57.5 73 53 74.5 48 74.5C43 74.5 38.5 73 35 70C30.8 66.5 29.5 60 32 56L43 38V27Z" fill={primaryColor} fillOpacity="0.2" />
          <path d="M37 58C42 54 54 62 59 58" />
          <circle cx="46" cy="49" r="1.6" fill={primaryColor} />
          <circle cx="51" cy="44" r="1.4" fill={primaryColor} />
        </g>
      )}

      {emblemKey === 'crescent_quill' && (
        <g stroke={primaryColor} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M55 30C45.5 31 38 39 38 49C38 59 45.5 67 55 68C47.5 72.5 37.5 70 32 62C26.5 54 28 42.5 35.5 35.5C41 30.2 48.5 28.5 55 30Z"
            fill={primaryColor}
            fillOpacity="0.22"
          />
          <path d="M65 32L43 73" />
          <path d="M65 32C60 37 56 44 55 52C60 49 65 42 65 32Z" fill={primaryColor} fillOpacity="0.3" />
        </g>
      )}
    </svg>
  );
}
