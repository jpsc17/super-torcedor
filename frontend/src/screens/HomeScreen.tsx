import { motion, useReducedMotion } from 'framer-motion';
import { ArenaHubCanvas } from '../components/ArenaHubCanvas';
import { ClubBadge } from '../components/ClubBadge';
import { PitchLines } from '../components/PitchLines';
import { RankingDrawerPanel } from '../components/RankingDrawerPanel';
import { SiteFooter, type LegalRoute } from '../components/SiteFooter';
import type {
  Club,
  LiveStats,
  OpenChallenge,
  RankingEntry,
  RankingSort,
  SavedDailyResult,
} from '../types';

interface HomeScreenProps {
  selectedClub: Club | null;
  ranking: RankingEntry[];
  rankingSort: RankingSort;
  openChallenges: OpenChallenge[];
  liveStats: LiveStats | null;
  loading: boolean;
  error: string | null;
  dailyCompleted: SavedDailyResult | null;
  onChangeRankingSort: (sort: RankingSort) => void;
  onOpenClubs: () => void;
  onOpenLanding: () => void;
  onOpenDaily: () => void;
  onOpenGroupRoom: () => void;
  onAcceptChallenge: (challengeId: string) => void;
  onPlayRandom: () => void;
  onCreateRoom: () => void;
  onRefreshRanking: () => void;
  onNavigateLegal: (route: LegalRoute) => void;
}

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D16]';

const EASE_BROADCAST = [0.22, 1, 0.36, 1] as const;

function formatWait(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

export function HomeScreen({
  selectedClub,
  ranking,
  rankingSort,
  openChallenges,
  liveStats,
  loading,
  error,
  dailyCompleted,
  onChangeRankingSort,
  onOpenClubs,
  onOpenLanding,
  onOpenDaily,
  onOpenGroupRoom,
  onAcceptChallenge,
  onPlayRandom,
  onCreateRoom,
  onRefreshRanking,
  onNavigateLegal,
}: HomeScreenProps) {
  const prefersReduced = useReducedMotion();
  const visibleChallenges = openChallenges.slice(0, 5);
  const liveLabel =
    liveStats && liveStats.online_now >= 2
      ? `${liveStats.online_now} online agora`
      : 'DUELOS AO VIVO';

  return (
    <div className="stadium-backdrop min-h-[100dvh] w-full relative overflow-x-clip flex flex-col px-4 py-5 md:px-6 md:py-7 lg:px-8 pb-16">
      <PitchLines dotGrid />

      <div className="relative z-10 w-full max-w-6xl mx-auto flex flex-col gap-6 md:gap-7 flex-1">
        {/* Top Navbar Editorial */}
        <motion.header
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReduced ? 0 : 0.3, ease: EASE_BROADCAST }}
          className="flex items-center justify-between gap-3 pb-4 border-b border-white/10"
        >
          <button
            type="button"
            onClick={onOpenLanding}
            className={`flex items-center gap-2.5 text-left rounded-[3px] ${FOCUS_RING}`}
          >
            <span className="w-1.5 h-6 bg-primary shrink-0" />
            <span className="font-headline text-headline-md md:text-[26px] text-on-surface uppercase tracking-tight">
              SUPER <span className="text-primary">TORCEDOR</span>
            </span>
          </button>

          <span
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-2 px-3 py-1 rounded-[3px] bg-[#111827] border border-white/[0.08] font-mono text-[11px] text-on-surface uppercase tracking-wider tabular-nums shrink-0"
          >
            <span className="w-1.5 h-1.5 bg-primary animate-live-dot shrink-0" aria-hidden="true" />
            {liveLabel}
          </span>
        </motion.header>

        {/* Editorial Headline com contraste tipográfico */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReduced ? 0 : 0.32, delay: prefersReduced ? 0 : 0.05, ease: EASE_BROADCAST }}
          className="flex flex-col items-center text-center gap-1.5"
        >
          <span className="font-mono text-[11px] text-primary uppercase tracking-[0.22em]">
            CENTRAL TÁTICA DA ARENA
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-[46px] md:leading-[48px] text-on-surface uppercase tracking-tight leading-none">
            ENTRE EM <span className="text-primary">CAMPO</span>
          </h1>
          <p className="font-body text-body-md md:text-[16px] text-on-surface-variant max-w-xl">
            Prove que a sua torcida manda no futebol —{' '}
            <em className="not-italic md:italic font-semibold text-on-surface">
              do Brasil ao mundo.
            </em>
          </p>
        </motion.div>

        {error && (
          <div role="alert" className="max-w-xl mx-auto w-full rounded-[3px] border border-error bg-error-container px-4 py-2.5 text-center">
            <span className="font-body text-body-md text-on-error-container">{error}</span>
          </div>
        )}

        {/* Canvas Tático Interativo (Núcleo Central + 4 Nós Bézier SVG) */}
        <ArenaHubCanvas
          selectedClub={selectedClub}
          loading={loading}
          dailyCompleted={dailyCompleted}
          onOpenClubs={onOpenClubs}
          onPlayRandom={onPlayRandom}
          onOpenGroupRoom={onOpenGroupRoom}
          onCreateRoom={onCreateRoom}
          onOpenDaily={onOpenDaily}
        />

        {/* Saguão de Desafios Abertos Agora (quando ativo) */}
        {visibleChallenges.length > 0 && (
          <motion.section
            initial={prefersReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReduced ? 0 : 0.3, ease: EASE_BROADCAST }}
            aria-label="Desafios Abertos Agora"
            className="flex flex-col gap-3 pt-4 border-t border-white/10"
          >
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-4 bg-primary" />
                <h2 className="font-headline text-headline-md text-on-surface uppercase tracking-wide">
                  DESAFIOS ABERTOS AGORA
                </h2>
              </div>
              <span className="font-mono text-[11px] text-on-surface-variant uppercase tabular-nums">
                {openChallenges.length} aguardando
              </span>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleChallenges.map((ch) => (
                <article
                  key={ch.challenge_id}
                  className="rounded-[3px] bg-[#111827] border border-white/[0.08] p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ClubBadge club={ch.club} size="sm" />
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-md text-on-surface truncate leading-tight">
                        {ch.club.name}
                      </span>
                      <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                        Aguardando há {formatWait(ch.waiting_seconds)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!selectedClub}
                    onClick={() => onAcceptChallenge(ch.challenge_id)}
                    className={`btn-tactile px-3.5 py-2 rounded-[3px] bg-primary text-on-primary font-headline text-label-md uppercase tracking-wider hover:brightness-110 shrink-0 disabled:opacity-50 ${FOCUS_RING}`}
                  >
                    ACEITAR
                  </button>
                </article>
              ))}
            </div>
          </motion.section>
        )}

        {/* Divulgação Progressiva: Painel retrátil TOP 5 TORCIDAS DE HOJE */}
        <RankingDrawerPanel
          ranking={ranking}
          rankingSort={rankingSort}
          loading={loading}
          showTabs
          onChangeRankingSort={onChangeRankingSort}
          onRefreshRanking={onRefreshRanking}
        />

        <div className="mt-auto pt-2">
          <SiteFooter onNavigateLegal={onNavigateLegal} />
        </div>
      </div>
    </div>
  );
}
