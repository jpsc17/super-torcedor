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
  const liveLabel =
    liveStats && liveStats.online_now >= 2
      ? `${liveStats.online_now} em campo agora`
      : 'DUELOS AO VIVO';

  return (
    <div className="stadium-backdrop-tall min-h-screen w-full relative overflow-x-hidden">
      <PitchLines tall />

      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 py-5 md:px-6 md:py-7 lg:px-8 flex flex-col gap-10 pb-16">
        {/* 1. Top Navbar Editorial */}
        <header className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2.5 min-w-0 text-left"
          >
            <span className="w-1.5 h-6 bg-primary shrink-0" />
            <span className="font-headline text-headline-md md:text-[26px] text-on-surface uppercase tracking-tight">
              SUPER <span className="text-primary">TORCEDOR</span>
            </span>
          </button>

          <span
            role="status"
            className="inline-flex items-center gap-2 px-3 py-1 rounded-[3px] bg-[#111827] border border-white/[0.08] shrink-0"
          >
            <span className="w-1.5 h-1.5 bg-primary animate-live-dot shrink-0" />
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
                  className="px-3.5 py-2 rounded-[3px] bg-[#161F30] border border-white/10 text-on-surface hover:border-primary transition-colors shrink-0"
                >
                  <span className="font-label text-label-sm uppercase tracking-wider">Trocar</span>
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
                        className={`py-2 px-2 rounded-[3px] border text-center transition-colors ${
                          active
                            ? 'bg-primary/15 border-primary text-primary'
                            : 'bg-[#161F30] border-white/[0.08] text-on-surface-variant hover:border-white/25 hover:text-on-surface'
                        }`}
                      >
                        <span className="font-mono text-[12px] uppercase tracking-wider">
                          {club.short_name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!selectedClub}
                  onClick={onPlayRandom}
                  className="w-full inline-flex items-center justify-center min-h-14 px-5 py-3 rounded-[3px] bg-primary text-on-primary font-headline text-label-lg uppercase tracking-wider transition-colors hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
                >
                  ENTRAR EM CAMPO (1x1)
                </button>

                <button
                  type="button"
                  disabled={!selectedClub}
                  onClick={onOpenGroupRoom}
                  className="w-full inline-flex items-center justify-center min-h-14 px-5 py-3 rounded-[3px] bg-secondary text-on-secondary font-headline text-label-lg uppercase tracking-wider transition-colors hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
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
                DESAFIAR AMIGO 1x1 (SALA PRIVADA)
              </button>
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
                  className="font-label text-label-sm uppercase text-primary hover:underline shrink-0"
                >
                  Abrir arena
                </button>
              </header>

              {top5.length === 0 ? (
                <p className="font-body text-body-md text-on-surface-variant py-6 border-b border-white/10">
                  {loading
                    ? 'Carregando ranking ao vivo...'
                    : 'Nenhuma partida registrada hoje. Seja o primeiro a pontuar.'}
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
            </section>

            {/* Clássico em Alta — faixa editorial com borda lateral */}
            <article className="bg-[#111827] border border-white/[0.08] border-l-2 border-l-secondary rounded-[3px] p-4 flex items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-mono text-[11px] text-secondary uppercase tracking-widest">
                  Clássico em Alta
                </span>
                <h3 className="font-headline text-headline-md text-on-surface uppercase">
                  Paysandu × Remo
                </h3>
                <span className="font-body text-body-md text-on-surface-variant">
                  Clássico direto vale +5 pts no ranking
                </span>
              </div>
              <button
                type="button"
                disabled={!selectedClub}
                onClick={onPlayRandom}
                className="inline-flex items-center justify-center min-h-11 px-4 py-2 rounded-[3px] bg-secondary text-on-secondary font-headline text-label-md uppercase tracking-wider shrink-0 hover:brightness-110 transition-colors disabled:opacity-50"
              >
                Jogar
              </button>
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
              <span className="font-mono text-[11px] text-primary">01</span>
              <h3 className="font-title text-title-md text-on-surface">Escolha seu Clube</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Clubes do Brasil, América do Sul e Europa prontos para você defender.
              </p>
            </article>

            <article className="border-l-2 border-secondary pl-4 flex flex-col gap-1">
              <span className="font-mono text-[11px] text-secondary">02</span>
              <h3 className="font-title text-title-md text-on-surface">8 Segundos por Pergunta</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Velocidade aumenta a pontuação no servidor e a 7ª rodada vale o dobro (2x).
              </p>
            </article>

            <article className="border-l-2 border-white/25 pl-4 flex flex-col gap-1">
              <span className="font-mono text-[11px] text-on-surface-variant">03</span>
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
