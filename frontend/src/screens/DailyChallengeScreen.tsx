import { useCallback, useEffect, useRef, useState } from 'react';
import { ClubBadge } from '../components/ClubBadge';
import { PitchLines } from '../components/PitchLines';
import {
  fetchDailyChallenge,
  formatPoints,
  getOrCreateClientId,
  getSavedDailyResult,
  saveDailyResult,
  submitDailyChallenge,
} from '../config';
import type {
  Club,
  DailyAnswerPayload,
  DailyChallengeResponse,
  SavedDailyResult,
} from '../types';

interface DailyChallengeScreenProps {
  selectedClub: Club;
  onBackHome: () => void;
  onCompleted: (result: SavedDailyResult) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];
const TAB_HIDDEN_GRACE_MS = 1500;

export function DailyChallengeScreen({
  selectedClub,
  onBackHome,
  onCompleted,
}: DailyChallengeScreenProps) {
  const [challenge, setChallenge] = useState<DailyChallengeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [phase, setPhase] = useState<'reading' | 'answering' | 'submitting' | 'summary'>('reading');
  const [remainingMs, setRemainingMs] = useState(8000);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [summary, setSummary] = useState<SavedDailyResult | null>(null);
  const [copied, setCopied] = useState(false);

  const answersRef = useRef<DailyAnswerPayload[]>([]);
  const answerStartRef = useRef<number>(0);
  const tabHiddenRef = useRef(false);
  const hiddenTimerRef = useRef<number | null>(null);
  const advancingRef = useRef(false);

  const clearHiddenTimer = useCallback(() => {
    if (hiddenTimerRef.current !== null) {
      window.clearTimeout(hiddenTimerRef.current);
      hiddenTimerRef.current = null;
    }
  }, []);

  // Carrega desafio diário do servidor e verifica se já foi concluído
  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const clientId = getOrCreateClientId();
        const data = await fetchDailyChallenge(clientId);
        if (!active) return;
        setChallenge(data);

        const localSaved = getSavedDailyResult(data.date);
        if (localSaved) {
          setSummary(localSaved);
          setPhase('summary');
          onCompleted(localSaved);
          return;
        }

        if (data.already_completed && data.previous_submission) {
          const restored: SavedDailyResult = {
            date: data.date,
            edition: data.edition,
            club_name: selectedClub.name,
            results: data.previous_submission.results,
            correct_count: data.previous_submission.correct_count,
            total_score: data.previous_submission.total_score,
            ranking_points_awarded: data.previous_submission.ranking_points_awarded,
          };
          saveDailyResult(restored);
          setSummary(restored);
          setPhase('summary');
          onCompleted(restored);
          return;
        }

        answersRef.current = [];
        setCurrentIdx(0);
        setSelectedIndex(null);
        setPhase('reading');
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Erro ao carregar o Desafio Diário.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
      clearHiddenTimer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tolerância anti-cola mobile (> 1500ms oculto)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (phase !== 'answering' && phase !== 'reading') return;
      if (document.hidden) {
        if (hiddenTimerRef.current === null && !tabHiddenRef.current) {
          hiddenTimerRef.current = window.setTimeout(() => {
            if (document.hidden) {
              tabHiddenRef.current = true;
            }
            hiddenTimerRef.current = null;
          }, TAB_HIDDEN_GRACE_MS);
        }
      } else {
        clearHiddenTimer();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearHiddenTimer();
    };
  }, [phase, clearHiddenTimer]);

  const currentQuestion = challenge?.questions[currentIdx] || null;

  const finishChallenge = useCallback(async () => {
    if (!challenge) return;
    setPhase('submitting');
    try {
      const res = await submitDailyChallenge({
        client_id: getOrCreateClientId(),
        club_id: selectedClub.id,
        answers: answersRef.current,
      });
      const saved: SavedDailyResult = {
        date: res.date,
        edition: res.edition,
        club_name: selectedClub.name,
        results: res.results,
        correct_count: res.correct_count,
        total_score: res.total_score,
        ranking_points_awarded: res.ranking_points_awarded,
      };
      saveDailyResult(saved);
      setSummary(saved);
      setPhase('summary');
      onCompleted(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar respostas.');
      setPhase('summary');
    }
  }, [challenge, selectedClub, onCompleted]);

  const recordAnswerAndAdvance = useCallback(
    (chosenIndex: number | null) => {
      if (!challenge || !currentQuestion || advancingRef.current) return;
      advancingRef.current = true;
      clearHiddenTimer();

      const elapsedMs =
        answerStartRef.current > 0
          ? Math.min(currentQuestion.answer_phase_ms, Math.max(0, Math.round(Date.now() - answerStartRef.current)))
          : currentQuestion.answer_phase_ms;

      answersRef.current = [
        ...answersRef.current,
        {
          question_id: currentQuestion.id,
          selected_index: chosenIndex,
          elapsed_ms: elapsedMs,
          tab_hidden: tabHiddenRef.current,
        },
      ];

      setSelectedIndex(chosenIndex);

      window.setTimeout(() => {
        const nextIdx = currentIdx + 1;
        if (nextIdx >= challenge.questions.length) {
          void finishChallenge();
        } else {
          setCurrentIdx(nextIdx);
          setSelectedIndex(null);
          tabHiddenRef.current = false;
          setPhase('reading');
        }
        advancingRef.current = false;
      }, 350);
    },
    [challenge, currentQuestion, currentIdx, clearHiddenTimer, finishChallenge],
  );

  // Ciclo read_phase (2s) -> answer_phase (8s)
  useEffect(() => {
    if (!currentQuestion || phase === 'summary' || phase === 'submitting' || loading) return;

    advancingRef.current = false;
    tabHiddenRef.current = false;
    clearHiddenTimer();
    setPhase('reading');
    setRemainingMs(currentQuestion.answer_phase_ms);
    answerStartRef.current = 0;

    let intervalId: number | undefined;
    const readTimer = window.setTimeout(() => {
      setPhase('answering');
      const now = Date.now();
      answerStartRef.current = now;
      const deadline = now + currentQuestion.answer_phase_ms;

      intervalId = window.setInterval(() => {
        const left = Math.max(0, deadline - Date.now());
        setRemainingMs(left);
        if (left <= 0) {
          if (intervalId !== undefined) window.clearInterval(intervalId);
          recordAnswerAndAdvance(null);
        }
      }, 50);
    }, currentQuestion.read_phase_ms);

    return () => {
      window.clearTimeout(readTimer);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIdx, currentQuestion?.id, loading]);

  const isLocked = !currentQuestion || phase !== 'answering' || selectedIndex !== null;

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
        recordAnswerAndAdvance(map[key]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLocked, recordAnswerAndAdvance]);

  const handleCopyWhatsApp = async () => {
    if (!summary) return;
    const editionStr = String(summary.edition).padStart(2, '0');
    const squares = summary.results.map((hit) => (hit ? '🟩' : '🟥')).join('');
    const text = [
      `SUPER TORCEDOR #${editionStr} ⚽ (${summary.club_name})`,
      `${squares} — ${formatPoints(summary.total_score)} pts`,
      `Tenta bater minha marca: supertorcedor.com.br`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  if (loading) {
    return (
      <div className="stadium-backdrop min-h-screen w-full relative overflow-hidden flex flex-col items-center justify-center px-4">
        <PitchLines />
        <div className="relative z-10 broadcast-glass border rounded-lg p-6 flex flex-col items-center gap-3 text-center">
          <span className="material-symbols-outlined text-[36px] text-secondary animate-bounce">
            calendar_today
          </span>
          <span className="font-headline text-headline-md text-on-surface uppercase">
            Carregando Desafio Diário...
          </span>
        </div>
      </div>
    );
  }

  if (phase === 'summary' && summary) {
    const editionStr = String(summary.edition).padStart(2, '0');
    const squares = summary.results.map((hit) => (hit ? '🟩' : '🟥')).join('');

    return (
      <div className="stadium-backdrop min-h-screen w-full relative overflow-x-hidden flex flex-col justify-center px-4 py-6 md:px-6 md:py-10">
        <PitchLines />
        <div className="victory-glow pointer-events-none fixed inset-x-0 top-0 h-96" />

        <div className="relative z-10 w-full max-w-xl mx-auto flex flex-col gap-6">
          <header className="flex flex-col items-center text-center gap-2.5">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-secondary-container border-2 border-secondary flex items-center justify-center">
              <span
                className="material-symbols-outlined text-[36px] text-secondary"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                calendar_month
              </span>
            </div>
            <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
              Desafio Diário #{editionStr} • Concluído
            </span>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase tracking-tight">
              {summary.correct_count >= 3 ? (
                <>
                  CRAQUE DO DIA! <span className="text-primary">{summary.correct_count}/5</span>
                </>
              ) : (
                <>
                  DESAFIO <span className="text-secondary">{summary.correct_count}/5</span>
                </>
              )}
            </h1>
          </header>

          <article className="broadcast-glass w-full border rounded-lg p-5 md:p-7 flex flex-col items-center gap-5 text-center">
            <div className="flex items-center gap-3">
              <ClubBadge club={selectedClub} size="md" highlighted />
              <div className="text-left">
                <span className="font-label text-label-sm text-on-surface-variant uppercase block">
                  Defendendo
                </span>
                <span className="font-title text-title-lg text-on-surface">{summary.club_name}</span>
              </div>
            </div>

            <div className="text-[36px] md:text-[42px] tracking-[0.2em] select-all" aria-label="Gabarito visual">
              {squares}
            </div>

            <div className="font-headline text-[36px] leading-none text-primary tabular-nums">
              {formatPoints(summary.total_score)} pts
            </div>

            <div
              role="status"
              className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border text-center ${
                summary.ranking_points_awarded > 0
                  ? 'bg-primary-container border-primary text-on-primary-container'
                  : 'bg-surface-container-high border-outline text-on-surface-variant'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[18px] shrink-0 ${
                  summary.ranking_points_awarded > 0 ? 'text-primary' : 'text-on-surface-variant'
                }`}
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                trending_up
              </span>
              <span className="font-label text-label-md">
                {summary.ranking_points_awarded > 0
                  ? `+${summary.ranking_points_awarded} pts somados para o seu clube no ranking de hoje!`
                  : 'Faça 3+ acertos amanhã para somar +2 pts no ranking!'}
              </span>
            </div>
          </article>

          {error && (
            <div className="rounded-lg border border-error bg-error-container px-4 py-2.5 text-center">
              <span className="font-body text-body-md text-on-error-container">{error}</span>
            </div>
          )}

          <footer className="flex flex-col gap-3">
            <button
              type="button"
              onClick={handleCopyWhatsApp}
              className="w-full inline-flex items-center justify-center gap-2 min-h-14 px-6 py-3 rounded bg-secondary text-on-secondary font-headline text-label-lg uppercase tracking-wide transition-all duration-state-change hover:brightness-110 active:scale-[0.99]"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {copied ? 'check' : 'content_copy'}
              </span>
              <span>
                {copied ? 'RESULTADO COPIADO!' : 'COPIAR RESULTADO PRO WHATSAPP'}
              </span>
            </button>

            <button
              type="button"
              onClick={onBackHome}
              className="cta-glow w-full inline-flex items-center justify-center gap-2 min-h-12 px-5 py-2.5 rounded bg-primary text-on-primary font-headline text-label-lg uppercase tracking-wide transition-all hover:brightness-110"
            >
              <span>VOLTAR PARA O INÍCIO</span>
            </button>
          </footer>
        </div>
      </div>
    );
  }

  const answerPhaseMs = currentQuestion?.answer_phase_ms || 8000;
  const progressPct =
    phase === 'reading' ? 100 : Math.max(0, Math.min(100, (remainingMs / answerPhaseMs) * 100));
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const formattedSeconds = `${String(secondsLeft).padStart(2, '0')}s`;
  const timerColorClass =
    phase === 'reading'
      ? 'bg-secondary'
      : secondsLeft <= 3
        ? 'bg-error'
        : 'bg-primary timer-glow';

  const difficultyLabel =
    currentQuestion?.difficulty === 'easy'
      ? 'Fácil'
      : currentQuestion?.difficulty === 'medium'
        ? 'Média'
        : 'Difícil';

  return (
    <div className="stadium-backdrop min-h-screen w-full relative overflow-hidden flex flex-col justify-center px-4 py-5 md:px-6 md:py-8">
      <PitchLines />
      <div className="scoreboard-glow pointer-events-none fixed inset-x-0 top-0 h-72" />

      <div className="relative z-10 w-full max-w-2xl mx-auto flex flex-col gap-4 md:gap-5">
        {/* Top Bar */}
        <header className="flex flex-col gap-3">
          <div className="broadcast-glass border rounded-lg p-3 md:p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onBackHome}
                aria-label="Voltar para o início"
                className="inline-flex items-center justify-center w-9 h-9 rounded-sm bg-surface-container-high border border-outline text-on-surface hover:border-primary shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_back
                </span>
              </button>
              <ClubBadge club={selectedClub} size="sm" highlighted />
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-sm text-secondary uppercase truncate">
                  Desafio #{String(challenge?.edition || 1).padStart(2, '0')}
                </span>
                <span className="font-title text-title-md text-on-surface truncate leading-tight">
                  {selectedClub.name}
                </span>
              </div>
            </div>

            <span className="inline-flex items-center px-3 md:px-4 py-1 rounded-full bg-surface-container-high border border-outline text-on-surface font-mono text-label-md tabular-nums shrink-0">
              {currentQuestion ? `${currentQuestion.index}/5` : '0/5'}
            </span>
          </div>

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
              {phase === 'reading' ? 'LEIA' : phase === 'submitting' ? '...' : formattedSeconds}
            </span>
          </div>
        </header>

        {/* Question Card */}
        <main className="flex flex-col items-center gap-2.5 md:gap-3">
          {currentQuestion && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container border border-secondary text-on-secondary-container font-label text-label-sm uppercase">
              <span>{difficultyLabel}</span>
            </span>
          )}

          <article className="broadcast-glass w-full border rounded-lg px-5 py-5 md:px-8 md:py-7 flex flex-col gap-2.5 text-center">
            {currentQuestion ? (
              <>
                <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
                  {currentQuestion.category}
                  {phase === 'reading' ? ' • Prepare-se' : ''}
                </span>
                <h1 className="font-title text-title-lg md:text-[22px] md:leading-[30px] text-on-surface text-balance">
                  {currentQuestion.prompt}
                </h1>
              </>
            ) : (
              <p className="font-body text-body-md text-on-surface-variant">
                {error || 'Preparando pergunta...'}
              </p>
            )}
          </article>
        </main>

        {/* Options Grid */}
        <section aria-label="Alternativas" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 min-h-6">
            {phase === 'reading' ? (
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(currentQuestion?.options || []).map((optionText, idx) => {
              const isSelected = selectedIndex === idx;
              return (
                <button
                  key={`${currentQuestion?.id}-${idx}`}
                  type="button"
                  disabled={isLocked}
                  onClick={() => recordAnswerAndAdvance(idx)}
                  className={`w-full min-h-14 md:min-h-16 px-4 py-3 rounded-md flex items-center justify-between gap-3 text-left transition-colors duration-state-change ${
                    isSelected
                      ? 'bg-surface-container-high border-2 border-secondary text-on-surface'
                      : 'broadcast-glass border text-on-surface hover:bg-surface-container-high hover:border-primary/70'
                  } ${isLocked && !isSelected ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`font-headline text-headline-md w-7 h-7 rounded-sm border border-current/25 flex items-center justify-center shrink-0 leading-none ${
                        isSelected ? 'text-secondary' : 'text-on-surface-variant'
                      }`}
                    >
                      {LETTERS[idx]}
                    </span>
                    <span className="font-body text-body-lg leading-snug">{optionText}</span>
                  </div>
                  {isSelected && (
                    <span className="font-label text-label-sm text-secondary uppercase shrink-0">
                      Marcada
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
