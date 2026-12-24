import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ClubBadge } from './ClubBadge';
import { formatPoints } from '../config';
import type { Club, SavedDailyResult } from '../types';

type ModeKey = 'play' | 'group' | 'private' | 'daily';

interface ArenaHubCanvasProps {
  selectedClub: Club | null;
  quickClubs?: Club[];
  loading: boolean;
  dailyCompleted: SavedDailyResult | null;
  onSelectClub?: (club: Club) => void;
  onOpenClubs: () => void;
  onPlayRandom: () => void;
  onOpenGroupRoom: () => void;
  onCreateRoom: () => void;
  onOpenDaily: () => void;
}

const EASE_BROADCAST = [0.22, 1, 0.36, 1] as const;
const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D16]';

// Curvas Bézier cúbicas saindo do Núcleo Central (500, 190) para os 4 nós
const PATHS: Record<ModeKey, string> = {
  play: 'M 500 190 C 425 190, 415 92, 316 92',
  group: 'M 500 190 C 425 190, 415 288, 316 288',
  private: 'M 500 190 C 575 190, 585 92, 684 92',
  daily: 'M 500 190 C 575 190, 585 288, 684 288',
};

export function ArenaHubCanvas({
  selectedClub,
  quickClubs = [],
  loading,
  dailyCompleted,
  onSelectClub,
  onOpenClubs,
  onPlayRandom,
  onOpenGroupRoom,
  onCreateRoom,
  onOpenDaily,
}: ArenaHubCanvasProps) {
  const prefersReduced = useReducedMotion();
  const [hovered, setHovered] = useState<ModeKey | null>(null);

  const getPathOpacity = (key: ModeKey, base: number) => {
    if (hovered === null) return base;
    return hovered === key ? 1 : 0.35;
  };

  const getStrokeWidth = (key: ModeKey, base: number) => {
    if (hovered === key) return base + 0.8;
    return base;
  };

  const nodeEntrance = (index: number) => ({
    initial: prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: prefersReduced ? 0 : 0.34,
      delay: prefersReduced ? 0 : 0.24 + index * 0.05,
      ease: EASE_BROADCAST,
    },
  });

  const clubAccent = selectedClub?.primary_color || '#22C55E';

  const renderNodeCard = (key: ModeKey, index: number, isMobile = false) => {
    const isDimmed = !isMobile && hovered !== null && hovered !== key;
    const hoverHandlers = isMobile
      ? {}
      : {
          onMouseEnter: () => setHovered(key),
          onMouseLeave: () => setHovered(null),
          onFocus: () => setHovered(key),
          onBlur: () => setHovered(null),
        };

    if (key === 'play') {
      return (
        <motion.div
          key="node-play"
          {...nodeEntrance(index)}
          style={{ opacity: isDimmed ? 0.72 : 1 }}
          className="transition-opacity duration-200"
        >
          <button
            type="button"
            disabled={!selectedClub}
            onClick={onPlayRandom}
            {...hoverHandlers}
            className={`hub-node-hover btn-primary-sweep w-full rounded-[3px] bg-primary text-on-primary border border-primary p-4 md:p-5 text-left flex flex-col gap-1.5 disabled:opacity-50 ${FOCUS_RING}`}
          >
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-on-primary/80 font-bold">
                MODO PRINCIPAL • RANQUEADO
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider px-1.5 py-0.5 rounded-[2px] bg-black/15 text-on-primary font-bold">
                1X1
              </span>
            </div>
            <span className="relative z-10 font-headline text-[22px] leading-tight uppercase tracking-wide">
              ENTRAR EM CAMPO (1X1)
            </span>
            <span className="relative z-10 font-body text-[13px] text-on-primary/85 leading-snug">
              7 rodadas ao vivo. Velocidade + Gol do Título 2x.
            </span>
          </button>
        </motion.div>
      );
    }

    if (key === 'group') {
      return (
        <motion.div
          key="node-group"
          {...nodeEntrance(index)}
          style={{ opacity: isDimmed ? 0.72 : 1 }}
          className="transition-opacity duration-200"
        >
          <button
            type="button"
            disabled={!selectedClub}
            onClick={onOpenGroupRoom}
            {...hoverHandlers}
            className={`hub-node-hover w-full rounded-[3px] bg-[#111827] border border-white/[0.09] border-l-2 border-l-secondary/80 p-4 text-left flex flex-col gap-1.5 hover:bg-[#161F30] hover:border-white/20 hover:border-l-secondary disabled:opacity-50 ${FOCUS_RING}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-secondary">
                MULTIPLAYER EM GRUPO
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-on-surface-variant">
                2–30 JOGADORES
              </span>
            </div>
            <span className="font-headline text-[19px] leading-tight text-on-surface uppercase tracking-wide whitespace-nowrap">
              SALA DA GALERA (ATÉ 30)
            </span>
            <span className="font-body text-[13px] text-on-surface-variant leading-snug">
              Pódio ao vivo para amigos, grupos e resenha.
            </span>
          </button>
        </motion.div>
      );
    }

    if (key === 'private') {
      return (
        <motion.div
          key="node-private"
          {...nodeEntrance(index)}
          style={{ opacity: isDimmed ? 0.72 : 1 }}
          className="transition-opacity duration-200"
        >
          <button
            type="button"
            disabled={!selectedClub}
            onClick={onCreateRoom}
            {...hoverHandlers}
            className={`hub-node-hover w-full rounded-[3px] bg-[#111827] border border-white/[0.09] p-4 text-left flex flex-col gap-1.5 hover:bg-[#161F30] hover:border-white/25 disabled:opacity-50 ${FOCUS_RING}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-on-surface-variant">
                CÓDIGO DE 4 LETRAS
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-on-surface-variant">
                SEM BOT
              </span>
            </div>
            <span className="font-headline text-[19px] leading-tight text-on-surface uppercase tracking-wide whitespace-nowrap">
              DESAFIAR AMIGO (PRIVADA)
            </span>
            <span className="font-body text-[13px] text-on-surface-variant leading-snug">
              Gere um link direto e chame seu rival no WhatsApp.
            </span>
          </button>
        </motion.div>
      );
    }

    return (
      <motion.div
        key="node-daily"
        {...nodeEntrance(index)}
        style={{ opacity: isDimmed ? 0.72 : 1 }}
        className="transition-opacity duration-200"
      >
        <button
          type="button"
          disabled={!selectedClub}
          onClick={onOpenDaily}
          {...hoverHandlers}
          className={`hub-node-hover w-full rounded-[3px] bg-[#111827] border border-dashed border-white/15 border-l-2 p-4 text-left flex flex-col gap-1.5 hover:bg-[#161F30] hover:border-secondary/60 disabled:opacity-50 ${FOCUS_RING} ${
            dailyCompleted ? 'border-l-primary' : 'border-l-secondary'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`font-mono text-[10px] uppercase tracking-[0.18em] ${
                dailyCompleted ? 'text-primary' : 'text-secondary'
              }`}
            >
              {dailyCompleted ? 'CONCLUÍDO HOJE' : 'RECORRENTE • +2 PTS'}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-on-surface-variant">
              {dailyCompleted ? 'VER RESUMO' : '5 PERGUNTAS'}
            </span>
          </div>
          <span className="font-headline text-[19px] leading-tight text-on-surface uppercase tracking-wide">
            DESAFIO DIÁRIO (+2 PTS)
          </span>
          <span className="font-body text-[13px] text-on-surface-variant leading-snug truncate tabular-nums">
            {dailyCompleted
              ? `${dailyCompleted.correct_count}/5 acertos — ${formatPoints(dailyCompleted.total_score)} pts`
              : 'Mesmas 5 perguntas para todas as torcidas hoje.'}
          </span>
        </button>
      </motion.div>
    );
  };

  return (
    <section aria-label="Mapa tático de modos de jogo" className="w-full">
      {/* ==================== DESKTOP (>= 1024px): CANVAS ESPACIAL BÉZIER ==================== */}
      <div className="hidden lg:block relative w-full min-h-[390px] py-2">
        {/* Camada SVG Bézier atrás dos nós */}
        <svg
          viewBox="0 0 1000 380"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full z-0"
          aria-hidden="true"
        >
          {/* Fio 1: Principal 1x1 (sólido verde-esmeralda + 2 partículas em loop) */}
          <motion.path
            id="hub-path-play"
            d={PATHS.play}
            fill="none"
            stroke="#22C55E"
            strokeWidth={getStrokeWidth('play', 2.0)}
            strokeLinecap="round"
            initial={prefersReduced ? { pathLength: 1, opacity: 0.85 } : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: getPathOpacity('play', 0.85) }}
            transition={{
              pathLength: { duration: prefersReduced ? 0 : 0.6, ease: EASE_BROADCAST },
              opacity: { duration: 0.2 },
            }}
          />

          {/* Fio 2: Sala da Galera (contínuo sutil) */}
          <motion.path
            id="hub-path-group"
            d={PATHS.group}
            fill="none"
            stroke={hovered === 'group' ? '#FACC15' : 'rgba(248, 250, 252, 0.24)'}
            strokeWidth={getStrokeWidth('group', 1.4)}
            strokeLinecap="round"
            initial={prefersReduced ? { pathLength: 1, opacity: 0.7 } : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: getPathOpacity('group', 0.7) }}
            transition={{
              pathLength: { duration: prefersReduced ? 0 : 0.6, delay: prefersReduced ? 0 : 0.06, ease: EASE_BROADCAST },
              opacity: { duration: 0.2 },
            }}
          />

          {/* Fio 3: Desafiar Amigo Privada (contínuo sutil) */}
          <motion.path
            id="hub-path-private"
            d={PATHS.private}
            fill="none"
            stroke={hovered === 'private' ? '#F8FAFC' : 'rgba(248, 250, 252, 0.24)'}
            strokeWidth={getStrokeWidth('private', 1.4)}
            strokeLinecap="round"
            initial={prefersReduced ? { pathLength: 1, opacity: 0.7 } : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: getPathOpacity('private', 0.7) }}
            transition={{
              pathLength: { duration: prefersReduced ? 0 : 0.6, delay: prefersReduced ? 0 : 0.06, ease: EASE_BROADCAST },
              opacity: { duration: 0.2 },
            }}
          />

          {/* Fio 4: Desafio Diário (linha tracejada animada recorrente) */}
          <motion.path
            id="hub-path-daily"
            d={PATHS.daily}
            fill="none"
            stroke={hovered === 'daily' ? '#FACC15' : 'rgba(250, 204, 21, 0.48)'}
            strokeWidth={getStrokeWidth('daily', 1.5)}
            strokeDasharray="6 6"
            strokeLinecap="round"
            className="svg-dash-flow"
            initial={prefersReduced ? { pathLength: 1, opacity: 0.8 } : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: getPathOpacity('daily', 0.8) }}
            transition={{
              pathLength: { duration: prefersReduced ? 0 : 0.6, delay: prefersReduced ? 0 : 0.1, ease: EASE_BROADCAST },
              opacity: { duration: 0.2 },
            }}
          />

          {/* Partículas luminosas no fio principal (ENTRAR EM CAMPO 1x1) */}
          {!prefersReduced && (
            <>
              <circle
                r="3.2"
                fill="#86EFAC"
                opacity={hovered && hovered !== 'play' ? 0.25 : 0.95}
              >
                <animateMotion dur="2.8s" repeatCount="indefinite" path={PATHS.play} />
              </circle>
              <circle
                r="2.4"
                fill="#22C55E"
                opacity={hovered && hovered !== 'play' ? 0.2 : 0.85}
              >
                <animateMotion
                  dur="2.8s"
                  begin="1.4s"
                  repeatCount="indefinite"
                  path={PATHS.play}
                />
              </circle>
            </>
          )}

          {/* Partícula sutil no hover do nó SALA DA GALERA */}
          {!prefersReduced && hovered === 'group' && (
            <circle r="3" fill="#FACC15" opacity="0.95">
              <animateMotion dur="1.6s" repeatCount="indefinite" path={PATHS.group} />
            </circle>
          )}
        </svg>

        {/* Grid 12 colunas sobre o SVG: 4 cols esquerda | 4 cols núcleo central | 4 cols direita */}
        <div className="relative z-10 grid grid-cols-12 items-center min-h-[380px] gap-4">
          {/* Coluna Esquerda: 2 Nós */}
          <div className="col-span-4 flex flex-col justify-between gap-10">
            {renderNodeCard('play', 0)}
            {renderNodeCard('group', 1)}
          </div>

          {/* Núcleo Central — Círculo Central com Clube Selecionado */}
          <div className="col-span-4 flex flex-col items-center justify-center gap-3">
            <div className="relative w-48 h-48 flex items-center justify-center">
              {/* Aura radial controlada na cor do clube */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 rounded-full opacity-20"
                style={{
                  background: `radial-gradient(circle, ${clubAccent} 0%, transparent 70%)`,
                }}
              />

              {/* Anel orbital externo girando devagar */}
              <svg
                viewBox="0 0 200 200"
                className="pointer-events-none absolute inset-0 w-full h-full orbit-ring-cw"
                aria-hidden="true"
              >
                <circle
                  cx="100"
                  cy="100"
                  r="94"
                  fill="none"
                  stroke="rgba(248, 250, 252, 0.14)"
                  strokeWidth="1"
                  strokeDasharray="18 10 4 10"
                />
                <circle cx="100" cy="6" r="2.5" fill="#22C55E" />
                <circle cx="100" cy="194" r="2" fill="rgba(248, 250, 252, 0.45)" />
              </svg>

              {/* Anel orbital interno contra-rotativo */}
              <svg
                viewBox="0 0 200 200"
                className="pointer-events-none absolute inset-3 w-[calc(100%-24px)] h-[calc(100%-24px)] orbit-ring-ccw"
                aria-hidden="true"
              >
                <circle
                  cx="100"
                  cy="100"
                  r="86"
                  fill="none"
                  stroke="rgba(248, 250, 252, 0.1)"
                  strokeWidth="1"
                  strokeDasharray="3 8"
                />
              </svg>

              {/* Disco central do clube */}
              <div className="relative z-10 w-32 h-32 rounded-full bg-[#111827] border border-white/15 flex flex-col items-center justify-center gap-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                <motion.div
                  key={selectedClub?.id ?? 'none'}
                  initial={prefersReduced ? false : { scale: 0.85, opacity: 0.5 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                >
                  <ClubBadge club={selectedClub} size="xl" highlighted />
                </motion.div>
              </div>
            </div>

            <div className="flex flex-col items-center gap-1.5 text-center">
              <span className="font-mono text-[10px] text-on-surface-variant uppercase tracking-[0.2em]">
                SEU CLUBE EM CAMPO
              </span>
              <h2 className="font-title text-title-lg text-on-surface leading-none">
                {selectedClub?.name || (loading ? 'Carregando...' : 'Escolher clube')}
              </h2>
              <button
                type="button"
                onClick={onOpenClubs}
                className={`btn-tactile mt-1 px-3.5 py-1.5 rounded-[3px] bg-[#161F30] border border-white/10 text-on-surface font-label text-[11px] uppercase tracking-wider hover:border-primary/70 hover:bg-[#1B263B] ${FOCUS_RING}`}
              >
                TROCAR TIME
              </button>

              {quickClubs.length > 0 && onSelectClub && (
                <div className="flex items-center gap-1.5 mt-1" role="group" aria-label="Seleção rápida de clube">
                  {quickClubs.map((club) => {
                    const active = selectedClub?.id === club.id;
                    return (
                      <button
                        key={club.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSelectClub(club)}
                        className={`btn-tactile flex items-center gap-1 px-2 py-1 rounded-[3px] border text-[11px] font-mono uppercase ${FOCUS_RING} ${
                          active
                            ? 'bg-primary/15 border-primary text-primary font-bold'
                            : 'bg-[#111827] border-white/[0.08] text-on-surface-variant hover:border-white/25 hover:text-on-surface'
                        }`}
                      >
                        <ClubBadge club={club} size="2xs" />
                        <span>{club.short_name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Coluna Direita: 2 Nós */}
          <div className="col-span-4 flex flex-col justify-between gap-10">
            {renderNodeCard('private', 2)}
            {renderNodeCard('daily', 3)}
          </div>
        </div>
      </div>

      {/* ==================== MOBILE (< 1024px): FLUXO VERTICAL COM LINHA SVG CENTRAL ==================== */}
      <div className="lg:hidden flex flex-col items-center w-full">
        {/* Núcleo compacto no topo */}
        <div className="flex flex-col items-center gap-2.5 text-center">
          <div className="relative w-32 h-32 flex items-center justify-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 rounded-full opacity-20"
              style={{
                background: `radial-gradient(circle, ${clubAccent} 0%, transparent 70%)`,
              }}
            />
            <svg
              viewBox="0 0 140 140"
              className="pointer-events-none absolute inset-0 w-full h-full orbit-ring-cw"
              aria-hidden="true"
            >
              <circle
                cx="70"
                cy="70"
                r="65"
                fill="none"
                stroke="rgba(248, 250, 252, 0.16)"
                strokeWidth="1"
                strokeDasharray="14 8 3 8"
              />
              <circle cx="70" cy="5" r="2.2" fill="#22C55E" />
            </svg>
            <div className="relative z-10 w-24 h-24 rounded-full bg-[#111827] border border-white/15 flex items-center justify-center">
              <motion.div
                key={`mob-${selectedClub?.id ?? 'none'}`}
                initial={prefersReduced ? false : { scale: 0.85, opacity: 0.5 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              >
                <ClubBadge club={selectedClub} size="lg" highlighted />
              </motion.div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="font-title text-title-lg text-on-surface">
              {selectedClub?.name || (loading ? 'Carregando...' : 'Escolher clube')}
            </span>
            <button
              type="button"
              onClick={onOpenClubs}
              className={`btn-tactile px-2.5 py-1 rounded-[3px] bg-[#161F30] border border-white/10 text-on-surface font-label text-[11px] uppercase tracking-wider hover:border-primary/70 ${FOCUS_RING}`}
            >
              Trocar
            </button>
          </div>

          {quickClubs.length > 0 && onSelectClub && (
            <div className="grid grid-cols-4 gap-1.5 w-full max-w-sm mt-1" role="group" aria-label="Seleção rápida de clube">
              {quickClubs.map((club) => {
                const active = selectedClub?.id === club.id;
                return (
                  <button
                    key={club.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectClub(club)}
                    className={`btn-tactile flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-[3px] border text-[11px] font-mono uppercase ${FOCUS_RING} ${
                      active
                        ? 'bg-primary/15 border-primary text-primary font-bold'
                        : 'bg-[#111827] border-white/[0.08] text-on-surface-variant'
                    }`}
                  >
                    <ClubBadge club={club} size="2xs" />
                    <span>{club.short_name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Conector SVG vertical central ligando o núcleo aos 4 cards */}
        <div className="relative w-full mt-2">
          <svg
            viewBox="0 0 20 36"
            className="mx-auto w-5 h-9 block"
            aria-hidden="true"
          >
            <motion.path
              d="M 10 0 L 10 36"
              fill="none"
              stroke="#22C55E"
              strokeWidth="1.5"
              initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: prefersReduced ? 0 : 0.4, ease: EASE_BROADCAST }}
            />
            <circle cx="10" cy="18" r="2.5" fill="#22C55E" />
          </svg>

          <div className="relative flex flex-col gap-3 w-full">
            {/* Linha vertebral sutil atrás dos cards no mobile */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2 bg-white/10 z-0"
            />
            <div className="relative z-10 flex flex-col gap-3">
              {renderNodeCard('play', 0, true)}
              {renderNodeCard('group', 1, true)}
              {renderNodeCard('private', 2, true)}
              {renderNodeCard('daily', 3, true)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
