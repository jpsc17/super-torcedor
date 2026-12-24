import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ClubBadge } from './ClubBadge';
import { formatPoints } from '../config';
import type { RankingEntry, RankingSort } from '../types';

interface RankingDrawerPanelProps {
  ranking: RankingEntry[];
  rankingSort?: RankingSort;
  loading: boolean;
  showTabs?: boolean;
  onChangeRankingSort?: (sort: RankingSort) => void;
  onRefreshRanking?: () => void;
  onOpenArena?: () => void;
}

const EASE_BROADCAST = [0.22, 1, 0.36, 1] as const;
const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D16]';

export function RankingDrawerPanel({
  ranking,
  rankingSort = 'points',
  loading,
  showTabs = false,
  onChangeRankingSort,
  onRefreshRanking,
  onOpenArena,
}: RankingDrawerPanelProps) {
  const prefersReduced = useReducedMotion();
  const [expanded, setExpanded] = useState(false);

  const top5 = ranking.slice(0, 5);
  const leader = top5[0] || null;
  const maxMetric = Math.max(
    ...top5.map((entry) => (rankingSort === 'efficiency' ? entry.win_rate : entry.points)),
    1,
  );
  const emptySlotsCount = Math.max(0, 5 - top5.length);

  return (
    <section
      aria-label="Top 5 Torcidas de Hoje"
      className="w-full bg-[#111827] border border-white/[0.09] border-t-2 border-t-primary/70 rounded-[3px] overflow-hidden"
    >
      {/* Barra resumo retrátil (Divulgação Progressiva) */}
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono text-[11px] text-secondary uppercase tracking-widest shrink-0">
            TOP 5 TORCIDAS DE HOJE
          </span>
          <span className="hidden sm:inline text-white/15">|</span>
          {leader ? (
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-[11px] text-primary font-bold tabular-nums shrink-0">
                01
              </span>
              <ClubBadge
                club={{
                  name: leader.club_name,
                  short_name: leader.short_name,
                  slug: leader.slug,
                  primary_color: leader.primary_color,
                  secondary_color: leader.secondary_color,
                  badge_url: leader.badge_url,
                }}
                size="2xs"
              />
              <span className="font-title text-[14px] text-on-surface truncate">
                {leader.club_name}
              </span>
              <span className="font-mono text-[12px] text-primary tabular-nums shrink-0">
                {rankingSort === 'efficiency'
                  ? `${leader.win_rate.toFixed(1)}%`
                  : `${formatPoints(leader.points)} pts`}
              </span>
            </div>
          ) : (
            <span className="font-mono text-[12px] text-on-surface-variant truncate">
              {loading ? 'Carregando classificação...' : 'Liderança em disputa hoje'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenArena && (
            <button
              type="button"
              onClick={onOpenArena}
              className={`px-2.5 py-1.5 rounded-[3px] font-mono text-[11px] uppercase text-primary hover:underline ${FOCUS_RING}`}
            >
              Abrir arena
            </button>
          )}
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className={`btn-tactile px-3 py-1.5 rounded-[3px] bg-[#161F30] border border-white/10 text-on-surface font-mono text-[11px] uppercase tracking-wider hover:border-primary/60 ${FOCUS_RING}`}
          >
            {expanded ? 'RECOLHER' : 'VER TOP 5'}
          </button>
        </div>
      </div>

      {/* Painel expandido */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="ranking-panel-body"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: prefersReduced ? 0 : 0.22, ease: EASE_BROADCAST }}
            className="border-t border-white/10 px-4 pb-4 pt-3 flex flex-col gap-3"
          >
            {showTabs && onChangeRankingSort && (
              <div className="flex items-center justify-between gap-3 border-b border-white/10">
                <div className="flex items-center gap-4" role="tablist" aria-label="Ordenação do ranking">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rankingSort === 'points'}
                    onClick={() => onChangeRankingSort('points')}
                    className={`relative pb-2.5 font-label text-label-sm uppercase tracking-wider transition-colors rounded-t-[2px] ${FOCUS_RING} ${
                      rankingSort === 'points'
                        ? 'text-on-surface'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    Pontos
                    {rankingSort === 'points' && (
                      <motion.span
                        layoutId="drawer-ranking-tab"
                        transition={
                          prefersReduced
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 450, damping: 34 }
                        }
                        className="absolute inset-x-0 -bottom-px h-[2px] bg-primary"
                      />
                    )}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rankingSort === 'efficiency'}
                    onClick={() => onChangeRankingSort('efficiency')}
                    className={`relative pb-2.5 font-label text-label-sm uppercase tracking-wider transition-colors rounded-t-[2px] ${FOCUS_RING} ${
                      rankingSort === 'efficiency'
                        ? 'text-on-surface'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    Aproveitamento
                    {rankingSort === 'efficiency' && (
                      <motion.span
                        layoutId="drawer-ranking-tab"
                        transition={
                          prefersReduced
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 450, damping: 34 }
                        }
                        className="absolute inset-x-0 -bottom-px h-[2px] bg-primary"
                      />
                    )}
                  </button>
                </div>

                {onRefreshRanking && (
                  <button
                    type="button"
                    onClick={onRefreshRanking}
                    className={`pb-2.5 font-mono text-[11px] text-primary uppercase hover:underline rounded-[2px] ${FOCUS_RING}`}
                  >
                    Atualizar
                  </button>
                )}
              </div>
            )}

            <ul className="divide-y divide-white/10">
              {top5.map((entry, idx) => {
                const metricValue =
                  rankingSort === 'efficiency' ? entry.win_rate : entry.points;
                const widthRatio = Math.max(0.08, Math.min(1, metricValue / maxMetric));
                return (
                  <li
                    key={`${rankingSort}-${entry.club_id}`}
                    className="relative flex items-center justify-between py-2.5 px-2 gap-3 overflow-hidden"
                  >
                    <motion.span
                      aria-hidden="true"
                      initial={prefersReduced ? { scaleX: widthRatio } : { scaleX: 0 }}
                      animate={{ scaleX: widthRatio }}
                      transition={{
                        duration: prefersReduced ? 0 : 0.45,
                        delay: prefersReduced ? 0 : idx * 0.045,
                        ease: EASE_BROADCAST,
                      }}
                      style={{ transformOrigin: 'right center' }}
                      className={`pointer-events-none absolute inset-0 ${
                        idx === 0 ? 'bg-primary/[0.09]' : 'bg-white/[0.04]'
                      }`}
                    />
                    <div className="relative z-10 flex items-center gap-3 min-w-0">
                      <span
                        className={`font-mono text-[13px] w-6 text-center tabular-nums shrink-0 ${
                          idx === 0 ? 'text-secondary font-bold' : 'text-on-surface-variant'
                        }`}
                      >
                        {String(entry.position).padStart(2, '0')}
                      </span>
                      <ClubBadge
                        club={{
                          name: entry.club_name,
                          short_name: entry.short_name,
                          slug: entry.slug,
                          primary_color: entry.primary_color,
                          secondary_color: entry.secondary_color,
                          badge_url: entry.badge_url,
                        }}
                        size="xs"
                      />
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-[15px] text-on-surface truncate leading-tight">
                          {entry.club_name}
                        </span>
                        <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                          {entry.matches_played}J • {entry.wins}V • {entry.win_rate.toFixed(0)}% aprov.
                        </span>
                      </div>
                    </div>
                    <span
                      className={`relative z-10 font-mono text-mono-md tabular-nums shrink-0 ${
                        idx === 0 ? 'text-primary' : 'text-on-surface'
                      }`}
                    >
                      {rankingSort === 'efficiency'
                        ? `${entry.win_rate.toFixed(1)}%`
                        : `${formatPoints(entry.points)} pts`}
                    </span>
                  </li>
                );
              })}

              {Array.from({ length: emptySlotsCount }).map((_, idx) => {
                const pos = top5.length + idx + 1;
                return (
                  <li
                    key={`slot-${pos}`}
                    className="flex items-center justify-between py-2.5 px-2 gap-3 text-on-surface-variant/55"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-[13px] w-6 text-center tabular-nums text-white/25 shrink-0">
                        {String(pos).padStart(2, '0')}
                      </span>
                      <span
                        aria-hidden="true"
                        className="w-7 h-7 rounded-[2px] border border-dashed border-white/10 bg-white/[0.015] shrink-0"
                      />
                      <span className="font-body text-[13px] text-on-surface-variant/60 truncate">
                        Em disputa
                      </span>
                    </div>
                    <span className="font-mono text-[12px] tabular-nums text-white/25 shrink-0">
                      —
                    </span>
                  </li>
                );
              })}
            </ul>

            {rankingSort === 'efficiency' && (
              <p className="font-mono text-[11px] text-on-surface-variant">
                Critério: clubes com mínimo de 3 partidas disputadas no dia.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
