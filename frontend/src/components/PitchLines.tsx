interface PitchLinesProps {
  tall?: boolean;
}

export function PitchLines({ tall = false }: PitchLinesProps) {
  return (
    <div className="pointer-events-none fixed inset-0 w-full h-full overflow-hidden z-0" aria-hidden="true">
      {/* Desktop / Tablet horizontal stadium pitch lines */}
      <svg
        viewBox="0 0 1440 900"
        fill="none"
        className="hidden md:block w-full h-full opacity-[0.06]"
        preserveAspectRatio="xMidYMid slice"
      >
        <rect x="40" y="36" width="1360" height="828" stroke="#F8FAFC" strokeWidth="1.5" />
        {/* Halfway line + center circle */}
        <line x1="720" y1="36" x2="720" y2="864" stroke="#F8FAFC" strokeWidth="1.5" />
        <circle cx="720" cy="450" r="110" stroke="#F8FAFC" strokeWidth="1.5" />
        <circle cx="720" cy="450" r="4" fill="#F8FAFC" />
        {/* Left penalty box */}
        <rect x="40" y="210" width="210" height="480" stroke="#F8FAFC" strokeWidth="1.5" />
        <rect x="40" y="330" width="80" height="240" stroke="#F8FAFC" strokeWidth="1.5" />
        <path d="M250 355 A 95 95 0 0 1 250 545" stroke="#F8FAFC" strokeWidth="1.5" />
        <circle cx="176" cy="450" r="3" fill="#F8FAFC" />
        {/* Right penalty box */}
        <rect x="1190" y="210" width="210" height="480" stroke="#F8FAFC" strokeWidth="1.5" />
        <rect x="1320" y="330" width="80" height="240" stroke="#F8FAFC" strokeWidth="1.5" />
        <path d="M1190 355 A 95 95 0 0 0 1190 545" stroke="#F8FAFC" strokeWidth="1.5" />
        <circle cx="1264" cy="450" r="3" fill="#F8FAFC" />
        {/* Corner arcs */}
        <path d="M40 60 A 24 24 0 0 0 64 36" stroke="#F8FAFC" strokeWidth="1.5" />
        <path d="M1376 36 A 24 24 0 0 0 1400 60" stroke="#F8FAFC" strokeWidth="1.5" />
        <path d="M40 840 A 24 24 0 0 1 64 864" stroke="#F8FAFC" strokeWidth="1.5" />
        <path d="M1376 864 A 24 24 0 0 1 1400 840" stroke="#F8FAFC" strokeWidth="1.5" />
      </svg>

      {/* Mobile vertical stadium pitch lines */}
      <svg
        viewBox={tall ? '0 0 390 1200' : '0 0 390 884'}
        fill="none"
        className="md:hidden w-full h-full opacity-[0.06]"
        preserveAspectRatio="xMidYMid slice"
      >
        <rect
          x="20"
          y="20"
          width="350"
          height={tall ? '1160' : '844'}
          stroke="#F8FAFC"
          strokeWidth="1.5"
        />
        <line
          x1="20"
          y1={tall ? '600' : '442'}
          x2="370"
          y2={tall ? '600' : '442'}
          stroke="#F8FAFC"
          strokeWidth="1.5"
        />
        <circle cx="195" cy={tall ? '600' : '442'} r="68" stroke="#F8FAFC" strokeWidth="1.5" />
        <circle cx="195" cy={tall ? '600' : '442'} r="3" fill="#F8FAFC" />
        <rect x="95" y="20" width="200" height="110" stroke="#F8FAFC" strokeWidth="1.5" />
        <rect x="135" y="20" width="120" height="44" stroke="#F8FAFC" strokeWidth="1.5" />
        <path d="M145 130 A 58 58 0 0 0 245 130" stroke="#F8FAFC" strokeWidth="1.5" />
        <rect
          x="95"
          y={tall ? '1070' : '754'}
          width="200"
          height="110"
          stroke="#F8FAFC"
          strokeWidth="1.5"
        />
        <rect
          x="135"
          y={tall ? '1136' : '820'}
          width="120"
          height="44"
          stroke="#F8FAFC"
          strokeWidth="1.5"
        />
        <path
          d={tall ? 'M145 1070 A 58 58 0 0 1 245 1070' : 'M145 754 A 58 58 0 0 1 245 754'}
          stroke="#F8FAFC"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}
