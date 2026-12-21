import { useEffect, useState } from 'react';
import { ClubBadge } from '../components/ClubBadge';
import { PitchLines } from '../components/PitchLines';
import { formatPoints } from '../config';
import type {
  Club,
  GroupAnswerProgressEvent,
  GroupRoundResultEvent,
  RoundStartEvent,
} from '../types';

interface GroupArenaScreenProps {
  roomCode: string;
  myClub: Club;
  myClientId: string;
  totalRounds: number;
  currentRound: RoundStartEvent | null;
  progress: GroupAnswerProgressEvent | null;
  roundResult: GroupRoundResultEvent | null;
  selectedIndex: number | null;
  myScore: number;
  myRank: number | null;
  totalPlayers: number;
  onSubmitAnswer: (index: number) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

export function GroupArenaScreen({
  roomCode,
  myClub,
  myClientId,
  totalRounds,
  currentRound,
  progress,
  roundResult,
  selectedIndex,
  myScore,
  myRank,
  totalPlayers,
  onSubmitAnswer,
}: GroupArenaScreenProps) {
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
        if (left <= 0 && intervalId !== undefined) window.clearInterval(intervalId);
      }, 50);
    }, currentRound.read_phase_ms);

    return () => {
      window.clearTimeout(readTimer);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [currentRound, roundResult]);

  const isLocked =
    !currentRound || phase !== 'answering' || selectedIndex !== null || roundResult !== null;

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

  const timerColorClass =
    phase === 'reading' ? 'bg-secondary' : secondsLeft <= 3 ? 'bg-error' : 'bg-primary';

  const roundLabel = currentRound
    ? `${currentRound.round}/${currentRound.total_regular_rounds}`
    : `0/${totalRounds}`;

  const top5 = roundResult?.leaderboard.slice(0, 5) || [];

  return (
    <div className="stadium-backdrop min-h-screen w-full relative overflow-hidden flex flex-col justify-center px-4 py-5 md:px-6 md:py-8">
      <PitchLines />

      <div className="relative z-10 w-full max-w-2xl mx-auto flex flex-col gap-4 md:gap-5">
        {/* Top Bar */}
        <header className="flex flex-col gap-3">
          <div className="bg-[#111827] border border-white/[0.08] rounded-[3px] p-3 md:p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <ClubBadge club={myClub} size="sm" highlighted />
              <div className="flex flex-col min-w-0">
                <span className="font-mono text-[11px] text-secondary uppercase tabular-nums">
                  {myRank ? `#${myRank} de ${totalPlayers}` : `Sala ${roomCode}`}
                </span>
                <span className="font-headline text-headline-md md:text-[26px] text-on-surface tabular-nums leading-none">
                  {formatPoints(myScore)} pts
                </span>
              </div>
            </div>

            <span className="inline-flex items-center px-3 py-1 rounded-[3px] bg-[#161F30] border border-white/10 text-on-surface font-mono text-label-md tabular-nums shrink-0">
              {roundLabel}
            </span>

            <span className="px-2.5 py-1 rounded-[3px] bg-primary/15 border border-primary/40 text-primary font-mono text-[11px] uppercase tabular-nums shrink-0">
              {progress ? `${progress.answered_count}/${progress.total_players}` : `0/${totalPlayers}`}{' '}
              cravaram
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 rounded-none bg-[#161F30] border border-white/[0.08] overflow-hidden">
              <div
                className={`h-full transition-[width] duration-75 linear ${timerColorClass}`}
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
        <main>
          <article className="bg-[#111827] border border-white/[0.08] border-l-2 border-l-secondary rounded-[3px] px-5 py-5 md:px-7 md:py-6 flex flex-col gap-2.5">
            {currentRound ? (
              <>
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                  <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider">
                    {currentRound.category}
                  </span>
                  <span
                    className={`font-mono text-[11px] uppercase tracking-wider ${
                      currentRound.is_title_goal ? 'text-secondary' : 'text-on-surface-variant'
                    }`}
                  >
                    {currentRound.is_title_goal
                      ? `GOL DO TÍTULO ${currentRound.multiplier}X`
                      : currentRound.difficulty === 'easy'
                        ? 'FÁCIL'
                        : currentRound.difficulty === 'medium'
                          ? 'MÉDIA'
                          : 'DIFÍCIL'}
                  </span>
                </div>
                <h1 className="font-title text-title-lg md:text-[22px] md:leading-[30px] text-on-surface text-balance">
                  {currentRound.prompt}
                </h1>
                {roundResult?.explanation && (
                  <p className="font-body text-body-md text-on-primary-container bg-primary-container/80 border-l-2 border-primary px-3.5 py-2 mt-1">
                    {roundResult.explanation}
                  </p>
                )}
              </>
            ) : (
              <div className="py-4 text-center">
                <span className="font-headline text-headline-md text-on-surface uppercase">
                  Preparando a Arena da Galera...
                </span>
              </div>
            )}
          </article>
        </main>

        {/* Mini Placar Top 5 na revelação (3.5s) */}
        {roundResult && top5.length > 0 && (
          <aside className="bg-[#111827] border border-white/[0.08] border-l-2 border-l-secondary rounded-[3px] p-3.5 flex flex-col gap-2">
            <div className="flex items-center justify-between pb-1.5 border-b border-white/10">
              <span className="font-headline text-title-md text-secondary uppercase">
                Top 5 da Sala
              </span>
              <span
                className={`font-mono text-[12px] uppercase tabular-nums ${
                  roundResult.you.is_correct ? 'text-primary' : 'text-error'
                }`}
              >
                Você: {roundResult.you.is_correct ? `+${formatPoints(roundResult.you.points_earned)} pts` : '+0 pts'}
              </span>
            </div>
            <ul className="divide-y divide-white/10">
              {top5.map((entry) => {
                const isMe = entry.client_id === myClientId;
                return (
                  <li
                    key={entry.client_id}
                    className={`flex items-center justify-between py-1.5 gap-2 text-sm ${
                      isMe ? 'text-primary font-semibold' : 'text-on-surface'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[13px] w-5 text-center tabular-nums text-secondary">
                        {entry.rank}
                      </span>
                      <ClubBadge club={entry.club} size="xs" highlighted={isMe} />
                      <span className="truncate font-title">
                        {entry.nickname}
                        {isMe ? ' (você)' : ''}
                      </span>
                      {entry.rank_delta > 0 && (
                        <span className="text-primary font-mono text-[11px] tabular-nums">
                          +{entry.rank_delta}
                        </span>
                      )}
                      {entry.rank_delta < 0 && (
                        <span className="text-error font-mono text-[11px] tabular-nums">
                          {entry.rank_delta}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-mono-md tabular-nums shrink-0">
                      {formatPoints(entry.score)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </aside>
        )}

        {/* Alternativas com faixa vertical limpa A / B / C / D */}
        <section aria-label="Alternativas" className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between min-h-5">
            {phase === 'reading' && currentRound ? (
              <span className="font-mono text-[11px] text-secondary uppercase tracking-wider">
                Leia a pergunta — respostas liberam em 2s
              </span>
            ) : (
              <span className="hidden md:inline font-mono text-[11px] text-on-surface-variant uppercase tracking-wider">
                Teclado: A–D ou 1–4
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
                'bg-[#111827] border border-white/[0.08] text-on-surface hover:bg-[#161F30] hover:border-white/25';
              let stripClass = 'bg-[#161F30] border-r border-white/10 text-on-surface-variant';
              let statusText: string | null = null;

              if (isCorrect) {
                buttonClass = 'bg-primary text-on-primary border border-primary';
                stripClass = 'bg-black/15 border-r border-black/15 text-on-primary';
                statusText = 'CERTA';
              } else if (isWrongSelected) {
                buttonClass = 'bg-error text-on-error border border-error';
                stripClass = 'bg-black/20 border-r border-black/20 text-on-error';
                statusText = 'ERRO';
              } else if (isSelected && !isReveal) {
                buttonClass = 'bg-[#161F30] border-2 border-secondary text-on-surface';
                stripClass = 'bg-secondary text-on-secondary border-r border-secondary';
                statusText = 'MARCADA';
              }

              return (
                <button
                  key={`${currentRound?.round}-${idx}`}
                  type="button"
                  disabled={isLocked}
                  onClick={() => onSubmitAnswer(idx)}
                  className={`w-full min-h-14 md:min-h-16 rounded-[3px] flex items-stretch text-left overflow-hidden transition-colors ${buttonClass} ${
                    isLocked && !isCorrect && !isWrongSelected && !isSelected
                      ? 'opacity-65 cursor-not-allowed'
                      : ''
                  }`}
                >
                  <span
                    className={`w-11 shrink-0 flex items-center justify-center font-headline text-headline-md leading-none ${stripClass}`}
                  >
                    {LETTERS[idx]}
                  </span>
                  <div className="flex-1 px-3.5 py-3 flex items-center justify-between gap-2 min-w-0">
                    <span className="font-body text-body-lg leading-snug">{optionText}</span>
                    {statusText && (
                      <span className="font-mono text-[10px] uppercase tracking-wider shrink-0">
                        {statusText}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
