import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ClubBadge } from '../components/ClubBadge';
import { PitchLines } from '../components/PitchLines';
import { formatPoints } from '../config';
import type { MatchFoundEvent, RoundResultEvent, RoundStartEvent } from '../types';

interface ArenaDuelScreenProps {
  match: MatchFoundEvent;
  currentRound: RoundStartEvent | null;
  roundResult: RoundResultEvent | null;
  selectedIndex: number | null;
  opponentAnswered: boolean;
  playerScore: number;
  opponentScore: number;
  onSubmitAnswer: (index: number) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];
const EASE_BROADCAST = [0.22, 1, 0.36, 1] as const;
const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D16]';

function AnimatedScore({ value, highlight = false }: { value: number; highlight?: boolean }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <span
        className={`font-headline text-headline-md md:text-[28px] tabular-nums leading-none ${
          highlight ? 'text-primary' : 'text-on-surface'
        }`}
      >
        {formatPoints(value)}
      </span>
    );
  }

  return (
    <div className="relative h-[26px] md:h-[30px] overflow-hidden flex items-center">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -14, opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE_BROADCAST }}
          className={`inline-block font-headline text-headline-md md:text-[28px] tabular-nums leading-none ${
            highlight ? 'text-primary' : 'text-on-surface'
          }`}
        >
          {formatPoints(value)}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

export function ArenaDuelScreen({
  match,
  currentRound,
  roundResult,
  selectedIndex,
  opponentAnswered,
  playerScore,
  opponentScore,
  onSubmitAnswer,
}: ArenaDuelScreenProps) {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState<'reading' | 'answering' | 'reveal'>('reading');
  const [remainingMs, setRemainingMs] = useState<number>(8000);
  const [streak, setStreak] = useState(0);
  const [vsMinElapsed, setVsMinElapsed] = useState(false);
  const lastProcessedRoundRef = useRef<number | null>(null);

  // Entrada de confronto VS de TV (~950ms mínimo dentro da fase de leitura, sem atrasar o timer)
  useEffect(() => {
    setStreak(0);
    lastProcessedRoundRef.current = null;
    if (prefersReduced) {
      setVsMinElapsed(true);
      return;
    }
    setVsMinElapsed(false);
    const id = window.setTimeout(() => setVsMinElapsed(true), 950);
    return () => window.clearTimeout(id);
  }, [match.match_session_id, prefersReduced]);

  // Controle de sequência de acertos (streak)
  useEffect(() => {
    if (!roundResult) return;
    if (lastProcessedRoundRef.current === roundResult.round) return;
    lastProcessedRoundRef.current = roundResult.round;
    if (roundResult.you.is_correct) {
      setStreak((prev) => prev + 1);
    } else {
      setStreak(0);
    }
  }, [roundResult]);

  useEffect(() => {
    if (!currentRound) return;

    if (roundResult && roundResult.round === currentRound.round) {
      setPhase('reveal');
      setRemainingMs(0);
      return;
    }

    setPhase('reading');
    setRemainingMs(currentRound.answer_phase_ms);

    let intervalId: number | undefined;
    const readTimer = window.setTimeout(() => {
      setPhase('answering');
      const deadline = Date.now() + currentRound.answer_phase_ms;
      intervalId = window.setInterval(() => {
        const left = Math.max(0, deadline - Date.now());
        setRemainingMs(left);
        if (left <= 0 && intervalId !== undefined) {
          window.clearInterval(intervalId);
        }
      }, 50);
    }, currentRound.read_phase_ms);

    return () => {
      window.clearTimeout(readTimer);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [currentRound, roundResult]);

  const showVsIntro = !currentRound || !vsMinElapsed;
  const isLocked =
    showVsIntro || !currentRound || phase !== 'answering' || selectedIndex !== null || roundResult !== null;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isLocked || event.repeat) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const key = event.key.toUpperCase();
      const map: Record<string, number> = {
        '1': 0,
        A: 0,
        '2': 1,
        B: 1,
        '3': 2,
        C: 2,
        '4': 3,
        D: 3,
      };
      if (key in map) {
        event.preventDefault();
        onSubmitAnswer(map[key]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLocked, onSubmitAnswer]);

  const answerPhaseMs = currentRound?.answer_phase_ms || 8000;
  const progressRatio =
    phase === 'reading' ? 1 : Math.max(0, Math.min(1, remainingMs / answerPhaseMs));
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const formattedSeconds = `${String(secondsLeft).padStart(2, '0')}s`;

  const isUrgentRed = phase === 'answering' && secondsLeft <= 2;
  const isUrgentAmber = phase === 'answering' && secondsLeft === 3;
  const isUrgent = isUrgentRed || isUrgentAmber;

  const roundLabel = currentRound
    ? currentRound.is_penalty
      ? 'PÊN.'
      : `${Math.min(currentRound.round, currentRound.total_regular_rounds)}/${currentRound.total_regular_rounds}`
    : `0/${match.total_regular_rounds}`;

  const timerBarColorClass =
    phase === 'reading'
      ? 'bg-secondary'
      : isUrgentRed
        ? 'bg-error'
        : isUrgentAmber
          ? 'bg-amber-400'
          : 'bg-primary';

  const timerTextColorClass =
    phase === 'reading'
      ? 'text-secondary'
      : isUrgentRed
        ? 'text-error'
        : isUrgentAmber
          ? 'text-amber-400'
          : 'text-primary';

  const difficultyLabel = !currentRound
    ? null
    : currentRound.is_penalty
      ? 'PÊNALTIS • MORTE SÚBITA'
      : currentRound.is_title_goal
        ? `GOL DO TÍTULO ${currentRound.multiplier}X`
        : currentRound.difficulty === 'easy'
          ? 'NÍVEL FÁCIL'
          : currentRound.difficulty === 'medium'
            ? 'NÍVEL MÉDIO'
            : 'NÍVEL DIFÍCIL';

  return (
    <div className="stadium-backdrop min-h-[100dvh] w-full relative overflow-x-clip flex flex-col justify-center px-4 py-5 md:px-6 md:py-8">
      <PitchLines />

      <div className="relative z-10 w-full max-w-2xl mx-auto flex flex-col gap-4 md:gap-5">
        <AnimatePresence mode="wait">
          {showVsIntro ? (
            /* Tela de Confronto VS estilo transmissão esportiva */
            <motion.section
              key="vs-intro"
              aria-label="Confronto da partida"
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: prefersReduced ? 0 : 0.22, ease: EASE_BROADCAST }}
              className="bg-[#111827] border border-white/[0.08] border-t-2 border-t-primary rounded-[3px] px-5 py-10 md:px-8 md:py-12 flex flex-col items-center gap-6 text-center overflow-hidden"
            >
              <span className="font-mono text-[11px] text-primary uppercase tracking-[0.22em]">
                CONFRONTO CONFIRMADO • {match.total_regular_rounds} RODADAS
              </span>

              <div className="w-full grid grid-cols-3 items-center gap-3">
                <motion.div
                  initial={prefersReduced ? false : { x: -48, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ duration: prefersReduced ? 0 : 0.36, ease: EASE_BROADCAST }}
                  className="flex flex-col items-center gap-2.5 min-w-0"
                >
                  <ClubBadge club={match.you.club} size="xl" highlighted />
                  <span className="font-title text-title-md md:text-title-lg text-on-surface truncate max-w-full">
                    {match.you.club.name}
                  </span>
                  <span className="font-mono text-[11px] text-primary uppercase">Você</span>
                </motion.div>

                <motion.div
                  initial={prefersReduced ? false : { scale: 1.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={
                    prefersReduced
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 420, damping: 24, delay: 0.1 }
                  }
                  className="flex flex-col items-center justify-center"
                >
                  <span className="font-display text-[44px] md:text-[56px] leading-none text-secondary tracking-tight">
                    VS
                  </span>
                </motion.div>

                <motion.div
                  initial={prefersReduced ? false : { x: 48, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ duration: prefersReduced ? 0 : 0.36, ease: EASE_BROADCAST }}
                  className="flex flex-col items-center gap-2.5 min-w-0"
                >
                  <ClubBadge club={match.opponent.club} size="xl" />
                  <span className="font-title text-title-md md:text-title-lg text-on-surface truncate max-w-full">
                    {match.opponent.club.name}
                  </span>
                  <span className="font-mono text-[11px] text-on-surface-variant uppercase">
                    {match.is_bot_match ? 'Rival' : match.opponent.name.slice(0, 12)}
                  </span>
                </motion.div>
              </div>

              <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-widest">
                A bola vai rolar...
              </span>
            </motion.section>
          ) : (
            <motion.div
              key="arena-live"
              initial={prefersReduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReduced ? 0 : 0.24, ease: EASE_BROADCAST }}
              className="flex flex-col gap-4 md:gap-5"
            >
              {/* Placar Dinâmico + Barra de Tempo */}
              <header className="flex flex-col gap-3">
                <div className="bg-[#111827] border border-white/[0.08] rounded-[3px] p-3 md:p-4 flex items-center justify-between gap-3">
                  {/* Player */}
                  <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
                    <ClubBadge club={match.you.club} size="sm" highlighted />
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[11px] text-primary uppercase truncate">
                          Você • {match.you.club.short_name}
                        </span>
                        <AnimatePresence>
                          {streak >= 2 && (
                            <motion.span
                              key={`streak-${streak}`}
                              initial={prefersReduced ? false : { scale: 0.8, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0.85, opacity: 0 }}
                              transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                              className="px-1.5 py-0.5 rounded-[2px] bg-secondary/15 border border-secondary/40 font-mono text-[10px] text-secondary uppercase tabular-nums shrink-0"
                            >
                              {streak}X
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </div>
                      <AnimatedScore value={playerScore} highlight={playerScore > opponentScore} />
                    </div>
                  </div>

                  {/* Round Indicator */}
                  <span
                    role="status"
                    className="inline-flex items-center px-3 py-1 rounded-[3px] bg-[#161F30] border border-white/10 text-on-surface font-mono text-label-md tabular-nums shrink-0"
                  >
                    {roundLabel}
                  </span>

                  {/* Opponent */}
                  <div className="flex items-center gap-2.5 md:gap-3 min-w-0 justify-end text-right">
                    <div className="flex flex-col min-w-0 items-end">
                      <span className="font-mono text-[11px] text-on-surface-variant uppercase truncate">
                        {match.is_bot_match ? 'Rival' : match.opponent.name.slice(0, 10)} •{' '}
                        {match.opponent.club.short_name}
                      </span>
                      <AnimatedScore value={opponentScore} />
                    </div>
                    <ClubBadge club={match.opponent.club} size="sm" />
                  </div>
                </div>

                {/* Barra de tempo GPU (scaleX) com tensão progressiva nos últimos 3s */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-none bg-[#161F30] border border-white/[0.08] overflow-hidden">
                    <div
                      className={`h-full w-full transition-[transform,background-color] duration-75 ease-out ${timerBarColorClass}`}
                      style={{
                        transform: `scaleX(${progressRatio})`,
                        transformOrigin: 'left center',
                      }}
                    />
                  </div>
                  <span
                    className={`inline-block font-mono text-mono-md tabular-nums shrink-0 transition-colors duration-150 ${timerTextColorClass} ${
                      isUrgent ? 'animate-urgent-pulse font-bold' : ''
                    }`}
                  >
                    {phase === 'reading' ? 'LEIA' : formattedSeconds}
                  </span>
                </div>
              </header>

              {/* Pergunta */}
              <main className="flex flex-col gap-2">
                <motion.article
                  key={`q-${currentRound?.round ?? 'wait'}`}
                  initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: prefersReduced ? 0 : 0.24, ease: EASE_BROADCAST }}
                  className="bg-[#111827] border border-white/[0.08] border-l-2 border-l-primary rounded-[3px] px-5 py-5 md:px-7 md:py-6 flex flex-col gap-2.5"
                >
                  {currentRound && (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                        <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider">
                          {currentRound.category}
                        </span>
                        {difficultyLabel && (
                          <span
                            role="status"
                            className={`font-mono text-[11px] uppercase tracking-wider ${
                              currentRound.is_penalty
                                ? 'text-error'
                                : currentRound.is_title_goal
                                  ? 'text-secondary'
                                  : 'text-on-surface-variant'
                            }`}
                          >
                            {difficultyLabel}
                          </span>
                        )}
                      </div>
                      <h1 className="font-title text-title-lg md:text-[22px] md:leading-[30px] text-on-surface text-balance">
                        {currentRound.prompt}
                      </h1>
                      {roundResult?.explanation && (
                        <motion.p
                          initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: prefersReduced ? 0 : 0.2, ease: EASE_BROADCAST }}
                          className="font-body text-body-md text-on-primary-container bg-primary-container/80 border-l-2 border-primary px-3.5 py-2.5 mt-1"
                        >
                          {roundResult.explanation}
                        </motion.p>
                      )}
                    </>
                  )}
                </motion.article>
              </main>

              {/* Alternativas com entrada em cascata (35ms), flash de acerto + badge flutuante e shake de erro */}
              <section aria-label="Alternativas da pergunta" className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 min-h-5 relative">
                  <div className="flex items-center gap-2">
                    {opponentAnswered && !roundResult ? (
                      <motion.span
                        initial={prefersReduced ? false : { opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: prefersReduced ? 0 : 0.18, ease: EASE_BROADCAST }}
                        role="status"
                        className="px-2.5 py-0.5 rounded-[3px] bg-primary/15 border border-primary/50 text-primary font-mono text-[11px] uppercase tracking-wider"
                      >
                        Rival já cravou
                      </motion.span>
                    ) : phase === 'reading' && currentRound ? (
                      <span className="font-mono text-[11px] text-secondary uppercase tracking-wider">
                        Leia a pergunta — respostas liberam em 2s
                      </span>
                    ) : (
                      <span className="hidden md:inline font-mono text-[11px] text-on-surface-variant uppercase tracking-wider">
                        Teclado: A–D ou 1–4
                      </span>
                    )}
                  </div>

                  <AnimatePresence>
                    {roundResult && !roundResult.is_penalty && (
                      <motion.span
                        key={`pts-${roundResult.round}`}
                        initial={
                          prefersReduced
                            ? false
                            : roundResult.you.is_correct
                              ? { opacity: 0, y: 10, scale: 0.9 }
                              : { opacity: 0 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: prefersReduced ? 0 : 0.28, ease: EASE_BROADCAST }}
                        className={`font-mono text-[12px] font-bold uppercase tabular-nums ${
                          roundResult.you.is_correct ? 'text-primary' : 'text-error'
                        }`}
                      >
                        {roundResult.you.is_correct
                          ? `+${formatPoints(roundResult.you.points_earned)} pts`
                          : '+0 pts'}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(currentRound?.options || []).map((optionText, idx) => {
                    const isSelected = selectedIndex === idx;
                    const isReveal = roundResult !== null;
                    const isCorrect = isReveal && roundResult.correct_index === idx;
                    const isWrongSelected = isReveal && isSelected && !isCorrect;
                    const isCorrectHit = isCorrect && isSelected;

                    let buttonClass =
                      'bg-[#111827] border border-white/[0.08] text-on-surface hover:bg-[#161F30] hover:border-white/25';
                    let stripClass = 'bg-[#161F30] border-r border-white/10 text-on-surface-variant';
                    let statusText: string | null = null;

                    if (isCorrect) {
                      buttonClass = 'bg-primary text-on-primary border border-primary';
                      stripClass = 'bg-black/15 border-r border-black/15 text-on-primary';
                      statusText = 'CERTA';
                    } else if (isWrongSelected) {
                      buttonClass = 'bg-error text-on-error border border-error animate-wrong-shake';
                      stripClass = 'bg-black/20 border-r border-black/20 text-on-error';
                      statusText = 'ERRO';
                    } else if (isSelected && !isReveal) {
                      buttonClass = 'bg-[#161F30] border-2 border-secondary text-on-surface';
                      stripClass = 'bg-secondary text-on-secondary border-r border-secondary';
                      statusText = 'MARCADA';
                    }

                    return (
                      <motion.div
                        key={`${currentRound?.round}-${idx}`}
                        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: prefersReduced ? 0 : 0.22,
                          delay: prefersReduced ? 0 : idx * 0.035,
                          ease: EASE_BROADCAST,
                        }}
                        className="relative"
                      >
                        {/* Badge flutuante +pts subindo no acerto */}
                        <AnimatePresence>
                          {isCorrectHit && roundResult && !roundResult.is_penalty && roundResult.you.points_earned > 0 && (
                            <motion.span
                              key={`float-${roundResult.round}`}
                              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.92 }}
                              animate={prefersReduced ? { opacity: 1 } : { opacity: [0, 1, 1, 0], y: -22, scale: 1 }}
                              transition={{ duration: prefersReduced ? 0 : 1.1, ease: EASE_BROADCAST }}
                              aria-hidden="true"
                              className="pointer-events-none absolute -top-3 right-3 z-20 px-2 py-0.5 rounded-[2px] bg-[#090D16] border border-primary text-primary font-mono text-[11px] font-bold tabular-nums"
                            >
                              +{formatPoints(roundResult.you.points_earned)}
                            </motion.span>
                          )}
                        </AnimatePresence>

                        <button
                          type="button"
                          disabled={isLocked}
                          onClick={() => onSubmitAnswer(idx)}
                          className={`btn-tactile relative w-full min-h-14 md:min-h-16 rounded-[3px] flex items-stretch text-left overflow-hidden ${FOCUS_RING} ${buttonClass} ${
                            isLocked && !isCorrect && !isWrongSelected && !isSelected
                              ? 'opacity-65 cursor-not-allowed'
                              : ''
                          }`}
                        >
                          {/* Flash verde limpo na revelação da correta */}
                          {isCorrect && !prefersReduced && (
                            <motion.span
                              aria-hidden="true"
                              initial={{ opacity: 0.5 }}
                              animate={{ opacity: 0 }}
                              transition={{ duration: 0.45, ease: EASE_BROADCAST }}
                              className="pointer-events-none absolute inset-0 bg-white"
                            />
                          )}

                          <span
                            className={`relative z-10 w-11 shrink-0 flex items-center justify-center font-headline text-headline-md leading-none ${stripClass}`}
                          >
                            {LETTERS[idx]}
                          </span>
                          <div className="relative z-10 flex-1 px-3.5 py-3 flex items-center justify-between gap-2 min-w-0">
                            <span className="font-body text-body-lg leading-snug">{optionText}</span>
                            {statusText && (
                              <span className="font-mono text-[10px] uppercase tracking-wider shrink-0">
                                {statusText}
                              </span>
                            )}
                          </div>
                        </button>
                      </motion.div>
                    );
                  })}
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
