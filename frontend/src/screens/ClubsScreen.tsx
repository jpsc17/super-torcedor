import { useMemo, useState } from 'react';
import { ClubBadge } from '../components/ClubBadge';
import { PitchLines } from '../components/PitchLines';
import type { Club } from '../types';

interface ClubsScreenProps {
  clubs: Club[];
  selectedClub: Club | null;
  onConfirm: (club: Club) => void;
  onBack: () => void;
}

export function ClubsScreen({ clubs, selectedClub, onConfirm, onBack }: ClubsScreenProps) {
  const [query, setQuery] = useState('');
  const [draftClub, setDraftClub] = useState<Club | null>(selectedClub);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clubs;
    return clubs.filter(
      (club) =>
        club.name.toLowerCase().includes(q) ||
        club.short_name.toLowerCase().includes(q) ||
        club.country.toLowerCase().includes(q),
    );
  }, [clubs, query]);

  return (
    <div className="stadium-backdrop min-h-screen w-full relative overflow-x-hidden flex flex-col px-4 py-6 md:px-6 md:py-8 lg:px-8">
      <PitchLines />

      <div className="relative z-10 w-full max-w-4xl mx-auto flex flex-col gap-5 flex-1">
        {/* Header */}
        <header className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Voltar para o início"
            className="broadcast-glass inline-flex items-center justify-center w-10 h-10 rounded border text-on-surface transition-colors duration-state-change hover:bg-surface-container-high shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <div className="flex flex-col">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase leading-none">
              ESCOLHA SEU CLUBE
            </h1>
            <p className="font-body text-body-md text-on-surface-variant text-balance">
              Seus pontos somam para a torcida no ranking diário.
            </p>
          </div>
        </header>

        {/* Search Input */}
        <div className="relative max-w-md w-full">
          <span
            className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Buscar clube"
            placeholder="Buscar seu clube..."
            className="broadcast-glass w-full min-h-12 pl-11 pr-4 py-2 rounded bg-surface-container/75 border text-on-surface placeholder:text-on-surface-variant font-body text-body-md focus:border-primary focus:outline-none"
          />
        </div>

        {/* Club Grid: 2 cols mobile -> 3 cols tablet -> 4 cols desktop */}
        <main
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4 pb-24"
          aria-label="Lista de clubes"
        >
          {filtered.map((club) => {
            const isSelected = draftClub?.id === club.id;
            return (
              <button
                key={club.id}
                type="button"
                onClick={() => setDraftClub(club)}
                className={`relative rounded-md p-4 md:p-5 flex flex-col items-center gap-2.5 text-center transition-all duration-state-change ${
                  isSelected
                    ? 'bg-surface-container-high/90 backdrop-blur-md border-2 border-primary shadow-[0_0_16px_rgba(34,197,94,0.22)]'
                    : 'broadcast-glass border hover:bg-surface-container-high hover:border-primary'
                }`}
              >
                {isSelected && (
                  <span
                    className="absolute top-2.5 right-2.5 material-symbols-outlined text-[18px] text-primary"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                )}
                <ClubBadge club={club} size="md" highlighted={isSelected} />
                <div className="flex flex-col gap-0.5">
                  <span className="font-title text-title-md text-on-surface leading-tight">
                    {club.name}
                  </span>
                  <span
                    className={`font-label text-label-sm uppercase ${
                      isSelected ? 'text-primary' : 'text-on-surface-variant'
                    }`}
                  >
                    {club.short_name} • {club.country}
                  </span>
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="col-span-full py-12 text-center text-on-surface-variant font-body text-body-md">
              Nenhum clube encontrado para "{query}".
            </div>
          )}
        </main>
      </div>

      {/* Bottom Confirm CTA (sticky on viewport) */}
      <footer className="fixed inset-x-0 bottom-0 z-20 p-4 bg-gradient-to-t from-surface via-surface/95 to-transparent pointer-events-none">
        <div className="max-w-md mx-auto pointer-events-auto">
          <button
            type="button"
            disabled={!draftClub}
            onClick={() => draftClub && onConfirm(draftClub)}
            className="cta-glow w-full inline-flex items-center justify-center gap-2 min-h-14 px-6 py-3 rounded bg-primary text-on-primary font-headline text-label-lg uppercase tracking-wide transition-all duration-state-change ease-state-change hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              check
            </span>
            <span>
              {draftClub ? `CONFIRMAR ${draftClub.short_name}` : 'CONFIRMAR CLUBE'}
            </span>
          </button>
        </div>
      </footer>
    </div>
  );
}
