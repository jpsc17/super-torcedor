import { ClubBadge } from '../components/ClubBadge';
import { PitchLines } from '../components/PitchLines';
import { formatPoints } from '../config';
import type { Club, RankingEntry } from '../types';

interface LandingScreenProps {
  clubs: Club[];
  selectedClub: Club | null;
  ranking: RankingEntry[];
  loading: boolean;
  onSelectClub: (club: Club) => void;
  onGoHome: () => void;
  onOpenClubs: () => void;
  onPlayRandom: () => void;
  onOpenGroupRoom: () => void;
  onCreateRoom: () => void;
}

export function LandingScreen({
  clubs,
  selectedClub,
  ranking,
  loading,
  onSelectClub,
  onGoHome,
  onOpenClubs,
  onPlayRandom,
  onOpenGroupRoom,
  onCreateRoom,
}: LandingScreenProps) {
  const quickClubs = clubs.slice(0, 4);
  const top5 = ranking.slice(0, 5);

  return (
    <div className="stadium-backdrop-tall min-h-screen w-full relative overflow-x-hidden">
      <PitchLines tall />
      <div className="hero-glow pointer-events-none fixed inset-x-0 top-0 h-[420px]" />

      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 py-5 md:px-6 md:py-7 lg:px-8 flex flex-col gap-8 lg:gap-10">
        {/* 1. Top Navbar */}
        <header className="flex items-center justify-between gap-3 py-1">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2.5 min-w-0 text-left"
          >
            <span className="w-8 h-8 md:w-9 md:h-9 rounded-sm bg-primary flex items-center justify-center shrink-0">
              <span
                className="material-symbols-outlined text-[20px] md:text-[22px] text-on-primary"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                sports_soccer
              </span>
            </span>
            <span className="font-headline text-headline-md md:text-[26px] text-on-surface uppercase tracking-tight">
              SUPER <span className="text-primary">TORCEDOR</span>
            </span>
          </button>

          <span
            role="status"
            className="broadcast-glass inline-flex items-center gap-1.5 px-3 py-1 rounded-full border shrink-0"
          >
            <span className="w-2 h-2 rounded-full bg-primary shrink-0 animate-pulse" />
            <span className="font-label text-label-sm text-on-surface tabular-nums">
              1.240 em campo
            </span>
          </span>
        </header>

        {/* 2. Desktop 2-Column Hero + Live Ranking */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Hero + Club Selector + CTAs */}
          <section
            aria-label="Apresentação"
            className="lg:col-span-7 flex flex-col gap-5 md:gap-6"
          >
            <div className="flex flex-col gap-3 text-center lg:text-left items-center lg:items-start">
              <h1 className="font-display text-display-lg-mobile md:text-[46px] md:leading-[48px] lg:text-[54px] lg:leading-[56px] text-on-surface uppercase tracking-tight text-balance">
                SUA TORCIDA MANDA NO <span className="text-primary">FUTEBOL?</span>
              </h1>
              <p className="font-body text-body-lg md:text-[18px] text-on-surface-variant text-pretty max-w-xl">
                Duelos 1x1 de 7 perguntas em tempo real. Sem cadastro. Só paixão e velocidade.
              </p>
            </div>

            {/* Quick Club Selector Preview */}
            <div className="broadcast-glass border rounded-lg p-4 md:p-5 flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <ClubBadge club={selectedClub} size="md" highlighted />
                  <div className="flex flex-col min-w-0">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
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
                  className="px-3.5 py-2 rounded-sm bg-surface-container-high border border-outline text-on-surface hover:border-primary transition-colors duration-state-change shrink-0"
                >
                  <span className="font-label text-label-md">Trocar</span>
                </button>
              </div>

              {quickClubs.length > 0 && (
                <div className="grid grid-cols-4 gap-2">
                  {quickClubs.map((club) => {
                    const active = selectedClub?.id === club.id;
                    return (
                      <button
                        key={club.id}
                        type="button"
                        onClick={() => onSelectClub(club)}
                        className={`py-1.5 px-2 rounded-sm border text-center transition-colors duration-state-change ${
                          active
                            ? 'bg-primary-container border-primary text-on-primary-container'
                            : 'bg-surface-container-high border-outline text-on-surface-variant hover:border-primary'
                        }`}
                      >
                        <span className="font-label text-label-sm uppercase">{club.short_name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Primary & Secondary Hero CTAs */}
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!selectedClub}
                  onClick={onPlayRandom}
                  className="cta-glow w-full inline-flex items-center justify-center gap-2 min-h-14 px-5 py-3 rounded bg-primary text-on-primary font-headline text-label-lg uppercase tracking-wide transition-all duration-state-change ease-state-change hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
                >
                  <span
                    className="material-symbols-outlined text-[22px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    bolt
                  </span>
                  <span>ENTRAR EM CAMPO (1x1)</span>
                </button>

                <button
                  type="button"
                  disabled={!selectedClub}
                  onClick={onOpenGroupRoom}
                  className="w-full inline-flex items-center justify-center gap-2 min-h-14 px-5 py-3 rounded bg-secondary text-on-secondary font-headline text-label-lg uppercase tracking-wide transition-all duration-state-change ease-state-change hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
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
                className="broadcast-glass w-full inline-flex items-center justify-center gap-2 min-h-12 px-5 py-2.5 rounded border text-on-surface font-headline text-label-lg uppercase tracking-wide transition-colors duration-state-change ease-state-change hover:bg-surface-container-high hover:border-secondary disabled:opacity-50"
              >
                <span
                  className="material-symbols-outlined text-[20px] text-secondary"
                  aria-hidden="true"
                >
                  share
                </span>
                <span>DESAFIAR AMIGO 1x1 (SALA PRIVADA)</span>
              </button>
            </div>
          </section>

          {/* Right Column: Top 5 Torcidas + Clássico em Alta */}
          <aside
            aria-label="Rivalidades ao Vivo"
            className="lg:col-span-5 flex flex-col gap-4"
          >
            <article className="broadcast-glass border rounded-lg p-4 md:p-5 flex flex-col gap-3">
              <header className="flex items-center justify-between gap-2 border-b border-outline-variant pb-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="material-symbols-outlined text-[20px] text-secondary shrink-0"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    leaderboard
                  </span>
                  <h2 className="font-headline text-headline-md text-on-surface uppercase">
                    Top 5 Torcidas de Hoje
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onGoHome}
                  className="text-primary hover:underline shrink-0"
                >
                  <span className="font-label text-label-sm">Abrir arena</span>
                </button>
              </header>

              {top5.length === 0 ? (
                <p className="font-body text-body-md text-on-surface-variant text-center py-5">
                  {loading
                    ? 'Carregando ranking ao vivo...'
                    : 'Nenhuma partida registrada hoje. Seja o primeiro a pontuar!'}
                </p>
              ) : (
                <ul className="divide-y divide-outline-variant">
                  {top5.map((entry, idx) => (
                    <li
                      key={entry.club_id}
                      className="flex items-center justify-between py-2.5 gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`font-headline text-headline-md w-5 text-center tabular-nums ${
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
                          size="xs"
                        />
                        <span className="font-title text-title-md text-on-surface truncate">
                          {entry.club_name}
                        </span>
                      </div>
                      <span
                        className={`font-mono text-mono-md tabular-nums shrink-0 ${
                          idx === 0 ? 'text-primary' : 'text-on-surface'
                        }`}
                      >
                        {formatPoints(entry.points)} pts
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </article>

            {/* Clássico em Alta */}
            <article className="broadcast-glass border border-secondary rounded-lg p-4 md:p-5 flex items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5 min-w-0">
                <div className="inline-flex items-center gap-1">
                  <span
                    className="material-symbols-outlined text-[15px] text-secondary"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    local_fire_department
                  </span>
                  <span className="font-label text-label-sm text-secondary uppercase">
                    Clássico em Alta
                  </span>
                </div>
                <h3 className="font-headline text-headline-md text-on-surface uppercase">
                  Paysandu x Remo
                </h3>
                <span className="font-body text-body-md text-on-surface-variant">
                  Re-Pa pegando fogo hoje
                </span>
              </div>
              <button
                type="button"
                disabled={!selectedClub}
                onClick={onPlayRandom}
                className="inline-flex items-center justify-center min-h-11 px-4 py-2 rounded bg-secondary text-on-secondary font-headline text-label-lg uppercase tracking-wide shrink-0 hover:brightness-110 transition-all duration-state-change disabled:opacity-50"
              >
                <span>Jogar agora</span>
              </button>
            </article>
          </aside>
        </div>

        {/* 3. Como Funciona (3 colunas horizontais no tablet/desktop) */}
        <section aria-label="Como Funciona" className="flex flex-col gap-4">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase">
              Como Funciona
            </h2>
            <span className="font-label text-label-sm text-secondary uppercase">
              3 passos rápidos
            </span>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <article className="broadcast-glass border rounded-lg p-4 md:p-5 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-sm bg-primary-container border border-primary flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-[22px] text-primary"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  shield
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <h3 className="font-title text-title-md text-on-surface">1. Escolha seu Clube</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  BR e Internacionais
                </p>
              </div>
            </article>

            <article className="broadcast-glass border rounded-lg p-4 md:p-5 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-sm bg-secondary-container border border-secondary flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-[22px] text-secondary"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  timer
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <h3 className="font-title text-title-md text-on-surface">
                  2. 8 Segundos por Pergunta
                </h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Velocidade vale mais + Gol do Título 2x
                </p>
              </div>
            </article>

            <article className="broadcast-glass border rounded-lg p-4 md:p-5 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-sm bg-primary-container border border-primary flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-[22px] text-primary"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  emoji_events
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <h3 className="font-title text-title-md text-on-surface">3. Defenda sua Torcida</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Cada vitória sobe seu time no ranking
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* 4. Footer */}
        <footer className="flex flex-col md:flex-row items-center justify-between gap-4 pt-5 pb-3 border-t border-outline-variant text-center">
          <span className="font-mono text-mono-md text-on-surface-variant">
            supertorcedor.com.br
          </span>
          <div className="flex items-center gap-6 text-on-surface-variant">
            <span className="font-label text-label-sm">Regras</span>
            <span className="font-label text-label-sm">Privacidade</span>
            <span className="font-label text-label-sm">Parcerias</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
