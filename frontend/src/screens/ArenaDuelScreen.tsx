import { useEffect, useState } from 'react';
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
  const [phase, setPhase] = useState<'reading' | 'answering' | 'reveal'>('reading');
  const [remainingMs, setRemainingMs] = useState<number>(8000);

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
      if (intervalId !== undefined) {
        window.clearInterval(intervalId);
      }
    };
  }, [currentRound, roundResult]);

  const isLocked =
    !currentRound || phase !== 'answering' || selectedIndex !== null || roundResult !== null;

  // Atalhos de teclado (1-4 ou A-D) para quem joga no PC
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
  const progressPct =
    phase === 'reading' ? 100 : Math.max(0, Math.min(100, (remainingMs / answerPhaseMs) * 100));
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const formattedSeconds = `${String(secondsLeft).padStart(2, '0')}s`;

  const roundLabel = currentRound
    ? currentRound.is_penalty
      ? 'PÊN.'
      : `${Math.min(currentRound.round, currentRound.total_regular_rounds)}/${currentRound.total_regular_rounds}`
    : `0/${match.total_regular_rounds}`;

  const timerColorClass =
    phase === 'reading'
      ? 'bg-secondary'
      : secondsLeft <= 3
        ? 'bg-error'
        : 'bg-primary timer-glow';

  const difficultyBadge = () => {
    if (!currentRound) return null;
    if (currentRound.is_penalty) {
      return (
        <span
          role="status"
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-error-container border border-error text-on-error-container font-label text-label-sm uppercase"
        >
          <span
            className="material-symbols-outlined text-[15px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            sports_soccer
          </span>
          <span>PÊNALTIS • MORTE SÚBITA</span>
        </span>
      );
    }
    if (currentRound.is_title_goal) {
      return (
        <span
          role="status"
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-secondary-container border border-secondary text-on-secondary-container font-label text-label-sm uppercase"
        >
          <span
            className="material-symbols-outlined text-[15px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            bolt
          </span>
          <span>GOL DO TÍTULO {currentRound.multiplier}x</span>
        </span>
      );
    }
    const labelMap = {
      easy: 'Fácil',
      medium: 'Média',
      hard: 'Difícil',
    };
    return (
      <span
        role="status"
        className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-surface-container-high border border-outline text-on-surface-variant font-label text-label-sm uppercase"
      >
        <span>{labelMap[currentRound.difficulty]}</span>
      </span>
    );
  };

  return (
    <div className="stadium-backdrop min-h-screen w-full relative overflow-hidden flex flex-col justify-center px-4 py-5 md:px-6 md:py-8">
      <PitchLines />
      <div className="scoreboard-glow pointer-events-none fixed inset-x-0 top-0 h-72" />

      {/* Container focado e compacto (sem espaço morto vertical) */}
      <div className="relative z-10 w-full max-w-2xl mx-auto flex flex-col gap-4 md:gap-5">
        {/* Placar + Barra de Tempo */}
        <header className="flex flex-col gap-3">
          <div className="broadcast-glass border rounded-lg p-3 md:p-4 flex items-center justify-between gap-3">
            {/* Player */}
            <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
              <ClubBadge club={match.you.club} size="sm" highlighted />
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-sm text-primary uppercase truncate">
                  Você • {match.you.club.short_name}
                </span>
                <span className="font-headline text-headline-md md:text-[26px] text-on-surface tabular-nums leading-none">
                  {formatPoints(playerScore)}
                </span>
              </div>
            </div>

            {/* Round Pill */}
            <span
              role="status"
              className="inline-flex items-center px-3 md:px-4 py-1 rounded-full bg-surface-container-high border border-outline text-on-surface font-mono text-label-md tabular-nums shrink-0"
            >
              {roundLabel}
            </span>

            {/* Opponent */}
            <div className="flex items-center gap-2.5 md:gap-3 min-w-0 justify-end text-right">
              <div className="flex flex-col min-w-0 items-end">
                <span className="font-label text-label-sm text-on-surface-variant uppercase truncate">
                  {match.is_bot_match ? 'Rival' : match.opponent.name.slice(0, 10)} •{' '}
                  {match.opponent.club.short_name}
                </span>
                <span className="font-headline text-headline-md md:text-[26px] text-on-surface tabular-nums leading-none">
                  {formatPoints(opponentScore)}
                </span>
              </div>
              <ClubBadge club={match.opponent.club} size="sm" />
            </div>
          </div>

          {/* Glowing Horizontal Countdown Timer Bar */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2.5 rounded-full bg-surface-container-high border border-outline overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-75 linear ${timerColorClass}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span
              className={`font-mono text-mono-md tabular-nums shrink-0 ${
                phase === 'reading'
                  ? 'text-secondary'
                  : secondsLeft <= 3
                    ? 'text-error'
                    : 'text-primary'
              }`}
            >
              {phase === 'reading' ? 'LEIA' : formattedSeconds}
            </span>
          </div>
        </header>

        {/* Card da Pergunta */}
        <main className="flex flex-col items-center gap-2.5 md:gap-3">
          {difficultyBadge()}

          <article className="broadcast-glass w-full border rounded-lg px-5 py-5 md:px-8 md:py-7 flex flex-col gap-2.5 text-center">
            {currentRound ? (
              <>
                <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
                  {currentRound.category}
                  {phase === 'reading' ? ' • Prepare-se' : ''}
                </span>
                <h1 className="font-title text-title-lg md:text-[22px] md:leading-[30px] text-on-surface text-balance">
                  {currentRound.prompt}
                </h1>
                {roundResult?.explanation && (
                  <p className="font-body text-body-md text-on-primary-container bg-primary-container/70 border border-primary/40 rounded-sm px-4 py-2.5 mt-1">
                    {roundResult.explanation}
                  </p>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 py-4">
                <span className="material-symbols-outlined text-[32px] text-primary animate-bounce">
                  sports_soccer
                </span>
                <h1 className="font-headline text-headline-md text-on-surface uppercase">
                  Preparando o gramado...
                </h1>
                <p className="font-body text-body-md text-on-surface-variant">
                  {match.you.club.name} vs {match.opponent.club.name}
                </p>
              </div>
            )}
          </article>
        </main>

        {/* Alternativas (1 coluna mobile / grid 2x2 tablet e desktop) */}
        <section aria-label="Alternativas da pergunta" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 min-h-6">
            <div className="flex items-center gap-2">
              {opponentAnswered && !roundResult ? (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container border border-primary text-on-primary-container font-label text-label-sm"
                >
                  <span
                    className="material-symbols-outlined text-[14px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                  <span>Rival já cravou!</span>
                </span>
              ) : phase === 'reading' && currentRound ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container border border-secondary text-on-secondary-container font-label text-label-sm">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    visibility
                  </span>
                  <span>Leia a pergunta (botões liberam em 2s)</span>
                </span>
              ) : (
                <span className="hidden md:inline-flex items-center gap-1.5 font-mono text-[11px] text-on-surface-variant uppercase">
                  Atalhos: A–D ou 1–4
                </span>
              )}
            </div>

            {roundResult && !roundResult.is_penalty && (
              <span
                className={`font-label text-label-sm uppercase tabular-nums ${
                  roundResult.you.is_correct ? 'text-primary' : 'text-error'
                }`}
              >
                {roundResult.you.is_correct
                  ? `+${formatPoints(roundResult.you.points_earned)} pts`
                  : '+0 pts'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(currentRound?.options || []).map((optionText, idx) => {
              const isSelected = selectedIndex === idx;
              const isReveal = roundResult !== null;
              const isCorrect = isReveal && roundResult.correct_index === idx;
              const isWrongSelected = isReveal && isSelected && !isCorrect;

              let buttonClass =
                'broadcast-glass border text-on-surface hover:bg-surface-container-high hover:border-primary/70';
              let letterClass = 'text-on-surface-variant';
              let rightIcon: React.ReactNode = null;

              if (isCorrect) {
                buttonClass = 'bg-primary text-on-primary border border-primary';
                letterClass = 'text-on-primary';
                rightIcon = (
                  <span
                    className="material-symbols-outlined text-[22px] text-on-primary shrink-0"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                );
              } else if (isWrongSelected) {
                buttonClass = 'bg-error text-on-error border border-error';
                letterClass = 'text-on-error';
                rightIcon = (
                  <span
                    className="material-symbols-outlined text-[22px] text-on-error shrink-0"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    cancel
                  </span>
                );
              } else if (isSelected && !isReveal) {
                buttonClass =
                  'bg-surface-container-high border-2 border-secondary text-on-surface';
                letterClass = 'text-secondary';
                rightIcon = (
                  <span className="font-label text-label-sm text-secondary uppercase shrink-0">
                    Marcada
                  </span>
                );
              }

              return (
                <button
                  key={`${currentRound?.round}-${idx}`}
                  type="button"
                  disabled={isLocked}
                  onClick={() => onSubmitAnswer(idx)}
                  className={`w-full min-h-14 md:min-h-16 px-4 py-3 rounded-md flex items-center justify-between gap-3 text-left transition-colors duration-state-change ${buttonClass} ${
                    isLocked && !isCorrect && !isWrongSelected && !isSelected
                      ? 'opacity-70 cursor-not-allowed'
                      : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`font-headline text-headline-md w-7 h-7 rounded-sm border border-current/25 flex items-center justify-center shrink-0 leading-none ${letterClass}`}
                    >
                      {LETTERS[idx]}
                    </span>
                    <span className="font-body text-body-lg leading-snug">{optionText}</span>
                  </div>
                  {rightIcon}
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
