import { ClubBadge } from '../components/ClubBadge';
import { PitchLines } from '../components/PitchLines';
import { SiteFooter, type LegalRoute } from '../components/SiteFooter';
import { formatPoints } from '../config';
import type { Club, LiveStats, RankingEntry } from '../types';

interface LandingScreenProps {
  clubs: Club[];
  selectedClub: Club | null;
  ranking: RankingEntry[];
  liveStats: LiveStats | null;
  loading: boolean;
  onSelectClub: (club: Club) => void;
  onGoHome: () => void;
  onOpenClubs: () => void;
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

export function LandingScreen({
  clubs,
  selectedClub,
  ranking,
  liveStats,
  loading,
  onSelectClub,
  onGoHome,
  onOpenClubs,
  onPlayRandom,
  onOpenGroupRoom,
  onCreateRoom,
  onNavigateLegal,
}: LandingScreenProps) {
  const quickClubs = clubs.slice(0, 4);
  const top5 = ranking.slice(0, 5);
  const maxPoints = Math.max(...top5.map((entry) => entry.points), 1);
  const emptySlotsCount = Math.max(0, 5 - top5.length);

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
      <PitchLines tall />

      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 py-5 md:px-6 md:py-7 lg:px-8 flex flex-col gap-10 pb-16">
        {/* 1. Top Navbar Editorial */}
        <header className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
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
        </header>

        {/* 2. Desktop 2-Column Hero + Live Ranking */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Hero + Club Selector + CTAs */}
          <section aria-label="Apresentação" className="lg:col-span-7 flex flex-col gap-6">
            <div className="flex flex-col gap-3 text-left border-l-2 border-primary pl-4">
              <span className="font-mono text-[11px] text-primary uppercase tracking-widest">
                TRIVIA DE FUTEBOL EM TEMPO REAL
              </span>
              <h1 className="font-display text-display-lg-mobile md:text-[48px] md:leading-[50px] lg:text-[56px] lg:leading-[58px] text-on-surface uppercase tracking-tight text-balance">
                SUA TORCIDA MANDA NO <span className="text-primary">FUTEBOL?</span>
              </h1>
              <p className="font-body text-body-lg text-on-surface-variant text-pretty max-w-xl">
                Duelos 1x1 de 7 perguntas em tempo real. Sem cadastro. Só conhecimento e velocidade.
              </p>
            </div>

            {/* Quick Club Selector */}
            <div className="bg-[#111827] border border-white/[0.08] rounded-[3px] p-4 flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
                <div className="flex items-center gap-3 min-w-0">
                  <ClubBadge club={selectedClub} size="md" highlighted />
                  <div className="flex flex-col min-w-0">
                    <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider">
                      Clube selecionado
                    </span>
                    <span className="font-title text-title-lg text-on-surface truncate">
                      {selectedClub?.name || (loading ? 'Carregando...' : 'Selecione um clube')}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenClubs}
                  className={`btn-tactile px-3.5 py-2 rounded-[3px] bg-[#161F30] border border-white/10 text-on-surface hover:border-primary/70 hover:bg-[#1B263B] shrink-0 ${FOCUS_RING}`}
                >
                  <span className="font-label text-label-sm uppercase tracking-wider">Trocar</span>
                </button>
              </div>

              {quickClubs.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label="Seleção rápida de clube">
                  {quickClubs.map((club) => {
                    const active = selectedClub?.id === club.id;
                    return (
                      <button
                        key={club.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSelectClub(club)}
                        className={`btn-tactile flex items-center justify-center gap-2 py-2 px-2.5 rounded-[3px] border text-center min-w-0 ${FOCUS_RING} ${
                          active
                            ? 'bg-primary/15 border-primary text-on-surface'
                            : 'bg-[#161F30] border-white/[0.08] text-on-surface-variant hover:border-white/25 hover:bg-[#1B263B] hover:text-on-surface'
                        }`}
                      >
                        <ClubBadge club={club} size="2xs" />
                        <span
                          className={`font-mono text-[12px] uppercase tracking-wider ${
                            active ? 'text-primary font-bold' : ''
                          }`}
                        >
                          {club.short_name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Hierarquia clara de CTAs: 1 ponto focal primário + 2 secundários coerentes */}
            <div className="flex flex-col gap-3">
              <button
                type="button"
                disabled={!selectedClub}
                onClick={onPlayRandom}
                className={`btn-tactile w-full inline-flex items-center justify-center min-h-14 px-5 py-3.5 rounded-[3px] bg-primary text-on-primary font-headline text-[20px] leading-none uppercase tracking-wider hover:brightness-110 disabled:opacity-50 ${FOCUS_RING}`}
              >
                ENTRAR EM CAMPO (1X1)
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!selectedClub}
                  onClick={onOpenGroupRoom}
                  className={`btn-tactile w-full inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded-[3px] bg-[#161F30] border border-white/10 border-l-2 border-l-secondary/70 text-on-surface font-headline text-[16px] leading-tight uppercase tracking-wider hover:bg-[#1B263B] hover:border-white/20 hover:border-l-secondary disabled:opacity-50 ${FOCUS_RING}`}
                >
                  SALA DA GALERA (ATÉ 30)
                </button>

                <button
                  type="button"
                  disabled={!selectedClub}
                  onClick={onCreateRoom}
                  className={`btn-tactile w-full inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded-[3px] bg-[#161F30] border border-white/10 text-on-surface font-headline text-[16px] leading-tight uppercase tracking-wider hover:bg-[#1B263B] hover:border-white/25 disabled:opacity-50 ${FOCUS_RING}`}
                >
                  DESAFIAR AMIGO 1X1 (SALA PRIVADA)
                </button>
              </div>
            </div>
          </section>

          {/* Right Column: Tabela seca Top 5 + Clássico em Alta */}
          <aside aria-label="Rivalidades ao Vivo" className="lg:col-span-5 flex flex-col gap-6">
            <section className="flex flex-col">
              <header className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                <h2 className="font-headline text-headline-md text-on-surface uppercase tracking-wide">
                  Top 5 Torcidas de Hoje
                </h2>
                <button
                  type="button"
                  onClick={onGoHome}
                  className={`font-label text-label-sm uppercase text-primary hover:underline shrink-0 rounded-[2px] ${FOCUS_RING}`}
                >
                  Abrir arena
                </button>
              </header>

              {loading && top5.length === 0 ? (
                <ul className="divide-y divide-white/10 border-b border-white/10" aria-busy="true">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <li key={n} className="flex items-center justify-between py-3 gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-[13px] w-6 text-center tabular-nums text-white/20">
                          {String(n).padStart(2, '0')}
                        </span>
                        <span className="w-7 h-7 rounded-[2px] bg-white/[0.05] shrink-0" />
                        <span className="h-3.5 w-28 rounded-[2px] bg-white/[0.06]" />
                      </div>
                      <span className="h-3.5 w-14 rounded-[2px] bg-white/[0.05]" />
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="divide-y divide-white/10 border-b border-white/10">
                  {top5.map((entry, idx) => {
                    const widthPct = Math.max(8, Math.round((entry.points / maxPoints) * 100));
                    return (
                      <li
                        key={entry.club_id}
                        className="relative flex items-center justify-between py-3 px-2 gap-3 overflow-hidden"
                      >
                        {/* Micro-barra editorial proporcional atrás da linha */}
                        <span
                          aria-hidden="true"
                          style={{ width: `${widthPct}%` }}
                          className={`pointer-events-none absolute inset-y-0 right-0 ${
                            idx === 0 ? 'bg-primary/[0.08]' : 'bg-white/[0.035]'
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
                          <span className="font-title text-title-md text-on-surface truncate">
                            {entry.club_name}
                          </span>
                        </div>
                        <span
                          className={`relative z-10 font-mono text-mono-md tabular-nums shrink-0 ${
                            idx === 0 ? 'text-primary' : 'text-on-surface'
                          }`}
                        >
                          {formatPoints(entry.points)} pts
                        </span>
                      </li>
                    );
                  })}

                  {Array.from({ length: emptySlotsCount }).map((_, idx) => {
                    const pos = top5.length + idx + 1;
                    return (
                      <li
                        key={`slot-${pos}`}
                        className="flex items-center justify-between py-3 gap-3 text-on-surface-variant/55"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-[13px] w-6 text-center tabular-nums text-white/25 shrink-0">
                            {String(pos).padStart(2, '0')}
                          </span>
                          <span
                            aria-hidden="true"
                            className="w-7 h-7 rounded-[2px] border border-dashed border-white/10 bg-white/[0.015] shrink-0"
                          />
                          <span className="font-body text-body-md text-on-surface-variant/60 truncate">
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
              )}
            </section>

            {/* Clássico em Alta — estilo transmissão frente a frente */}
            <article className="bg-[#111827] border border-white/[0.08] border-l-2 border-l-secondary rounded-[3px] p-4 flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-secondary uppercase tracking-widest">
                  Clássico em Alta
                </span>
                <span className="px-2 py-0.5 rounded-[2px] bg-secondary/10 border border-secondary/30 font-mono text-[11px] text-secondary tabular-nums shrink-0">
                  +5 pts no ranking
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <ClubBadge club={paysanduClub} size="sm" />
                    <span
                      aria-hidden="true"
                      className="font-mono text-[12px] text-on-surface-variant px-0.5"
                    >
                      ×
                    </span>
                    <ClubBadge club={remoClub} size="sm" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <h3 className="font-headline text-[20px] leading-tight text-on-surface uppercase truncate">
                      Paysandu × Remo
                    </h3>
                    <span className="font-body text-[12px] text-on-surface-variant truncate">
                      Duelo direto de rivais
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!selectedClub}
                  onClick={onPlayRandom}
                  className={`btn-tactile inline-flex items-center justify-center min-h-10 px-4 py-2 rounded-[3px] bg-[#161F30] border border-white/15 text-on-surface font-headline text-[14px] uppercase tracking-wider shrink-0 hover:border-secondary hover:text-secondary hover:bg-[#1B263B] disabled:opacity-50 ${FOCUS_RING}`}
                >
                  JOGAR
                </button>
              </div>
            </article>
          </aside>
        </div>

        {/* 3. Como Funciona — colunas editoriais limpas com filetes */}
        <section aria-label="Como Funciona" className="flex flex-col gap-5 pt-6 border-t border-white/10">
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
