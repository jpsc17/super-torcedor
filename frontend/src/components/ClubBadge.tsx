import { useId } from 'react';
import type { Club } from '../types';

interface ClubBadgeProps {
  club?: Pick<Club, 'name' | 'short_name' | 'primary_color' | 'secondary_color' | 'badge_url'> & {
    slug?: string;
  } | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  highlighted?: boolean;
}

const containerSizes = {
  xs: 'w-7 h-7',
  sm: 'w-10 h-10',
  md: 'w-12 h-12',
  lg: 'w-14 h-14',
  xl: 'w-20 h-20',
};

const svgSizes = {
  xs: 'w-6 h-7',
  sm: 'w-9 h-10',
  md: 'w-11 h-12',
  lg: 'w-[52px] h-[56px]',
  xl: 'w-[72px] h-[80px]',
};

interface CrestStyle {
  pattern: 'v-stripes' | 'h-stripes' | 'sash' | 'band' | 'split' | 'solid' | 'tricolor-v' | 'cruzeiro' | 'sao-paulo';
  base: string;
  stripe: string;
  accent?: string;
  border: string;
  pillBg: string;
  pillText: string;
  star?: boolean;
}

const CLUB_CRESTS: Record<string, CrestStyle> = {
  paysandu: {
    pattern: 'v-stripes',
    base: '#0089CF',
    stripe: '#FFFFFF',
    border: '#E2E8F0',
    pillBg: '#005C8F',
    pillText: '#FFFFFF',
  },
  remo: {
    pattern: 'solid',
    base: '#0B1D3A',
    stripe: '#1E3A6D',
    border: '#FFFFFF',
    pillBg: '#071225',
    pillText: '#FFFFFF',
    star: true,
  },
  flamengo: {
    pattern: 'h-stripes',
    base: '#C52613',
    stripe: '#0B0F17',
    border: '#F8FAFC',
    pillBg: '#0B0F17',
    pillText: '#F8FAFC',
  },
  palmeiras: {
    pattern: 'solid',
    base: '#006437',
    stripe: '#0A854C',
    border: '#FFFFFF',
    pillBg: '#004224',
    pillText: '#FFFFFF',
    star: true,
  },
  corinthians: {
    pattern: 'split',
    base: '#0B0F17',
    stripe: '#F8FAFC',
    border: '#F8FAFC',
    pillBg: '#0B0F17',
    pillText: '#F8FAFC',
  },
  'sao-paulo': {
    pattern: 'sao-paulo',
    base: '#FFFFFF',
    stripe: '#DC2626',
    accent: '#0B0F17',
    border: '#0B0F17',
    pillBg: '#0B0F17',
    pillText: '#FFFFFF',
  },
  gremio: {
    pattern: 'tricolor-v',
    base: '#0D80BF',
    stripe: '#0B0F17',
    accent: '#FFFFFF',
    border: '#F8FAFC',
    pillBg: '#0B0F17',
    pillText: '#FFFFFF',
  },
  'atletico-mineiro': {
    pattern: 'v-stripes',
    base: '#0B0F17',
    stripe: '#F8FAFC',
    border: '#F8FAFC',
    pillBg: '#0B0F17',
    pillText: '#F8FAFC',
    star: true,
  },
  cruzeiro: {
    pattern: 'cruzeiro',
    base: '#003A8F',
    stripe: '#FFFFFF',
    border: '#E2E8F0',
    pillBg: '#00245B',
    pillText: '#FFFFFF',
  },
  botafogo: {
    pattern: 'v-stripes',
    base: '#0B0F17',
    stripe: '#F8FAFC',
    border: '#F8FAFC',
    pillBg: '#0B0F17',
    pillText: '#FFFFFF',
    star: true,
  },
  'boca-juniors': {
    pattern: 'band',
    base: '#0033A0',
    stripe: '#FFD100',
    border: '#FFD100',
    pillBg: '#00226B',
    pillText: '#FFD100',
  },
  'river-plate': {
    pattern: 'sash',
    base: '#FFFFFF',
    stripe: '#EB1C24',
    border: '#0B0F17',
    pillBg: '#0B0F17',
    pillText: '#FFFFFF',
  },
  'real-madrid': {
    pattern: 'sash',
    base: '#FFFFFF',
    stripe: '#FEBE10',
    border: '#FEBE10',
    pillBg: '#1E293B',
    pillText: '#FEBE10',
  },
  barcelona: {
    pattern: 'v-stripes',
    base: '#A50044',
    stripe: '#004D98',
    border: '#FACC15',
    pillBg: '#0F172A',
    pillText: '#FACC15',
  },
  'manchester-city': {
    pattern: 'solid',
    base: '#6CABDD',
    stripe: '#1C2C5B',
    border: '#1C2C5B',
    pillBg: '#1C2C5B',
    pillText: '#FFFFFF',
  },
  liverpool: {
    pattern: 'solid',
    base: '#C8102E',
    stripe: '#9B0C23',
    border: '#FACC15',
    pillBg: '#7F0A1D',
    pillText: '#FFFFFF',
  },
};

const SHIELD_PATH =
  'M20 2.2L35.5 7.4V20.5C35.5 30.8 28.8 37.9 20 41.2C11.2 37.9 4.5 30.8 4.5 20.5V7.4L20 2.2Z';
const INNER_PATH =
  'M20 4.8L32.8 9.1V20.1C32.8 28.8 27.2 34.9 20 37.9C12.8 34.9 7.2 28.8 7.2 20.1V9.1L20 4.8Z';

function resolveSlug(club?: ClubBadgeProps['club']): string {
  if (!club) return '';
  if (club.slug) return club.slug.toLowerCase();
  return club.name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '-');
}

function getContrastText(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.65 ? '#0B1120' : '#FFFFFF';
}

export function ClubBadge({ club, size = 'md', highlighted = false }: ClubBadgeProps) {
  const uid = useId().replace(/:/g, '');
  const slug = resolveSlug(club);
  const preset = CLUB_CRESTS[slug];
  const short = (club?.short_name || 'ST').slice(0, 3).toUpperCase();

  const style: CrestStyle = preset || {
    pattern: 'solid',
    base: club?.primary_color || '#22C55E',
    stripe: club?.secondary_color || '#FFFFFF',
    border: club?.secondary_color || '#F8FAFC',
    pillBg: '#0B1120',
    pillText: getContrastText('#0B1120'),
  };

  return (
    <div
      className={`${containerSizes[size]} relative flex items-center justify-center shrink-0 ${
        highlighted ? 'drop-shadow-[0_0_8px_rgba(34,197,94,0.55)]' : ''
      }`}
      title={club?.name || short}
    >
      <svg
        viewBox="0 0 40 44"
        className={`${svgSizes[size]} overflow-visible`}
        aria-hidden="true"
      >
        <defs>
          <clipPath id={`clip-${uid}`}>
            <path d={SHIELD_PATH} />
          </clipPath>
        </defs>

        {/* Base shield background + club-specific heraldry */}
        <g clipPath={`url(#clip-${uid})`}>
          <rect x="0" y="0" width="40" height="44" fill={style.base} />

          {style.pattern === 'v-stripes' && (
            <>
              <rect x="8.5" y="0" width="5" height="44" fill={style.stripe} />
              <rect x="17.5" y="0" width="5" height="44" fill={style.stripe} />
              <rect x="26.5" y="0" width="5" height="44" fill={style.stripe} />
            </>
          )}

          {style.pattern === 'h-stripes' && (
            <>
              <rect x="0" y="7" width="40" height="5.5" fill={style.stripe} />
              <rect x="0" y="18" width="40" height="5.5" fill={style.stripe} />
              <rect x="0" y="29" width="40" height="5.5" fill={style.stripe} />
            </>
          )}

          {style.pattern === 'tricolor-v' && (
            <>
              <rect x="11" y="0" width="3" height="44" fill={style.accent || '#FFFFFF'} />
              <rect x="14" y="0" width="12" height="44" fill={style.stripe} />
              <rect x="26" y="0" width="3" height="44" fill={style.accent || '#FFFFFF'} />
            </>
          )}

          {style.pattern === 'sash' && (
            <path d="M2 38L38 4L42 12L8 44Z" fill={style.stripe} />
          )}

          {style.pattern === 'band' && (
            <rect x="0" y="16" width="40" height="11" fill={style.stripe} />
          )}

          {style.pattern === 'split' && (
            <>
              <rect x="20" y="0" width="20" height="44" fill={style.stripe} />
              <circle cx="20" cy="21" r="10.5" fill={style.base} opacity="0.2" />
            </>
          )}

          {style.pattern === 'sao-paulo' && (
            <>
              <rect x="0" y="15" width="40" height="4" fill={style.accent || '#0B0F17'} />
              <polygon points="5,20 20,40 35,20" fill={style.accent || '#0B0F17'} />
              <polygon points="8,20 19,34 19,20" fill={style.stripe} />
              <polygon points="32,20 21,34 21,20" fill={style.accent || '#0B0F17'} />
            </>
          )}

          {style.pattern === 'cruzeiro' && (
            <>
              <circle cx="20" cy="9.5" r="1.4" fill="#FFFFFF" />
              <circle cx="20" cy="15.5" r="1.4" fill="#FFFFFF" />
              <circle cx="15.5" cy="12" r="1.3" fill="#FFFFFF" />
              <circle cx="24.5" cy="12" r="1.3" fill="#FFFFFF" />
              <circle cx="22.8" cy="14" r="1" fill="#FFFFFF" />
            </>
          )}

          {/* Subtle glossy top sheen */}
          <path d="M0 0L40 0L40 16C26 20 14 20 0 16Z" fill="#FFFFFF" opacity="0.12" />
        </g>

        {/* Shield Outer & Inner Border */}
        <path
          d={SHIELD_PATH}
          fill="none"
          stroke={highlighted ? '#22C55E' : style.border}
          strokeWidth={highlighted ? '2.8' : '2.1'}
        />
        <path
          d={INNER_PATH}
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="0.9"
        />

        {/* Optional top star */}
        {style.star && (
          <path
            d="M20 7.2L21.1 9.8L23.9 10L21.7 11.8L22.4 14.5L20 13L17.6 14.5L18.3 11.8L16.1 10L18.9 9.8Z"
            fill="#FACC15"
            stroke="#0B1120"
            strokeWidth="0.5"
          />
        )}

        {/* Crisp abbreviation pill for high legibility on every crest */}
        <rect
          x="6.5"
          y="18.2"
          width="27"
          height="11.2"
          rx="3"
          fill={style.pillBg}
          opacity="0.92"
        />
        <text
          x="20"
          y="24.6"
          textAnchor="middle"
          dominantBaseline="middle"
          fill={style.pillText}
          fontSize="9.2"
          fontWeight="800"
          fontFamily="Barlow Condensed, sans-serif"
          letterSpacing="0.8"
        >
          {short}
        </text>
      </svg>
    </div>
  );
}
