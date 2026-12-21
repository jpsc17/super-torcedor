import { useState } from 'react';
import { ClubBadge } from '../components/ClubBadge';
import { PitchLines } from '../components/PitchLines';
import { getSavedNickname, saveNickname } from '../config';
import type { Club, GroupLobbyUpdateEvent } from '../types';

interface GroupLobbyScreenProps {
  clubs: Club[];
  selectedClub: Club | null;
  clientId: string;
  initialRoomCode: string | null;
  lobby: GroupLobbyUpdateEvent | null;
  connected: boolean;
  error: string | null;
  onSelectClub: (club: Club) => void;
  onCreateAndJoin: (nickname: string, club: Club, rounds: 7 | 10) => void;
  onJoinExisting: (code: string, nickname: string, club: Club) => void;
  onChangeClubInLobby: (club: Club) => void;
  onStartMatch: () => void;
  onLeave: () => void;
}

export function GroupLobbyScreen({
  clubs,
  selectedClub,
  clientId,
  initialRoomCode,
  lobby,
  connected,
  error,
  onSelectClub,
  onCreateAndJoin,
  onJoinExisting,
  onChangeClubInLobby,
  onStartMatch,
  onLeave,
}: GroupLobbyScreenProps) {
  const [nickname, setNickname] = useState(() => getSavedNickname());
  const [roomInput, setRoomInput] = useState(() => (initialRoomCode || '').toUpperCase());
  const [rounds, setRounds] = useState<7 | 10>(7);
  const [copied, setCopied] = useState(false);
  const [showClubPicker, setShowClubPicker] = useState(false);

  const isHost = lobby ? lobby.host_client_id === clientId : false;
  const players = lobby?.players || [];
  const canStart = isHost && players.length >= 2;

  const shareUrl = lobby ? `${window.location.origin}/grupo/${lobby.room_code}` : '';
  const inviteText = lobby
    ? `Bora jogar SUPER TORCEDOR na Sala da Galera!\nCódigo: ${lobby.room_code}\nEntra aqui: ${shareUrl}`
    : '';
  const whatsappHref = lobby ? `https://wa.me/?text=${encodeURIComponent(inviteText)}` : '';

  const handleCopyInvite = async () => {
    if (!inviteText) return;
    try {
      await navigator.clipboard.writeText(inviteText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmitEntry = (mode: 'create' | 'join') => {
    if (!selectedClub) return;
    const cleanNick = nickname.trim() || `Torcedor ${selectedClub.short_name}`;
    saveNickname(cleanNick);
    if (mode === 'create') {
      onCreateAndJoin(cleanNick, selectedClub, rounds);
    } else {
      const cleanCode = roomInput.trim().toUpperCase();
      if (cleanCode.length !== 4) return;
      onJoinExisting(cleanCode, cleanNick, selectedClub);
    }
  };

  if (!connected || !lobby) {
    const isJoiningDirect = Boolean(initialRoomCode);

    return (
      <div className="stadium-backdrop min-h-screen w-full relative overflow-x-hidden flex flex-col justify-center px-4 py-6 md:px-6 md:py-10">
        <PitchLines />

        <div className="relative z-10 w-full max-w-lg mx-auto flex flex-col gap-5">
          <header className="flex items-center gap-3 pb-4 border-b border-white/10">
            <button
              type="button"
              onClick={onLeave}
              aria-label="Voltar"
              className="inline-flex items-center justify-center w-10 h-10 rounded-[3px] bg-[#111827] border border-white/10 text-on-surface hover:border-primary shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <div className="flex flex-col">
              <span className="font-mono text-[11px] text-secondary uppercase tracking-widest">
                MULTIPLAYER 2 A 30 JOGADORES
              </span>
              <h1 className="font-display text-display-lg-mobile text-on-surface uppercase leading-none">
                SALA DA <span className="text-primary">GALERA</span>
              </h1>
            </div>
          </header>

          {error && (
            <div className="rounded-[3px] border border-error bg-error-container px-4 py-2.5">
              <span className="font-body text-body-md text-on-error-container">{error}</span>
            </div>
          )}

          <div className="bg-[#111827] border border-white/[0.08] rounded-[3px] p-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="group-nickname"
                className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider"
              >
                Seu Apelido na Sala
              </label>
              <input
                id="group-nickname"
                type="text"
                maxLength={24}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Ex.: Camisa10, BicolorPA, Mengão..."
                className="w-full min-h-12 px-4 py-2 rounded-[3px] bg-[#161F30] border border-white/10 text-on-surface placeholder:text-on-surface-variant font-body text-body-md focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider">
                  Seu Clube
                </span>
                <button
                  type="button"
                  onClick={() => setShowClubPicker((v) => !v)}
                  className="font-label text-label-sm text-primary uppercase hover:underline"
                >
                  {showClubPicker ? 'Fechar lista' : 'Trocar clube'}
                </button>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-[3px] bg-[#161F30] border border-white/10">
                <ClubBadge club={selectedClub} size="sm" highlighted />
                <span className="font-title text-title-md text-on-surface">
                  {selectedClub?.name || 'Selecione um clube'}
                </span>
              </div>

              {showClubPicker && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pt-1">
                  {clubs.map((club) => {
                    const active = selectedClub?.id === club.id;
                    return (
                      <button
                        key={club.id}
                        type="button"
                        onClick={() => {
                          onSelectClub(club);
                          setShowClubPicker(false);
                        }}
                        className={`p-2 rounded-[3px] border flex flex-col items-center gap-1 text-center transition-colors ${
                          active
                            ? 'bg-primary/15 border-primary text-primary'
                            : 'bg-[#161F30] border-white/[0.08] text-on-surface-variant hover:border-white/25'
                        }`}
                      >
                        <ClubBadge club={club} size="xs" highlighted={active} />
                        <span className="font-mono text-[11px] uppercase truncate w-full">
                          {club.short_name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {isJoiningDirect ? (
              <div className="flex flex-col gap-3 pt-1">
                <div className="text-center py-3 rounded-[3px] bg-[#161F30] border border-white/10 border-t-2 border-t-secondary">
                  <span className="font-mono text-[11px] text-on-surface-variant uppercase block">
                    Entrando na sala
                  </span>
                  <span className="font-mono text-[32px] font-semibold tracking-[0.25em] text-secondary tabular-nums">
                    {roomInput}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!selectedClub || roomInput.trim().length !== 4}
                  onClick={() => handleSubmitEntry('join')}
                  className="w-full inline-flex items-center justify-center min-h-14 px-6 py-3 rounded-[3px] bg-primary text-on-primary font-headline text-label-lg uppercase tracking-wider hover:brightness-110 disabled:opacity-50"
                >
                  ENTRAR NA SALA
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-3 pt-1 border-t border-white/10">
                  <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider">
                    Rodadas da Sala
                  </span>
                  <div className="flex items-center gap-4">
                    {([7, 10] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRounds(r)}
                        className={`py-1 font-label text-label-sm uppercase border-b-2 transition-colors ${
                          rounds === r
                            ? 'border-secondary text-on-surface'
                            : 'border-transparent text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        {r} rodadas
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!selectedClub}
                  onClick={() => handleSubmitEntry('create')}
                  className="w-full inline-flex items-center justify-center min-h-14 px-6 py-3 rounded-[3px] bg-primary text-on-primary font-headline text-label-lg uppercase tracking-wider hover:brightness-110 disabled:opacity-50"
                >
                  CRIAR SALA DA GALERA
                </button>

                <div className="flex items-center gap-3 pt-1">
                  <div className="h-px flex-1 bg-white/10" />
                  <span className="font-mono text-[11px] text-on-surface-variant uppercase">
                    ou entrar com código
                  </span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={4}
                    value={roomInput}
                    onChange={(e) =>
                      setRoomInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                    }
                    placeholder="ABCD"
                    aria-label="Código da sala"
                    className="w-32 min-h-12 px-3 rounded-[3px] bg-[#161F30] border border-white/10 text-center font-mono text-[20px] tracking-[0.22em] text-secondary uppercase focus:border-secondary focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!selectedClub || roomInput.trim().length !== 4}
                    onClick={() => handleSubmitEntry('join')}
                    className="flex-1 min-h-12 px-4 rounded-[3px] bg-secondary text-on-secondary font-headline text-label-lg uppercase tracking-wider hover:brightness-110 disabled:opacity-40"
                  >
                    ENTRAR
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="stadium-backdrop min-h-screen w-full relative overflow-x-hidden flex flex-col justify-center px-4 py-6 md:px-6 md:py-10">
      <PitchLines />

      <div className="relative z-10 w-full max-w-4xl mx-auto flex flex-col gap-6">
        <header className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onLeave}
              aria-label="Sair da sala"
              className="inline-flex items-center justify-center w-10 h-10 rounded-[3px] bg-[#111827] border border-white/10 text-on-surface hover:border-error shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
            <div className="flex flex-col">
              <span className="font-mono text-[11px] text-secondary uppercase tracking-widest">
                SALA DA GALERA • {lobby.rounds} RODADAS
              </span>
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase leading-none">
                LOBBY AO VIVO
              </h1>
            </div>
          </div>

          <span className="px-3 py-1 rounded-[3px] bg-[#111827] border border-white/[0.08] font-mono text-label-md text-primary tabular-nums">
            {players.length}/{lobby.max_players}
          </span>
        </header>

        {error && (
          <div className="rounded-[3px] border border-error bg-error-container px-4 py-2.5">
            <span className="font-body text-body-md text-on-error-container">{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 bg-[#111827] border border-white/[0.08] border-t-2 border-t-secondary rounded-[3px] p-5 flex flex-col gap-4 text-center">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wider">
                Código da Sala
              </span>
              <span className="font-mono text-[48px] md:text-[54px] leading-none font-semibold tracking-[0.26em] text-secondary select-all tabular-nums">
                {lobby.room_code}
              </span>
              <span className="font-mono text-[12px] text-on-surface-variant truncate">
                /grupo/{lobby.room_code}
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleCopyInvite}
                className="w-full inline-flex items-center justify-center gap-2 min-h-12 px-4 py-2.5 rounded-[3px] bg-secondary text-on-secondary font-headline text-label-lg uppercase tracking-wider hover:brightness-110 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {copied ? 'check' : 'content_copy'}
                </span>
                <span>{copied ? 'CONVITE COPIADO' : 'COPIAR CONVITE PRO WHATSAPP'}</span>
              </button>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center min-h-11 px-4 py-2 rounded-[3px] bg-[#161F30] border border-white/10 text-on-surface font-label text-label-md uppercase hover:border-primary transition-colors"
              >
                Abrir no WhatsApp
              </a>
            </div>

            <div className="border-t border-white/10 pt-3 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setShowClubPicker((v) => !v)}
                className="font-mono text-[11px] text-on-surface-variant hover:text-primary uppercase"
              >
                {showClubPicker ? 'Ocultar clubes' : 'Mudar meu clube no lobby'}
              </button>
              {showClubPicker && (
                <div className="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto">
                  {clubs.map((club) => (
                    <button
                      key={club.id}
                      type="button"
                      onClick={() => {
                        onChangeClubInLobby(club);
                        setShowClubPicker(false);
                      }}
                      className="p-1.5 rounded-[3px] bg-[#161F30] border border-white/[0.08] hover:border-primary flex flex-col items-center gap-0.5"
                    >
                      <ClubBadge club={club} size="xs" />
                      <span className="font-mono text-[10px] text-on-surface uppercase">
                        {club.short_name}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {isHost ? (
              <button
                type="button"
                disabled={!canStart}
                onClick={onStartMatch}
                className="w-full inline-flex items-center justify-center min-h-14 px-6 py-3 rounded-[3px] bg-primary text-on-primary font-headline text-label-lg uppercase tracking-wider hover:brightness-110 disabled:opacity-45"
              >
                {canStart ? 'APITAR O INÍCIO' : 'AGUARDANDO +1 JOGADOR...'}
              </button>
            ) : (
              <div className="rounded-[3px] bg-[#161F30] border border-white/10 px-4 py-3 text-center">
                <span className="font-mono text-[11px] text-on-surface-variant uppercase">
                  Aguardando o Host apitar o início...
                </span>
              </div>
            )}
          </section>

          <section className="lg:col-span-7 flex flex-col gap-3">
            <header className="flex items-center justify-between pb-2.5 border-b border-white/10">
              <h2 className="font-headline text-headline-md text-on-surface uppercase tabular-nums">
                Jogadores na Sala ({players.length})
              </h2>
              <span className="font-mono text-[11px] text-on-surface-variant uppercase">
                {players.length >= 4 ? '+3 pts ranking ativo' : '4+ jog. vale ranking'}
              </span>
            </header>

            <ul className="divide-y divide-white/10 border-b border-white/10 max-h-[420px] overflow-y-auto">
              {players.map((p) => {
                const isMe = p.client_id === clientId;
                return (
                  <li
                    key={p.client_id}
                    className={`flex items-center justify-between gap-3 py-2.5 px-2 ${
                      isMe ? 'bg-primary/10 border-l-2 border-l-primary' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ClubBadge club={p.club} size="sm" highlighted={isMe} />
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-title-md text-on-surface truncate leading-tight">
                          {p.nickname}
                          {isMe ? ' (você)' : ''}
                        </span>
                        <span className="font-mono text-[11px] text-on-surface-variant uppercase truncate">
                          {p.club.name}
                        </span>
                      </div>
                    </div>
                    {p.is_host && (
                      <span className="px-2 py-0.5 rounded-[3px] bg-secondary/15 border border-secondary/50 text-secondary font-mono text-[10px] uppercase shrink-0">
                        HOST
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
