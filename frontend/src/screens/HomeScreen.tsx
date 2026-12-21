import { ClubBadge } from '../components/ClubBadge';
import { PitchLines } from '../components/PitchLines';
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
}: HomeScreenProps) {
  const top5 = ranking.slice(0, 5);
  const visibleChallenges = openChallenges.slice(0, 5);

  return (
    <div className="stadium-backdrop min-h-screen w-full relative overflow-x-hidden flex flex-col justify-center px-4 py-6 md:px-6 md:py-10 lg:px-8">
      <PitchLines />
      <div className="stadium-glow pointer-events-none fixed inset-x-0 top-0 h-80" />

      <div className="relative z-10 w-full max-w-5xl mx-auto flex flex-col gap-6 lg:gap-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Logo + Club Card + CTAs + Desafio Diário */}
          <div className="lg:col-span-6 flex flex-col gap-5">
            <header className="flex flex-col items-center lg:items-start text-center lg:text-left gap-1.5">
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
                <button
                  type="button"
                  onClick={onOpenLanding}
                  className="broadcast-glass inline-flex items-center gap-1.5 px-3 py-1 rounded-full border hover:border-primary transition-colors"
                >
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
                    Duelo 1x1 ao vivo
                  </span>
                </button>
                {liveStats && liveStats.online_now >= 2 && (
                  <span className="broadcast-glass inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-primary/40 font-mono text-[12px] text-primary tabular-nums">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    {liveStats.online_now} online agora
                  </span>
                )}
              </div>
              <h1 className="font-display text-display-lg-mobile md:text-[44px] md:leading-[48px] text-on-surface uppercase tracking-tight leading-none mt-1">
                SUPER <span className="text-primary">TORCEDOR</span>
              </h1>
              <p className="font-body text-body-md md:text-body-lg text-on-surface-variant">
                Prove que a sua torcida manda no futebol — do Brasil ao mundo.
              </p>
            </header>

            {error && (
              <div className="rounded-lg border border-error bg-error-container px-4 py-2.5 text-center lg:text-left">
                <span className="font-body text-body-md text-on-error-container">{error}</span>
              </div>
            )}

            {/* Selected Club Card */}
            <article className="broadcast-glass w-full border rounded-lg p-4 md:p-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ClubBadge club={selectedClub} size="md" highlighted />
                <div className="flex flex-col min-w-0">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-surface-container-high border border-outline text-on-surface font-label text-label-md hover:border-primary transition-colors duration-state-change shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  swap_horiz
                </span>
                <span>Trocar time</span>
              </button>
            </article>

            {/* Primary & Secondary CTAs */}
            <section className="flex flex-col gap-3" aria-label="Modos de jogo">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!selectedClub}
                  onClick={onPlayRandom}
                  className="cta-glow w-full inline-flex items-center justify-center gap-2 min-h-14 px-4 py-3 rounded bg-primary text-on-primary font-headline text-label-lg uppercase tracking-wide transition-all duration-state-change ease-state-change hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
                >
                  <span
                    className="material-symbols-outlined text-[22px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    sports_soccer
                  </span>
                  <span>DESAFIAR RIVAL (1x1)</span>
                </button>

                <button
                  type="button"
                  disabled={!selectedClub}
                  onClick={onOpenGroupRoom}
                  className="w-full inline-flex items-center justify-center gap-2 min-h-14 px-4 py-3 rounded bg-secondary text-on-secondary font-headline text-label-lg uppercase tracking-wide transition-all duration-state-change ease-state-change hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
                >
                  <span
                    className="material-symbols-outlined text-[22px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    groups
                  </span>
                  <span>SALA DA GALERA (ATÉ 30)</span>
                </button>
              </div>

              <button
                type="button"
                disabled={!selectedClub}
                onClick={onCreateRoom}
                className="broadcast-glass w-full inline-flex items-center justify-center gap-2 min-h-12 px-5 py-3 rounded border text-on-surface font-headline text-label-lg uppercase tracking-wide transition-colors duration-state-change ease-state-change hover:bg-surface-container-high hover:border-secondary disabled:opacity-50"
              >
                <span
                  className="material-symbols-outlined text-[20px] text-secondary"
                  aria-hidden="true"
                >
                  group_add
                </span>
                <span>CRIAR SALA 1x1 COM AMIGO</span>
              </button>

              {/* Featured Desafio Diário Card */}
              <button
                type="button"
                disabled={!selectedClub}
                onClick={onOpenDaily}
                className={`broadcast-glass w-full border rounded-lg p-4 flex items-center justify-between gap-3 text-left transition-all duration-state-change disabled:opacity-50 ${
                  dailyCompleted
                    ? 'border-primary/60 hover:border-primary'
                    : 'border-secondary hover:bg-surface-container-high/80'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-sm border flex items-center justify-center shrink-0 ${
                      dailyCompleted
                        ? 'bg-primary-container border-primary text-primary'
                        : 'bg-secondary-container border-secondary text-secondary'
                    }`}
                  >
                    <span
                      className="material-symbols-outlined text-[22px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                      aria-hidden="true"
                    >
                      {dailyCompleted ? 'task_alt' : 'calendar_today'}
                    </span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-headline text-headline-md text-on-surface uppercase leading-none">
                      DESAFIO DIÁRIO
                    </span>
                    <span className="font-body text-body-md text-on-surface-variant truncate">
                      {dailyCompleted
                        ? `Concluído hoje • ${dailyCompleted.correct_count}/5 (${formatPoints(dailyCompleted.total_score)} pts)`
                        : '5 perguntas iguais pra todo mundo • +2 pts pro clube'}
                    </span>
                  </div>
                </div>
                <span
                  className={`font-label text-label-sm uppercase px-2.5 py-1 rounded-full border shrink-0 ${
                    dailyCompleted
                      ? 'bg-primary-container border-primary text-on-primary-container'
                      : 'bg-secondary-container border-secondary text-on-secondary-container'
                  }`}
                >
                  {dailyCompleted ? 'Ver' : 'Jogar'}
                </span>
              </button>
            </section>
          </div>

          {/* Right Column: Top 5 Torcidas de Hoje with Pontos / Aproveitamento Toggle */}
          <section
            aria-label="Top 5 Torcidas de Hoje"
            className="lg:col-span-6 broadcast-glass w-full border rounded-lg p-4 md:p-6 flex flex-col gap-3.5"
          >
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="material-symbols-outlined text-[22px] text-secondary shrink-0"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  emoji_events
                </span>
                <h3 className="font-headline text-headline-md md:text-[26px] text-on-surface uppercase">
                  Top 5 Torcidas de Hoje
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="inline-flex rounded-sm bg-surface-container-high border border-outline p-0.5">
                  <button
                    type="button"
                    onClick={() => onChangeRankingSort('points')}
                    className={`px-2.5 py-1 rounded-[6px] font-label text-label-sm uppercase transition-colors ${
                      rankingSort === 'points'
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    Pontos
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeRankingSort('efficiency')}
                    className={`px-2.5 py-1 rounded-[6px] font-label text-label-sm uppercase transition-colors ${
                      rankingSort === 'efficiency'
                        ? 'bg-secondary text-on-secondary'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    Aproveitamento
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onRefreshRanking}
                  title="Atualizar ranking"
                  className="text-primary hover:underline font-label text-label-sm uppercase"
                >
                  ↻
                </button>
              </div>
            </header>

            {top5.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-variant text-center py-6">
                {loading
                  ? 'Carregando ranking...'
                  : rankingSort === 'efficiency'
                    ? 'Nenhum clube atingiu o mínimo de 3 partidas hoje ainda.'
                    : 'Nenhuma partida ainda hoje. Entre em campo e lidere o ranking!'}
              </p>
            ) : (
              <ul className="divide-y divide-outline-variant">
                {top5.map((entry, idx) => (
                  <li
                    key={entry.club_id}
                    className="flex items-center justify-between py-3 gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`font-headline text-headline-md w-6 text-center tabular-nums ${
                          idx === 0 ? 'text-secondary' : 'text-on-surface-variant'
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
              <p className="font-mono text-[11px] text-on-surface-variant text-center pt-1">
                Filtro: clubes com mínimo de 3 partidas no dia
              </p>
            )}
          </section>
        </div>

        {/* Saguão de Desafios Abertos Agora (aparece quando há jogadores aguardando na fila) */}
        {visibleChallenges.length > 0 && (
          <section
            aria-label="Desafios Abertos Agora"
            className="broadcast-glass w-full border border-primary/40 rounded-lg p-4 md:p-5 flex flex-col gap-3"
          >
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
                <h2 className="font-headline text-headline-md text-on-surface uppercase">
                  DESAFIOS ABERTOS AGORA
                </h2>
              </div>
              <span className="font-mono text-[12px] text-on-surface-variant">
                {openChallenges.length} aguardando
              </span>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {visibleChallenges.map((ch) => (
                <article
                  key={ch.challenge_id}
                  className="rounded-md bg-surface-container-high/80 border border-outline p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ClubBadge club={ch.club} size="sm" />
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-md text-on-surface truncate leading-tight">
                        {ch.club.name}
                      </span>
                      <span className="font-mono text-[11px] text-on-surface-variant">
                        Aguardando há {formatWait(ch.waiting_seconds)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!selectedClub}
                    onClick={() => onAcceptChallenge(ch.challenge_id)}
                    className="px-3.5 py-2 rounded-sm bg-primary text-on-primary font-headline text-label-md uppercase tracking-wide hover:brightness-110 shrink-0 disabled:opacity-50"
                  >
                    ACEITAR
                  </button>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
