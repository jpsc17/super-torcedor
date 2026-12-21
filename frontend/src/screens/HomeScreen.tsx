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
  const visibleChallenges = openChallenges.slice(0, 5);

  return (
    <div className="stadium-backdrop min-h-screen w-full relative overflow-x-hidden flex flex-col px-4 py-6 md:px-6 md:py-8 lg:px-8 pb-16">
      <PitchLines />

      <div className="relative z-10 w-full max-w-5xl mx-auto flex flex-col gap-8 flex-1">
        {/* Top editorial bar */}
        <header className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
          <button
            type="button"
            onClick={onOpenLanding}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="w-1.5 h-6 bg-primary shrink-0" />
            <span className="font-headline text-headline-md md:text-[26px] text-on-surface uppercase tracking-tight">
              SUPER <span className="text-primary">TORCEDOR</span>
            </span>
          </button>

          {liveStats && liveStats.online_now >= 2 ? (
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-[3px] bg-[#111827] border border-white/[0.08] font-mono text-[11px] text-primary uppercase tracking-wider tabular-nums">
              <span className="w-1.5 h-1.5 bg-primary animate-live-dot" />
              {liveStats.online_now} online agora
            </span>
          ) : (
            <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-widest">
              ARENA AO VIVO
            </span>
          )}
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
              <div className="rounded-[3px] border border-error bg-error-container px-4 py-2.5">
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
                className="px-3.5 py-2 rounded-[3px] bg-[#161F30] border border-white/10 text-on-surface font-label text-label-sm uppercase tracking-wider hover:border-primary transition-colors shrink-0"
              >
                Trocar time
              </button>
            </article>

            {/* Primary & Secondary CTAs */}
            <section className="flex flex-col gap-3" aria-label="Modos de jogo">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!selectedClub}
                  onClick={onPlayRandom}
                  className="w-full inline-flex items-center justify-center min-h-14 px-4 py-3 rounded-[3px] bg-primary text-on-primary font-headline text-label-lg uppercase tracking-wider transition-colors hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
                >
                  DESAFIAR RIVAL (1x1)
                </button>

                <button
                  type="button"
                  disabled={!selectedClub}
                  onClick={onOpenGroupRoom}
                  className="w-full inline-flex items-center justify-center min-h-14 px-4 py-3 rounded-[3px] bg-secondary text-on-secondary font-headline text-label-lg uppercase tracking-wider transition-colors hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
                >
                  SALA DA GALERA (ATÉ 30)
                </button>
              </div>

              <button
                type="button"
                disabled={!selectedClub}
                onClick={onCreateRoom}
                className="w-full inline-flex items-center justify-center min-h-12 px-5 py-2.5 rounded-[3px] bg-[#111827] border border-white/10 text-on-surface font-headline text-label-lg uppercase tracking-wider transition-colors hover:bg-[#161F30] hover:border-secondary disabled:opacity-50"
              >
                CRIAR SALA 1x1 COM AMIGO
              </button>

              {/* Featured Desafio Diário Strip */}
              <button
                type="button"
                disabled={!selectedClub}
                onClick={onOpenDaily}
                className={`w-full bg-[#111827] border border-white/[0.08] border-l-2 rounded-[3px] p-4 flex items-center justify-between gap-3 text-left transition-colors hover:bg-[#161F30] disabled:opacity-50 ${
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
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onChangeRankingSort('points')}
                    className={`pb-2.5 font-label text-label-sm uppercase tracking-wider border-b-2 transition-colors -mb-px ${
                      rankingSort === 'points'
                        ? 'border-primary text-on-surface'
                        : 'border-transparent text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    Pontos
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeRankingSort('efficiency')}
                    className={`pb-2.5 font-label text-label-sm uppercase tracking-wider border-b-2 transition-colors -mb-px ${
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
                  className="pb-2.5 font-mono text-[11px] text-primary uppercase hover:underline"
                >
                  Atualizar
                </button>
              </div>
            </header>

            {top5.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-variant py-8 border-b border-white/10">
                {loading
                  ? 'Carregando ranking...'
                  : rankingSort === 'efficiency'
                    ? 'Nenhum clube atingiu o mínimo de 3 partidas hoje ainda.'
                    : 'Nenhuma partida registrada hoje. Entre em campo e lidere o ranking.'}
              </p>
            ) : (
              <ul className="divide-y divide-white/10 border-b border-white/10">
                {top5.map((entry, idx) => (
                  <li
                    key={entry.club_id}
                    className="flex items-center justify-between py-3 gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`font-mono text-[14px] w-5 text-center tabular-nums ${
                          idx === 0 ? 'text-secondary font-bold' : 'text-on-surface-variant'
                        }`}
                      >
                        {entry.position}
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
                      className={`font-mono text-mono-md tabular-nums shrink-0 ${
                        idx === 0 ? 'text-primary' : 'text-on-surface'
                      }`}
                    >
                      {rankingSort === 'efficiency'
                        ? `${entry.win_rate.toFixed(1)}%`
                        : `${formatPoints(entry.points)} pts`}
                    </span>
                  </li>
                ))}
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
                    className="px-3.5 py-2 rounded-[3px] bg-primary text-on-primary font-headline text-label-md uppercase tracking-wider hover:brightness-110 shrink-0 disabled:opacity-50"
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
