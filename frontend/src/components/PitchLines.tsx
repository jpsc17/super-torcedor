interface PitchLinesProps {
  tall?: boolean;
  dotGrid?: boolean;
}

export function PitchLines({ tall = false, dotGrid = false }: PitchLinesProps) {
  return (
    <div className="pointer-events-none fixed inset-0 w-full h-full overflow-hidden z-0" aria-hidden="true">
      {/* Feixe sutil de refletor de estádio no topo */}
      <div className="stadium-spotlight" />

      {/* Dot-grid espacial ou grade arquitetônica sutil */}
      {dotGrid ? (
        <div className="arena-dot-grid absolute inset-0" />
      ) : (
        <div className="arena-top-grid absolute inset-x-0 top-0 h-[380px] md:h-[460px]" />
      )}

      {/* Linhas táticas muito sutis com respiração discreta */}
      <svg
        viewBox="0 0 1440 900"
        fill="none"
        className="hidden md:block w-full h-full pitch-lines-breathe"
        preserveAspectRatio="xMidYMid slice"
      >
        <rect x="40" y="36" width="1360" height="828" stroke="#F8FAFC" strokeWidth="1.5" />
        <line x1="720" y1="36" x2="720" y2="864" stroke="#F8FAFC" strokeWidth="1.5" />
        <circle cx="720" cy="450" r="110" stroke="#F8FAFC" strokeWidth="1.5" />
        <circle cx="720" cy="450" r="3" fill="#F8FAFC" />
        <rect x="40" y="210" width="210" height="480" stroke="#F8FAFC" strokeWidth="1.5" />
        <rect x="40" y="330" width="80" height="240" stroke="#F8FAFC" strokeWidth="1.5" />
        <path d="M250 355 A 95 95 0 0 1 250 545" stroke="#F8FAFC" strokeWidth="1.5" />
        <rect x="1190" y="210" width="210" height="480" stroke="#F8FAFC" strokeWidth="1.5" />
        <rect x="1320" y="330" width="80" height="240" stroke="#F8FAFC" strokeWidth="1.5" />
        <path d="M1190 355 A 95 95 0 0 0 1190 545" stroke="#F8FAFC" strokeWidth="1.5" />
      </svg>

      <svg
        viewBox={tall ? '0 0 390 1200' : '0 0 390 884'}
        fill="none"
        className="md:hidden w-full h-full pitch-lines-breathe"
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
        <rect x="95" y="20" width="200" height="110" stroke="#F8FAFC" strokeWidth="1.5" />
        <rect
          x="95"
          y={tall ? '1070' : '754'}
          width="200"
          height="110"
          stroke="#F8FAFC"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}
