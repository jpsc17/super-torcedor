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
    <div className="stadium-backdrop min-h-screen w-full relative overflow-hidden flex flex-col justify-between px-4 py-6 md:px-6 md:py-8">
      <PitchLines />
      <div className="stadium-glow pointer-events-none fixed inset-x-0 top-0 h-80" />

      <div className="relative z-10 w-full max-w-lg mx-auto flex flex-col justify-between flex-1 gap-8">
        <header className="flex items-center justify-between gap-2">
          <span className="font-headline text-headline-md text-on-surface uppercase tracking-tight">
            SUPER <span className="text-primary">TORCEDOR</span>
          </span>
          <div className="flex items-center gap-2">
            {mode === 'random' && queueStatus && queueStatus.online_count > 0 && (
              <span className="broadcast-glass inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-mono text-[12px] text-primary tabular-nums">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                {queueStatus.online_count} online
              </span>
            )}
            <span className="broadcast-glass inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border">
              <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
              <span className="font-label text-label-sm text-secondary uppercase">
                {mode === 'private' ? 'Sala Privada' : 'Fila 1x1'}
              </span>
            </span>
          </div>
        </header>

        <main className="flex flex-col items-center text-center gap-6 my-auto">
          <div className="relative flex items-center justify-center">
            <span className="absolute w-36 h-36 rounded-full border-2 border-primary/50 animate-pulse-ring" />
            <span
              className="absolute w-28 h-28 rounded-full border border-secondary/40 animate-pulse-ring"
              style={{ animationDelay: '0.6s' }}
            />
            <div className="relative z-10">
              <ClubBadge club={selectedClub} size="xl" highlighted />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase tracking-tight">
              {mode === 'private' ? 'AGUARDANDO SEU AMIGO...' : 'DESAFIO ABERTO NO SAGUÃO'}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant max-w-md mx-auto">
              {mode === 'random'
                ? 'Seu desafio está aberto no saguão. Aguardando um rival real...'
                : statusMessage}
            </p>
          </div>

          {mode === 'random' && (
            <div className="broadcast-glass border rounded-lg px-6 py-4 flex flex-col items-center gap-1.5">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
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
              {statusMessage && statusMessage !== 'Seu desafio está aberto no saguão. Aguardando um rival real...' && (
                <span className="font-body text-[12px] text-secondary mt-1">{statusMessage}</span>
              )}
            </div>
          )}

          {mode === 'private' && roomCode && (
            <div className="broadcast-glass w-full border border-secondary/50 rounded-lg p-6 flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Código da Sala (válida por 20 min)
                </span>
                <span className="font-mono text-[42px] leading-none font-semibold tracking-[0.28em] text-secondary">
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
                  className="flex-1 inline-flex items-center justify-center gap-2 min-h-12 px-5 py-2.5 rounded bg-secondary text-on-secondary font-headline text-label-lg uppercase tracking-wide hover:brightness-110 transition-all"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {copied ? 'check' : 'content_copy'}
                  </span>
                  <span>{copied ? 'LINK COPIADO!' : 'COPIAR LINK'}</span>
                </button>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="broadcast-glass flex-1 inline-flex items-center justify-center gap-2 min-h-12 px-5 py-2.5 rounded border text-on-surface font-label text-label-md uppercase hover:border-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                    share
                  </span>
                  <span>WhatsApp</span>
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
              className="broadcast-glass w-full inline-flex items-center justify-center gap-2 min-h-12 px-5 py-3 rounded border border-secondary text-secondary font-headline text-label-lg uppercase tracking-wide hover:bg-secondary hover:text-on-secondary transition-colors disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                smart_toy
              </span>
              <span>
                {botRequested
                  ? 'CONVOCANDO RIVAL BOT...'
                  : 'SEM PACIÊNCIA? JOGAR CONTRA BOT AGORA'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onCancel}
            className="w-full inline-flex items-center justify-center min-h-12 px-gutter-lg py-gutter-sm rounded border border-outline bg-surface-container/60 text-on-surface-variant font-label text-label-md uppercase hover:text-on-surface hover:border-error transition-colors"
          >
            Cancelar busca
          </button>
        </footer>
      </div>
    </div>
  );
}
