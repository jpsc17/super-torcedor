import { ClubBadge } from '../components/ClubBadge';
import { PitchLines } from '../components/PitchLines';
import { SiteFooter, type LegalRoute } from '../components/SiteFooter';
import { formatPoints } from '../config';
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
  const top5 = ranking.slice(0, 5);
  const maxMetric = Math.max(
    ...top5.map((entry) => (rankingSort === 'efficiency' ? entry.win_rate : entry.points)),
    1,
  );
  const emptySlotsCount = Math.max(0, 5 - top5.length);
  const visibleChallenges = openChallenges.slice(0, 5);
  const liveLabel =
    liveStats && liveStats.online_now >= 2
      ? `${liveStats.online_now} online agora`
      : 'DUELOS AO VIVO';

  return (
    <div className="stadium-backdrop min-h-[100dvh] w-full relative overflow-x-clip flex flex-col px-4 py-6 md:px-6 md:py-8 lg:px-8 pb-16">
      <PitchLines />

      <div className="relative z-10 w-full max-w-5xl mx-auto flex flex-col gap-8 flex-1">
        {/* Top editorial bar */}
        <header className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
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
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Headline + Club + CTAs + Desafio Diário */}
          <div className="lg:col-span-6 flex flex-col gap-5">
            <div className="flex flex-col gap-1.5 border-l-2 border-primary pl-4">
              <h1 className="font-display text-display-lg-mobile md:text-[42px] md:leading-[44px] text-on-surface uppercase tracking-tight leading-none">
                ENTRE EM CAMPO
              </h1>
              <p className="font-body text-body-md md:text-body-lg text-on-surface-variant">
                Prove que a sua torcida manda no futebol — do Brasil ao mundo.
              </p>
            </div>

            {error && (
              <div role="alert" className="rounded-[3px] border border-error bg-error-container px-4 py-2.5">
                <span className="font-body text-body-md text-on-error-container">{error}</span>
              </div>
            )}

            {/* Selected Club Strip */}
            <article className="bg-[#111827] border border-white/[0.08] rounded-[3px] p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ClubBadge club={selectedClub} size="md" highlighted />
                <div className="flex flex-col min-w-0">
                  <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider">
                    Seu Clube
                  </span>
                  <h2 className="font-title text-title-lg text-on-surface truncate">
                    {selectedClub?.name || (loading ? 'Carregando...' : 'Escolher clube')}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenClubs}
                className={`btn-tactile px-3.5 py-2 rounded-[3px] bg-[#161F30] border border-white/10 text-on-surface font-label text-label-sm uppercase tracking-wider hover:border-primary/70 hover:bg-[#1B263B] shrink-0 ${FOCUS_RING}`}
              >
                Trocar time
              </button>
            </article>

            {/* Hierarquia clara de CTAs: 1 ponto focal primário + secundários coerentes */}
            <section className="flex flex-col gap-3" aria-label="Modos de jogo">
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

              {/* Featured Desafio Diário Strip */}
              <button
                type="button"
                disabled={!selectedClub}
                onClick={onOpenDaily}
                className={`btn-tactile w-full bg-[#111827] border border-white/[0.08] border-l-2 rounded-[3px] p-4 flex items-center justify-between gap-3 text-left hover:bg-[#161F30] disabled:opacity-50 ${FOCUS_RING} ${
                  dailyCompleted ? 'border-l-primary' : 'border-l-secondary'
                }`}
              >
                <div className="flex flex-col min-w-0 gap-0.5">
                  <span
                    className={`font-mono text-[11px] uppercase tracking-widest ${
                      dailyCompleted ? 'text-primary' : 'text-secondary'
                    }`}
                  >
                    {dailyCompleted ? 'CONCLUÍDO HOJE' : 'EDIÇÃO DO DIA • +2 PTS'}
                  </span>
                  <span className="font-headline text-headline-md text-on-surface uppercase leading-none">
                    DESAFIO DIÁRIO
                  </span>
                  <span className="font-body text-body-md text-on-surface-variant truncate tabular-nums">
                    {dailyCompleted
                      ? `${dailyCompleted.correct_count}/5 acertos — ${formatPoints(dailyCompleted.total_score)} pts`
                      : '5 perguntas fixas iguais para todos os torcedores'}
                  </span>
                </div>
                <span className="font-label text-label-sm uppercase tracking-wider px-3 py-1.5 rounded-[3px] bg-[#161F30] border border-white/10 text-on-surface shrink-0">
                  {dailyCompleted ? 'Ver resumo' : 'Jogar'}
                </span>
              </button>
            </section>
          </div>

          {/* Right Column: Ranking Editorial Table with Underlined Tabs */}
          <section aria-label="Top 5 Torcidas de Hoje" className="lg:col-span-6 flex flex-col">
            <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10">
              <div className="pb-2.5">
                <span className="font-mono text-[11px] text-secondary uppercase tracking-widest block">
                  CLASSIFICAÇÃO DIÁRIA
                </span>
                <h3 className="font-headline text-headline-md md:text-[26px] text-on-surface uppercase leading-tight">
                  Top 5 Torcidas de Hoje
                </h3>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-4" role="tablist" aria-label="Ordenação do ranking">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rankingSort === 'points'}
                    onClick={() => onChangeRankingSort('points')}
                    className={`pb-2.5 font-label text-label-sm uppercase tracking-wider border-b-2 transition-colors -mb-px rounded-t-[2px] ${FOCUS_RING} ${
                      rankingSort === 'points'
                        ? 'border-primary text-on-surface'
                        : 'border-transparent text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    Pontos
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rankingSort === 'efficiency'}
                    onClick={() => onChangeRankingSort('efficiency')}
                    className={`pb-2.5 font-label text-label-sm uppercase tracking-wider border-b-2 transition-colors -mb-px rounded-t-[2px] ${FOCUS_RING} ${
                      rankingSort === 'efficiency'
                        ? 'border-secondary text-on-surface'
                        : 'border-transparent text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    Aproveitamento
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onRefreshRanking}
                  className={`pb-2.5 font-mono text-[11px] text-primary uppercase hover:underline rounded-[2px] ${FOCUS_RING}`}
                >
                  Atualizar
                </button>
              </div>
            </header>

            {loading && top5.length === 0 ? (
              <ul className="divide-y divide-white/10 border-b border-white/10" aria-busy="true">
                {[1, 2, 3, 4, 5].map((n) => (
                  <li key={n} className="flex items-center justify-between py-3 gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-[13px] w-6 text-center tabular-nums text-white/20">
                        {String(n).padStart(2, '0')}
                      </span>
                      <span className="w-10 h-10 rounded-[2px] bg-white/[0.05] shrink-0" />
                      <div className="flex flex-col gap-1.5">
                        <span className="h-3.5 w-28 rounded-[2px] bg-white/[0.06]" />
                        <span className="h-2.5 w-20 rounded-[2px] bg-white/[0.04]" />
                      </div>
                    </div>
                    <span className="h-3.5 w-14 rounded-[2px] bg-white/[0.05]" />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="divide-y divide-white/10 border-b border-white/10">
                {top5.map((entry, idx) => {
                  const metricValue =
                    rankingSort === 'efficiency' ? entry.win_rate : entry.points;
                  const widthPct = Math.max(8, Math.round((metricValue / maxMetric) * 100));
                  return (
                    <li
                      key={entry.club_id}
                      className="relative flex items-center justify-between py-3 px-2 gap-3 overflow-hidden"
                    >
                      {/* Micro-barra editorial proporcional */}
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
                          size="sm"
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="font-title text-title-md text-on-surface truncate leading-tight">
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
                      className="flex items-center justify-between py-3 gap-3 text-on-surface-variant/55"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-[13px] w-6 text-center tabular-nums text-white/25 shrink-0">
                          {String(pos).padStart(2, '0')}
                        </span>
                        <span
                          aria-hidden="true"
                          className="w-10 h-10 rounded-[2px] border border-dashed border-white/10 bg-white/[0.015] shrink-0"
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="font-body text-body-md text-on-surface-variant/60 truncate">
                            Em disputa
                          </span>
                          <span className="font-mono text-[11px] text-white/25">
                            {rankingSort === 'efficiency' ? 'Mín. 3 jogos hoje' : 'Vaga aberta no Top 5'}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-[12px] tabular-nums text-white/25 shrink-0">
                        —
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}

            {rankingSort === 'efficiency' && (
              <p className="font-mono text-[11px] text-on-surface-variant pt-2.5">
                Critério: clubes com mínimo de 3 partidas disputadas no dia.
              </p>
            )}
          </section>
        </div>

        {/* Saguão de Desafios Abertos Agora */}
        {visibleChallenges.length > 0 && (
          <section
            aria-label="Desafios Abertos Agora"
            className="flex flex-col gap-3 pt-6 border-t border-white/10"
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
          </section>
        )}

        <div className="mt-auto pt-4">
          <SiteFooter onNavigateLegal={onNavigateLegal} />
        </div>
      </div>
    </div>
  );
}
