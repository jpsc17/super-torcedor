import { motion, useReducedMotion } from 'framer-motion';
import { ArenaHubCanvas } from '../components/ArenaHubCanvas';
import { ClubBadge } from '../components/ClubBadge';
import { PitchLines } from '../components/PitchLines';
import { RankingDrawerPanel } from '../components/RankingDrawerPanel';
import { SiteFooter, type LegalRoute } from '../components/SiteFooter';
import type { Club, LiveStats, RankingEntry, SavedDailyResult } from '../types';

interface LandingScreenProps {
  clubs: Club[];
  selectedClub: Club | null;
  ranking: RankingEntry[];
  liveStats: LiveStats | null;
  loading: boolean;
  dailyCompleted: SavedDailyResult | null;
  onSelectClub: (club: Club) => void;
  onGoHome: () => void;
  onOpenClubs: () => void;
  onOpenDaily: () => void;
  onPlayRandom: () => void;
  onOpenGroupRoom: () => void;
  onCreateRoom: () => void;
  onNavigateLegal: (route: LegalRoute) => void;
}

const FALLBACK_PAYSANDU = {
  name: 'Paysandu',
  short_name: 'PAY',
  slug: 'paysandu',
  primary_color: '#0089CF',
  secondary_color: '#FFFFFF',
  badge_url: null,
};

const FALLBACK_REMO = {
  name: 'Remo',
  short_name: 'REM',
  slug: 'remo',
  primary_color: '#0B1D3A',
  secondary_color: '#FFFFFF',
  badge_url: null,
};

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D16]';

const EASE_BROADCAST = [0.22, 1, 0.36, 1] as const;

export function LandingScreen({
  clubs,
  selectedClub,
  ranking,
  liveStats,
  loading,
  dailyCompleted,
  onSelectClub,
  onGoHome,
  onOpenClubs,
  onOpenDaily,
  onPlayRandom,
  onOpenGroupRoom,
  onCreateRoom,
  onNavigateLegal,
}: LandingScreenProps) {
  const prefersReduced = useReducedMotion();
  const quickClubs = clubs.slice(0, 4);

  const paysanduClub =
    clubs.find((c) => c.slug === 'paysandu') || FALLBACK_PAYSANDU;
  const remoClub =
    clubs.find((c) => c.slug === 'remo') || FALLBACK_REMO;

  const liveLabel =
    liveStats && liveStats.online_now >= 2
      ? `${liveStats.online_now} em campo agora`
      : 'DUELOS AO VIVO';

  return (
    <div className="stadium-backdrop-tall min-h-[100dvh] w-full relative overflow-x-clip">
      <PitchLines tall dotGrid />

      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 py-5 md:px-6 md:py-7 lg:px-8 flex flex-col gap-7 md:gap-8 pb-16">
        {/* 1. Top Navbar Editorial */}
        <motion.header
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReduced ? 0 : 0.3, ease: EASE_BROADCAST }}
          className="flex items-center justify-between gap-3 pb-4 border-b border-white/10"
        >
          <button
            type="button"
            onClick={onGoHome}
            className={`flex items-center gap-2.5 min-w-0 text-left rounded-[3px] ${FOCUS_RING}`}
          >
            <span className="w-1.5 h-6 bg-primary shrink-0" />
            <span className="font-headline text-headline-md md:text-[26px] text-on-surface uppercase tracking-tight">
              SUPER <span className="text-primary">TORCEDOR</span>
            </span>
          </button>

          <span
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-2 px-3 py-1 rounded-[3px] bg-[#111827] border border-white/[0.08] shrink-0"
          >
            <span className="w-1.5 h-1.5 bg-primary animate-live-dot shrink-0" aria-hidden="true" />
            <span className="font-mono text-[11px] text-on-surface uppercase tracking-wider tabular-nums">
              {liveLabel}
            </span>
          </span>
        </motion.header>

        {/* 2. Cabeçalho editorial com contraste tipográfico */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReduced ? 0 : 0.32, delay: prefersReduced ? 0 : 0.05, ease: EASE_BROADCAST }}
          className="flex flex-col items-center text-center gap-2"
        >
          <span className="font-mono text-[11px] text-primary uppercase tracking-[0.22em]">
            TRIVIA DE FUTEBOL EM TEMPO REAL
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-[48px] md:leading-[50px] lg:text-[54px] lg:leading-[56px] text-on-surface uppercase tracking-tight text-balance">
            ENTRE EM <span className="text-primary">CAMPO</span>
          </h1>
          <p className="font-body text-body-md md:text-[17px] text-on-surface-variant text-pretty max-w-xl">
            Duelos 1x1 de 7 perguntas em tempo real. Sem cadastro.{' '}
            <em className="not-italic md:italic font-semibold text-on-surface">
              Só conhecimento e velocidade.
            </em>
          </p>
        </motion.div>

        {/* 3. Canvas Tático Interativo (Núcleo Central + 4 Nós Bézier SVG) */}
        <ArenaHubCanvas
          selectedClub={selectedClub}
          quickClubs={quickClubs}
          loading={loading}
          dailyCompleted={dailyCompleted}
          onSelectClub={onSelectClub}
          onOpenClubs={onOpenClubs}
          onPlayRandom={onPlayRandom}
          onOpenGroupRoom={onOpenGroupRoom}
          onCreateRoom={onCreateRoom}
          onOpenDaily={onOpenDaily}
        />

        {/* 4. Divulgação Progressiva: TOP 5 TORCIDAS DE HOJE + Faixa Clássico em Alta */}
        <div className="flex flex-col gap-4">
          <RankingDrawerPanel
            ranking={ranking}
            loading={loading}
            onOpenArena={onGoHome}
          />

          <article className="bg-[#111827] border border-white/[0.08] border-l-2 border-l-secondary rounded-[3px] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center gap-1.5 shrink-0">
                <ClubBadge club={paysanduClub} size="sm" />
                <span aria-hidden="true" className="font-mono text-[12px] text-on-surface-variant px-0.5">
                  ×
                </span>
                <ClubBadge club={remoClub} size="sm" />
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] text-secondary uppercase tracking-widest">
                    CLÁSSICO EM ALTA
                  </span>
                  <span className="px-1.5 py-0.5 rounded-[2px] bg-secondary/10 border border-secondary/30 font-mono text-[10px] text-secondary tabular-nums">
                    +5 pts no ranking
                  </span>
                </div>
                <h3 className="font-headline text-[19px] leading-tight text-on-surface uppercase truncate">
                  Paysandu × Remo
                </h3>
              </div>
            </div>

            <button
              type="button"
              disabled={!selectedClub}
              onClick={onPlayRandom}
              className={`btn-tactile inline-flex items-center justify-center min-h-10 px-4 py-2 rounded-[3px] bg-[#161F30] border border-white/15 text-on-surface font-headline text-[14px] uppercase tracking-wider shrink-0 hover:border-secondary hover:text-secondary hover:bg-[#1B263B] disabled:opacity-50 ${FOCUS_RING}`}
            >
              JOGAR CLÁSSICO
            </button>
          </article>
        </div>

        {/* 5. Como Funciona */}
        <section aria-label="Como Funciona" className="flex flex-col gap-5 pt-5 border-t border-white/10">
          <header className="flex items-baseline justify-between gap-2">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase">
              Como Funciona
            </h2>
            <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-widest">
              REGULAMENTO RÁPIDO
            </span>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <article className="border-l-2 border-primary pl-4 flex flex-col gap-1">
              <span className="font-mono text-[11px] text-primary tabular-nums">01</span>
              <h3 className="font-title text-title-md text-on-surface">Escolha seu Clube</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Clubes do Brasil, América do Sul e Europa prontos para você defender.
              </p>
            </article>

            <article className="border-l-2 border-secondary pl-4 flex flex-col gap-1">
              <span className="font-mono text-[11px] text-secondary tabular-nums">02</span>
              <h3 className="font-title text-title-md text-on-surface">8 Segundos por Pergunta</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Velocidade aumenta a pontuação no servidor e a 7ª rodada vale o dobro (2x).
              </p>
            </article>

            <article className="border-l-2 border-white/25 pl-4 flex flex-col gap-1">
              <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">03</span>
              <h3 className="font-title text-title-md text-on-surface">Defenda sua Torcida</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Cada vitória soma pontos para o seu clube no ranking diário ao vivo.
              </p>
            </article>
          </div>
        </section>

        <SiteFooter onNavigateLegal={onNavigateLegal} />
      </div>
    </div>
  );
}
