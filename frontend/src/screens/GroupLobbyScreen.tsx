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

  const shareUrl = lobby
    ? `${window.location.origin}/grupo/${lobby.room_code}`
    : '';

  const inviteText = lobby
    ? `Bora jogar SUPER TORCEDOR na Sala da Galera! ⚽🔥\nCódigo: ${lobby.room_code}\nEntra aqui: ${shareUrl}`
    : '';

  const whatsappHref = lobby
    ? `https://wa.me/?text=${encodeURIComponent(inviteText)}`
    : '';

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

  // Estado 1: Pré-entrada (pedir Apelido + Clube + Criar ou Entrar em /grupo/ABCD)
  if (!connected || !lobby) {
    const isJoiningDirect = Boolean(initialRoomCode);

    return (
      <div className="stadium-backdrop min-h-screen w-full relative overflow-x-hidden flex flex-col justify-center px-4 py-6 md:px-6 md:py-10">
        <PitchLines />
        <div className="stadium-glow pointer-events-none fixed inset-x-0 top-0 h-80" />

        <div className="relative z-10 w-full max-w-lg mx-auto flex flex-col gap-5">
          <header className="flex items-center gap-3">
            <button
              type="button"
              onClick={onLeave}
              aria-label="Voltar"
              className="broadcast-glass inline-flex items-center justify-center w-10 h-10 rounded border text-on-surface hover:border-primary shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
                Multiplayer 2 a 30 jogadores
              </span>
              <h1 className="font-display text-display-lg-mobile text-on-surface uppercase leading-none">
                SALA DA <span className="text-primary">GALERA</span>
              </h1>
            </div>
          </header>

          {error && (
            <div className="rounded-lg border border-error bg-error-container px-4 py-2.5 text-center">
              <span className="font-body text-body-md text-on-error-container">{error}</span>
            </div>
          )}

          <div className="broadcast-glass border rounded-lg p-5 flex flex-col gap-4">
            {/* Apelido */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="group-nickname"
                className="font-label text-label-sm text-on-surface-variant uppercase"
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
                className="w-full min-h-12 px-4 py-2 rounded bg-surface-container-high border border-outline text-on-surface placeholder:text-on-surface-variant font-body text-body-md focus:border-primary focus:outline-none"
              />
            </div>

            {/* Clube */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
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
              <div className="flex items-center gap-3 p-3 rounded-md bg-surface-container-high border border-outline">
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
                        className={`p-2 rounded-sm border flex flex-col items-center gap-1 text-center transition-colors ${
                          active
                            ? 'bg-primary-container border-primary text-on-primary-container'
                            : 'bg-surface-container border-outline text-on-surface-variant hover:border-primary'
                        }`}
                      >
                        <ClubBadge club={club} size="xs" highlighted={active} />
                        <span className="font-label text-[11px] uppercase truncate w-full">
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
                <div className="text-center py-2 rounded-md bg-secondary-container/40 border border-secondary/50">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase block">
                    Entrando na sala
                  </span>
                  <span className="font-mono text-[32px] font-semibold tracking-[0.25em] text-secondary">
                    {roomInput}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!selectedClub || roomInput.trim().length !== 4}
                  onClick={() => handleSubmitEntry('join')}
                  className="cta-glow w-full inline-flex items-center justify-center gap-2 min-h-14 px-6 py-3 rounded bg-primary text-on-primary font-headline text-label-lg uppercase tracking-wide hover:brightness-110 disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                    login
                  </span>
                  <span>ENTRAR NA SALA</span>
                </button>
              </div>
            ) : (
              <>
                {/* Rodadas para criar */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Rodadas da Sala
                  </span>
                  <div className="inline-flex rounded-sm bg-surface-container-high border border-outline p-0.5">
                    {([7, 10] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRounds(r)}
                        className={`px-3 py-1 rounded-[6px] font-label text-label-sm uppercase transition-colors ${
                          rounds === r
                            ? 'bg-secondary text-on-secondary'
                            : 'text-on-surface-variant hover:text-on-surface'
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
                  className="cta-glow w-full inline-flex items-center justify-center gap-2 min-h-14 px-6 py-3 rounded bg-primary text-on-primary font-headline text-label-lg uppercase tracking-wide hover:brightness-110 disabled:opacity-50"
                >
                  <span
                    className="material-symbols-outlined text-[22px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    groups
                  </span>
                  <span>CRIAR SALA DA GALERA</span>
                </button>

                <div className="flex items-center gap-3 pt-1">
                  <div className="h-px flex-1 bg-outline-variant" />
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    ou entrar com código
                  </span>
                  <div className="h-px flex-1 bg-outline-variant" />
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={4}
                    value={roomInput}
                    onChange={(e) => setRoomInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    placeholder="ABCD"
                    aria-label="Código da sala"
                    className="w-32 min-h-12 px-3 rounded bg-surface-container-high border border-outline text-center font-mono text-[20px] tracking-[0.22em] text-secondary uppercase focus:border-secondary focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!selectedClub || roomInput.trim().length !== 4}
                    onClick={() => handleSubmitEntry('join')}
                    className="flex-1 min-h-12 px-4 rounded bg-secondary text-on-secondary font-headline text-label-lg uppercase tracking-wide hover:brightness-110 disabled:opacity-40"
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

  // Estado 2: Lobby ao vivo conectado
  return (
    <div className="stadium-backdrop min-h-screen w-full relative overflow-x-hidden flex flex-col justify-center px-4 py-6 md:px-6 md:py-10">
      <PitchLines />
      <div className="stadium-glow pointer-events-none fixed inset-x-0 top-0 h-80" />

      <div className="relative z-10 w-full max-w-4xl mx-auto flex flex-col gap-5">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onLeave}
              aria-label="Sair da sala"
              className="broadcast-glass inline-flex items-center justify-center w-10 h-10 rounded border text-on-surface hover:border-error shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                logout
              </span>
            </button>
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-secondary uppercase">
                Sala da Galera • {lobby.rounds} Rodadas
              </span>
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase leading-none">
                LOBBY AO VIVO
              </h1>
            </div>
          </div>

          <span className="broadcast-glass inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-mono text-label-md text-primary tabular-nums">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            {players.length}/{lobby.max_players}
          </span>
        </header>

        {error && (
          <div className="rounded-lg border border-error bg-error-container px-4 py-2.5 text-center">
            <span className="font-body text-body-md text-on-error-container">{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Esquerda: Código gigante + Convite WhatsApp + Botão Iniciar (Host) */}
          <section className="lg:col-span-5 broadcast-glass border border-secondary/50 rounded-lg p-5 flex flex-col gap-4 text-center">
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                Código da Sala
              </span>
              <span className="font-mono text-[48px] md:text-[54px] leading-none font-semibold tracking-[0.26em] text-secondary select-all">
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
                className="w-full inline-flex items-center justify-center gap-2 min-h-12 px-4 py-2.5 rounded bg-secondary text-on-secondary font-headline text-label-lg uppercase tracking-wide hover:brightness-110 transition-all"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {copied ? 'check' : 'content_copy'}
                </span>
                <span>{copied ? 'CONVITE COPIADO!' : 'COPIAR CONVITE PRO WHATSAPP'}</span>
              </button>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="broadcast-glass w-full inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded border text-on-surface font-label text-label-md uppercase hover:border-primary transition-colors"
              >
                <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                  share
                </span>
                <span>Abrir no WhatsApp</span>
              </a>
            </div>

            {/* Troca rápida de clube no lobby */}
            <div className="border-t border-outline-variant pt-3 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setShowClubPicker((v) => !v)}
                className="font-label text-label-sm text-on-surface-variant hover:text-primary uppercase"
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
                      className="p-1.5 rounded-sm bg-surface-container border border-outline hover:border-primary flex flex-col items-center gap-0.5"
                    >
                      <ClubBadge club={club} size="xs" />
                      <span className="font-label text-[10px] text-on-surface uppercase">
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
                className="cta-glow w-full inline-flex items-center justify-center gap-2 min-h-14 px-6 py-3 rounded bg-primary text-on-primary font-headline text-label-lg uppercase tracking-wide hover:brightness-110 active:scale-[0.99] disabled:opacity-45 disabled:shadow-none"
              >
                <span
                  className="material-symbols-outlined text-[22px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  sports
                </span>
                <span>
                  {canStart ? 'APITAR O INÍCIO' : 'AGUARDANDO +1 JOGADOR...'}
                </span>
              </button>
            ) : (
              <div className="rounded-md bg-surface-container-high border border-outline px-4 py-3 text-center">
                <span className="font-label text-label-md text-on-surface-variant uppercase">
                  Aguardando o Host apitar o início...
                </span>
              </div>
            )}
          </section>

          {/* Direita: Lista ao vivo de participantes */}
          <section className="lg:col-span-7 broadcast-glass border rounded-lg p-5 flex flex-col gap-3">
            <header className="flex items-center justify-between border-b border-outline-variant pb-2.5">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                  groups
                </span>
                <h2 className="font-headline text-headline-md text-on-surface uppercase">
                  Jogadores na Sala ({players.length})
                </h2>
              </div>
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                {players.length >= 4 ? '+3 pts ranking ativo!' : '4+ jog. vale ranking'}
              </span>
            </header>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
              {players.map((p) => {
                const isMe = p.client_id === clientId;
                return (
                  <li
                    key={p.client_id}
                    className={`flex items-center justify-between gap-2.5 p-2.5 rounded-md border ${
                      isMe
                        ? 'bg-primary-container/40 border-primary'
                        : 'bg-surface-container-high/70 border-outline'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ClubBadge club={p.club} size="sm" highlighted={isMe} />
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-title-md text-on-surface truncate leading-tight">
                          {p.nickname}
                          {isMe ? ' (você)' : ''}
                        </span>
                        <span className="font-label text-[11px] text-on-surface-variant uppercase truncate">
                          {p.club.name}
                        </span>
                      </div>
                    </div>
                    {p.is_host && (
                      <span className="px-2 py-0.5 rounded-full bg-secondary-container border border-secondary text-secondary font-label text-[10px] uppercase shrink-0">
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
