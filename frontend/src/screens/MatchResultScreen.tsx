import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { toPng } from 'html-to-image';
import { ClubBadge } from '../components/ClubBadge';
import { PitchLines } from '../components/PitchLines';
import { formatPoints } from '../config';
import type { MatchEndEvent } from '../types';

interface MatchResultScreenProps {
  result: MatchEndEvent;
  playerCorrectCount: number;
  opponentCorrectCount: number;
  onRematch: () => void;
  onGoHome: () => void;
}

const EASE_BROADCAST = [0.22, 1, 0.36, 1] as const;
const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D16]';

export function MatchResultScreen({
  result,
  playerCorrectCount,
  opponentCorrectCount,
  onRematch,
  onGoHome,
}: MatchResultScreenProps) {
  const prefersReduced = useReducedMotion();
  const shareCardRef = useRef<HTMLDivElement | null>(null);
  const [generating, setGenerating] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const isWin = result.result === 'win';
  const isDraw = result.result === 'draw';
  const isLoss = result.result === 'loss';

  const headline = isWin ? (
    <>
      VITÓRIA — <span className="text-primary">SUPER TORCEDOR</span>
    </>
  ) : isDraw ? (
    <>
      EMPATE — <span className="text-secondary">CLÁSSICO EQUILIBRADO</span>
    </>
  ) : (
    <>
      FIM DE JOGO — <span className="text-error">REVANCHE À VISTA</span>
    </>
  );

  const rankingMessage =
    result.ranking_points_awarded === 5
      ? '+5 pts (Clássico) para o seu clube no ranking de hoje'
      : result.ranking_points_awarded === 3
        ? '+3 pts para o seu clube no ranking de hoje'
        : result.ranking_points_awarded === 1
          ? result.is_bot_match
            ? '+1 pt contra Bot para o seu clube (teto 5 pts/dia)'
            : '+1 pt para o seu clube no ranking de hoje'
          : result.is_bot_match && isWin
            ? 'Limite diário de 5 pts contra Bot atingido hoje'
            : '0 pts somados no ranking — tente novamente';

  const handleShareCard = async () => {
    if (!shareCardRef.current || generating) return;
    setGenerating(true);
    setShareFeedback(null);
    try {
      const dataUrl = await toPng(shareCardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        width: 540,
        height: 960,
        backgroundColor: '#090D16',
      });

      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], 'super-torcedor-resultado.png', { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'SUPER TORCEDOR — Resultado',
          text: `${result.you.club.name} ${result.you.score} x ${result.opponent.score} ${result.opponent.club.name}`,
          files: [file],
        });
        setShareFeedback('Card compartilhado.');
      } else {
        const link = document.createElement('a');
        link.download = 'super-torcedor-resultado.png';
        link.href = dataUrl;
        link.click();
        setShareFeedback('Card PNG 9:16 baixado.');
      }
    } catch {
      setShareFeedback('Não foi possível gerar o card.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="stadium-backdrop min-h-[100dvh] w-full relative overflow-x-clip flex flex-col justify-center px-4 py-6 md:px-6 md:py-10">
      <PitchLines />

      <div className="relative z-10 w-full max-w-xl mx-auto flex flex-col gap-6">
        <motion.header
          initial={prefersReduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReduced ? 0 : 0.3, ease: EASE_BROADCAST }}
          className={`flex flex-col gap-1.5 border-l-2 pl-4 ${
            isWin ? 'border-primary' : isDraw ? 'border-secondary' : 'border-error'
          }`}
        >
          <span className="font-mono text-[11px] text-secondary uppercase tracking-widest tabular-nums">
            Fim de Jogo • {result.total_rounds} Rodadas
            {result.went_to_penalties ? ' (Pênaltis)' : ''}
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase tracking-tight leading-none">
            {headline}
          </h1>
        </motion.header>

        {/* Final Scoreboard com revelação de impacto */}
        <motion.article
          initial={prefersReduced ? false : { opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: prefersReduced ? 0 : 0.34, delay: prefersReduced ? 0 : 0.08, ease: EASE_BROADCAST }}
          className={`bg-[#111827] border border-white/[0.08] border-t-2 rounded-[3px] p-5 md:p-7 flex flex-col gap-5 ${
            isWin ? 'border-t-primary' : isDraw ? 'border-t-secondary' : 'border-t-error'
          }`}
        >
          <div className="w-full grid grid-cols-3 items-center gap-3 text-center">
            <motion.div
              initial={prefersReduced ? false : { scale: isWin ? 0.8 : 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 360, damping: 22, delay: 0.14 }
              }
              className="flex flex-col items-center gap-2 min-w-0"
            >
              <ClubBadge club={result.you.club} size="lg" highlighted={isWin} />
              <span className="font-title text-title-md text-on-surface leading-tight truncate max-w-full">
                {result.you.club.name}
              </span>
              <span className="font-mono text-[11px] text-primary uppercase tabular-nums">
                {playerCorrectCount}/{result.total_rounds} acertos
              </span>
            </motion.div>

            <motion.div
              initial={prefersReduced ? false : { scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: prefersReduced ? 0 : 0.3, delay: prefersReduced ? 0 : 0.2, ease: EASE_BROADCAST }}
              className="flex flex-col items-center gap-1"
            >
              <span className="font-mono text-[11px] text-on-surface-variant uppercase">
                Placar Final
              </span>
              <div className="flex items-baseline gap-1.5 tabular-nums">
                <span className="font-headline text-headline-lg-mobile md:text-headline-lg text-primary">
                  {formatPoints(result.you.score)}
                </span>
                <span className="font-body text-body-md text-on-surface-variant">×</span>
                <span className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface-variant">
                  {formatPoints(result.opponent.score)}
                </span>
              </div>
              {result.went_to_penalties && (
                <span className="font-mono text-[11px] text-secondary uppercase tabular-nums">
                  Pên: {result.you.penalty_goals} × {result.opponent.penalty_goals}
                </span>
              )}
            </motion.div>

            <motion.div
              initial={prefersReduced ? false : { scale: isLoss ? 0.8 : 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 360, damping: 22, delay: 0.18 }
              }
              className="flex flex-col items-center gap-2 min-w-0"
            >
              <ClubBadge club={result.opponent.club} size="lg" highlighted={isLoss} />
              <span className="font-title text-title-md text-on-surface leading-tight truncate max-w-full">
                {result.opponent.club.name}
              </span>
              <span className="font-mono text-[11px] text-on-surface-variant uppercase tabular-nums">
                {opponentCorrectCount}/{result.total_rounds} acertos
              </span>
            </motion.div>
          </div>

          <motion.div
            role="status"
            initial={prefersReduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReduced ? 0 : 0.28, delay: prefersReduced ? 0 : 0.28, ease: EASE_BROADCAST }}
            className={`w-full border-t border-white/10 pt-4 text-center font-mono text-[12px] tabular-nums ${
              result.ranking_points_awarded > 0 ? 'text-primary font-semibold' : 'text-on-surface-variant'
            }`}
          >
            {rankingMessage}
          </motion.div>
        </motion.article>

        {shareFeedback && (
          <p className="font-mono text-[12px] text-secondary uppercase text-center">
            {shareFeedback}
          </p>
        )}

        <motion.footer
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReduced ? 0 : 0.28, delay: prefersReduced ? 0 : 0.34, ease: EASE_BROADCAST }}
          className="flex flex-col gap-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onRematch}
              className={`btn-tactile btn-primary-sweep w-full inline-flex items-center justify-center min-h-14 px-5 py-3 rounded-[3px] bg-primary text-on-primary font-headline text-label-lg uppercase tracking-wider hover:brightness-110 ${FOCUS_RING}`}
            >
              <span className="relative z-10">REVANCHE</span>
            </button>

            <button
              type="button"
              onClick={handleShareCard}
              disabled={generating}
              className={`btn-tactile w-full inline-flex items-center justify-center min-h-14 px-5 py-3 rounded-[3px] bg-[#161F30] border border-white/10 border-l-2 border-l-secondary/80 text-on-surface font-headline text-label-lg uppercase tracking-wider hover:bg-[#1B263B] hover:border-secondary disabled:opacity-60 ${FOCUS_RING}`}
            >
              {generating ? 'GERANDO CARD...' : 'COMPARTILHAR CARD'}
            </button>
          </div>

          <button
            type="button"
            onClick={onGoHome}
            className={`btn-tactile w-full inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-[3px] text-on-surface-variant font-label text-label-md uppercase hover:text-on-surface ${FOCUS_RING}`}
          >
            Voltar ao início
          </button>
        </motion.footer>
      </div>

      {/* Off-screen 9:16 Vertical Share Card (540x960 @2x = 1080x1920 PNG) */}
      <div className="fixed -left-[9999px] top-0 pointer-events-none" aria-hidden="true">
        <div
          ref={shareCardRef}
          style={{ width: '540px', height: '960px', backgroundColor: '#090D16' }}
          className="relative flex flex-col items-center justify-between px-10 py-14 text-center overflow-hidden"
        >
          <svg
            viewBox="0 0 540 960"
            fill="none"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.04]"
            preserveAspectRatio="xMidYMid slice"
          >
            <rect x="24" y="24" width="492" height="912" stroke="#F8FAFC" strokeWidth="2" />
            <line x1="24" y1="480" x2="516" y2="480" stroke="#F8FAFC" strokeWidth="2" />
            <circle cx="270" cy="480" r="88" stroke="#F8FAFC" strokeWidth="2" />
          </svg>

          <div className="relative z-10 flex flex-col items-center gap-4">
            <div className="px-5 py-2 border border-secondary bg-[#111827]">
              <span
                className="font-mono text-[15px] text-secondary uppercase tracking-widest"
                style={{ fontWeight: 700 }}
              >
                SUPER TORCEDOR OFICIAL
              </span>
            </div>
            <h2
              className="font-display text-[56px] leading-none text-on-surface uppercase tracking-tight"
              style={{ fontWeight: 800 }}
            >
              {isWin ? 'VITÓRIA' : isDraw ? 'EMPATE' : 'FIM DE JOGO'}
            </h2>
          </div>

          <div className="relative z-10 w-full bg-[#111827] border border-white/15 border-t-4 border-t-primary p-8 flex flex-col items-center gap-8">
            <div className="w-full flex items-center justify-between gap-4">
              <div className="flex flex-col items-center gap-3 w-[160px]">
                <ClubBadge club={result.you.club} size="xl" highlighted={isWin} />
                <span className="font-title text-[20px] font-bold text-on-surface leading-tight">
                  {result.you.club.name}
                </span>
              </div>

              <div className="flex flex-col items-center gap-1 tabular-nums">
                <span className="font-mono text-[12px] text-on-surface-variant uppercase tracking-wider">
                  Placar
                </span>
                <span className="font-headline text-[42px] leading-none text-primary font-extrabold">
                  {formatPoints(result.you.score)}
                </span>
                <span className="font-mono text-[16px] text-on-surface-variant">×</span>
                <span className="font-headline text-[42px] leading-none text-on-surface font-extrabold">
                  {formatPoints(result.opponent.score)}
                </span>
              </div>

              <div className="flex flex-col items-center gap-3 w-[160px]">
                <ClubBadge club={result.opponent.club} size="xl" />
                <span className="font-title text-[20px] font-bold text-on-surface leading-tight">
                  {result.opponent.club.name}
                </span>
              </div>
            </div>

            <div className="w-full pt-4 border-t border-white/10">
              <span className="font-mono text-[14px] text-primary">{rankingMessage}</span>
            </div>
          </div>

          <div className="relative z-10 flex flex-col items-center gap-2">
            <span className="font-display text-[30px] text-on-surface uppercase tracking-wide font-extrabold">
              SUPER <span className="text-primary">TORCEDOR</span>
            </span>
            <span className="font-mono text-[18px] text-secondary font-semibold">
              supertorcedor.com.br
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
