import { useEffect, useState } from 'react';
import { ClubBadge } from '../components/ClubBadge';
import { PitchLines } from '../components/PitchLines';
import type { Club, QueueStatusEvent } from '../types';

interface MatchmakingScreenProps {
  selectedClub: Club;
  mode: 'random' | 'private';
  roomCode: string | null;
  statusMessage: string;
  queueStatus: QueueStatusEvent | null;
  onPlayBotNow: () => void;
  onCancel: () => void;
}

function formatMmSs(totalSeconds: number): string {
  const clamped = Math.max(0, Math.min(180, totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MatchmakingScreen({
  selectedClub,
  mode,
  roomCode,
  statusMessage,
  queueStatus,
  onPlayBotNow,
  onCancel,
}: MatchmakingScreenProps) {
  const [copied, setCopied] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [botRequested, setBotRequested] = useState(false);

  useEffect(() => {
    setElapsedSeconds(0);
    setBotRequested(false);
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, roomCode]);

  const shareUrl = roomCode ? `${window.location.origin}/sala/${roomCode}` : '';

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const whatsappUrl = roomCode
    ? `https://wa.me/?text=${encodeURIComponent(
        `Bora um duelo 1x1 no SUPER TORCEDOR? Entra na minha sala (${roomCode}): ${shareUrl}`,
      )}`
    : '';

  const handleBotClick = () => {
    if (botRequested) return;
    setBotRequested(true);
    onPlayBotNow();
  };

  const showBotButton = mode === 'random' && elapsedSeconds >= 8;
  const maxSeconds = queueStatus?.bot_fallback_seconds || 180;

  return (
    <div className="stadium-backdrop min-h-[100dvh] w-full relative overflow-x-clip flex flex-col justify-between px-4 py-6 md:px-6 md:py-8">
      <PitchLines />

      <div className="relative z-10 w-full max-w-lg mx-auto flex flex-col justify-between flex-1 gap-8">
        <header className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-5 bg-primary" />
            <span className="font-headline text-headline-md text-on-surface uppercase tracking-tight">
              SUPER <span className="text-primary">TORCEDOR</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            {mode === 'random' && queueStatus && queueStatus.online_count > 0 && (
              <span className="px-2.5 py-1 rounded-[3px] bg-[#111827] border border-white/[0.08] font-mono text-[11px] text-primary tabular-nums">
                {queueStatus.online_count} online
              </span>
            )}
            <span className="px-2.5 py-1 rounded-[3px] bg-[#111827] border border-white/[0.08] font-mono text-[11px] text-secondary uppercase">
              {mode === 'private' ? 'Sala Privada' : 'Fila 1x1'}
            </span>
          </div>
        </header>

        <main className="flex flex-col items-center text-center gap-6 my-auto">
          <ClubBadge club={selectedClub} size="xl" highlighted />

          <div className="flex flex-col gap-2">
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase tracking-tight">
              {mode === 'private' ? 'AGUARDANDO SEU AMIGO' : 'DESAFIO ABERTO NO SAGUÃO'}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant max-w-md mx-auto">
              {mode === 'random'
                ? 'Seu desafio está aberto no saguão. Aguardando um rival real...'
                : statusMessage}
            </p>
          </div>

          {mode === 'random' && (
            <div className="bg-[#111827] border border-white/[0.08] border-t-2 border-t-primary rounded-[3px] px-7 py-4 flex flex-col items-center gap-1">
              <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider">
                Tempo na fila
              </span>
              <div className="flex items-baseline gap-2 font-mono tabular-nums">
                <span className="text-[36px] leading-none font-semibold text-primary">
                  {formatMmSs(elapsedSeconds)}
                </span>
                <span className="text-[14px] text-on-surface-variant">
                  / {formatMmSs(maxSeconds)}
                </span>
              </div>
              {statusMessage &&
                statusMessage !== 'Seu desafio está aberto no saguão. Aguardando um rival real...' && (
                  <span className="font-body text-[12px] text-secondary mt-1">{statusMessage}</span>
                )}
            </div>
          )}

          {mode === 'private' && roomCode && (
            <div className="bg-[#111827] w-full border border-white/[0.08] border-t-2 border-t-secondary rounded-[3px] p-6 flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider">
                  Código da Sala (válida por 20 min)
                </span>
                <span className="font-mono text-[42px] leading-none font-semibold tracking-[0.28em] text-secondary tabular-nums">
                  {roomCode}
                </span>
                <span className="font-mono text-[12px] text-on-surface-variant truncate">
                  /sala/{roomCode}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="btn-tactile flex-1 inline-flex items-center justify-center gap-2 min-h-12 px-5 py-2.5 rounded-[3px] bg-secondary text-on-secondary font-headline text-label-lg uppercase tracking-wider hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D16]"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {copied ? 'check' : 'content_copy'}
                  </span>
                  <span>{copied ? 'LINK COPIADO' : 'COPIAR LINK'}</span>
                </button>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center min-h-12 px-5 py-2.5 rounded-[3px] bg-[#161F30] border border-white/10 text-on-surface font-label text-label-md uppercase hover:border-primary transition-colors"
                >
                  Enviar no WhatsApp
                </a>
              </div>
            </div>
          )}
        </main>

        <footer className="flex flex-col gap-3">
          {showBotButton && (
            <button
              type="button"
              disabled={botRequested}
              onClick={handleBotClick}
              className="btn-tactile w-full inline-flex items-center justify-center min-h-12 px-5 py-3 rounded-[3px] bg-[#111827] border border-secondary text-secondary font-headline text-label-lg uppercase tracking-wider hover:bg-secondary hover:text-on-secondary disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D16]"
            >
              {botRequested
                ? 'CONVOCANDO RIVAL BOT...'
                : 'SEM PACIÊNCIA? JOGAR CONTRA BOT AGORA'}
            </button>
          )}

          <button
            type="button"
            onClick={onCancel}
            className="btn-tactile w-full inline-flex items-center justify-center min-h-12 px-4 py-2 rounded-[3px] bg-[#111827] border border-white/10 text-on-surface-variant font-label text-label-md uppercase hover:text-on-surface hover:border-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D16]"
          >
            Cancelar busca
          </button>
        </footer>
      </div>
    </div>
  );
}
