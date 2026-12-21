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
        <header className="flex items-center gap-3.5 pb-4 border-b border-white/10">
          <button
            type="button"
            onClick={onBack}
            aria-label="Voltar para o início"
            className="inline-flex items-center justify-center w-10 h-10 rounded-[3px] bg-[#111827] border border-white/10 text-on-surface transition-colors hover:border-primary shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <div className="flex flex-col">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase leading-none">
              ESCOLHA SEU CLUBE
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Seus pontos somam para a torcida no ranking diário.
            </p>
          </div>
        </header>

        {/* Search Input */}
        <div className="max-w-md w-full">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Buscar clube"
            placeholder="Buscar clube ou país..."
            className="w-full min-h-11 px-4 py-2 rounded-[3px] bg-[#111827] border border-white/10 text-on-surface placeholder:text-on-surface-variant font-body text-body-md focus:border-primary focus:outline-none"
          />
        </div>

        {/* Club Grid */}
        <main
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 pb-24"
          aria-label="Lista de clubes"
        >
          {filtered.map((club) => {
            const isSelected = draftClub?.id === club.id;
            return (
              <button
                key={club.id}
                type="button"
                onClick={() => setDraftClub(club)}
                className={`relative rounded-[3px] p-4 flex flex-col items-center gap-2.5 text-center transition-colors ${
                  isSelected
                    ? 'bg-[#161F30] border-2 border-primary'
                    : 'bg-[#111827] border border-white/[0.08] hover:bg-[#161F30] hover:border-white/25'
                }`}
              >
                {isSelected && (
                  <span className="absolute top-2 right-2 font-mono text-[10px] text-primary uppercase tracking-wider">
                    ATIVO
                  </span>
                )}
                <ClubBadge club={club} size="md" highlighted={isSelected} />
                <div className="flex flex-col gap-0.5">
                  <span className="font-title text-title-md text-on-surface leading-tight">
                    {club.name}
                  </span>
                  <span
                    className={`font-mono text-[11px] uppercase ${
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

      {/* Bottom Confirm CTA */}
      <footer className="fixed inset-x-0 bottom-0 z-20 p-4 bg-[#090D16]/95 border-t border-white/10">
        <div className="max-w-md mx-auto">
          <button
            type="button"
            disabled={!draftClub}
            onClick={() => draftClub && onConfirm(draftClub)}
            className="w-full inline-flex items-center justify-center min-h-13 px-6 py-3 rounded-[3px] bg-primary text-on-primary font-headline text-label-lg uppercase tracking-wider transition-colors hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
          >
            {draftClub ? `CONFIRMAR ${draftClub.name.toUpperCase()}` : 'CONFIRMAR CLUBE'}
          </button>
        </div>
      </footer>
    </div>
  );
}
