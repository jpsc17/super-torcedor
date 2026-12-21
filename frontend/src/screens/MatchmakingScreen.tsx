import { useState } from 'react';
import { ClubBadge } from '../components/ClubBadge';
import { PitchLines } from '../components/PitchLines';
import type { Club } from '../types';

interface MatchmakingScreenProps {
  selectedClub: Club;
  mode: 'random' | 'private';
  roomCode: string | null;
  statusMessage: string;
  onCancel: () => void;
}

export function MatchmakingScreen({
  selectedClub,
  mode,
  roomCode,
  statusMessage,
  onCancel,
}: MatchmakingScreenProps) {
  const [copied, setCopied] = useState(false);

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

  return (
    <div className="stadium-backdrop min-h-screen w-full relative overflow-hidden flex flex-col justify-between px-4 py-6 md:px-6 md:py-8">
      <PitchLines />
      <div className="stadium-glow pointer-events-none fixed inset-x-0 top-0 h-80" />

      <div className="relative z-10 w-full max-w-lg mx-auto flex flex-col justify-between flex-1 gap-8">
        <header className="flex items-center justify-between">
          <span className="font-headline text-headline-md text-on-surface uppercase tracking-tight">
            SUPER <span className="text-primary">TORCEDOR</span>
          </span>
          <span className="broadcast-glass inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border">
            <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
            <span className="font-label text-label-sm text-secondary uppercase">
              {mode === 'private' ? 'Sala Privada' : 'Fila 1x1'}
            </span>
          </span>
        </header>

        <main className="flex flex-col items-center text-center gap-7 my-auto">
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
              {mode === 'private' ? 'AGUARDANDO RIVAL...' : 'BUSCANDO ADVERSÁRIO...'}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">{statusMessage}</p>
          </div>

          {mode === 'private' && roomCode && (
            <div className="broadcast-glass w-full border border-secondary/50 rounded-lg p-6 flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Código da Sala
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

        <footer>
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
