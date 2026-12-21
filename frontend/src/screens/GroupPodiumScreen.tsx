import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { ClubBadge } from '../components/ClubBadge';
import { PitchLines } from '../components/PitchLines';
import { formatPoints } from '../config';
import type { GroupMatchEndEvent } from '../types';

interface GroupPodiumScreenProps {
  result: GroupMatchEndEvent;
  myClientId: string;
  onRestartMatch: () => void;
  onLeave: () => void;
}

export function GroupPodiumScreen({
  result,
  myClientId,
  onRestartMatch,
  onLeave,
}: GroupPodiumScreenProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [generating, setGenerating] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isHost = result.host_client_id === myClientId;
  const first = result.podium[0] || null;
  const second = result.podium[1] || null;
  const third = result.podium[2] || null;
  const lastId = result.last_place?.client_id || null;

  const handleShareChampionCard = async () => {
    if (!cardRef.current || generating) return;
    setGenerating(true);
    setFeedback(null);
    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        width: 540,
        height: 960,
        backgroundColor: '#090D16',
      });
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], `super-torcedor-sala-${result.room_code}.png`, {
        type: 'image/png',
      });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `SUPER TORCEDOR — Sala ${result.room_code}`,
          text: first
            ? `${first.nickname} (${first.club.name}) foi campeão da Sala da Galera com ${formatPoints(first.score)} pts.`
            : 'Resultado da Sala da Galera',
          files: [file],
        });
        setFeedback('Card compartilhado.');
      } else {
        const link = document.createElement('a');
        link.download = `super-torcedor-sala-${result.room_code}.png`;
        link.href = dataUrl;
        link.click();
        setFeedback('Card PNG 9:16 baixado.');
      }
    } catch {
      setFeedback('Não foi possível gerar o card.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="stadium-backdrop min-h-screen w-full relative overflow-x-hidden flex flex-col justify-center px-4 py-6 md:px-6 md:py-10">
      <PitchLines />

      <div className="relative z-10 w-full max-w-2xl mx-auto flex flex-col gap-6">
        <header className="flex flex-col gap-1 border-l-2 border-secondary pl-4">
          <span className="font-mono text-[11px] text-secondary uppercase tracking-widest tabular-nums">
            SALA {result.room_code} • {result.total_players} JOGADORES • {result.total_rounds} RODADAS
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase tracking-tight leading-none">
            PÓDIO DA <span className="text-secondary">GALERA</span>
          </h1>
        </header>

        {/* Pódio Top 3 */}
        <section className="grid grid-cols-3 items-end gap-2.5 md:gap-4 pt-2">
          <div className="bg-[#111827] border border-white/[0.08] rounded-[3px] p-3 md:p-4 flex flex-col items-center gap-2 text-center min-h-[164px] justify-end">
            {second ? (
              <>
                <span className="font-mono text-[13px] text-on-surface-variant">2º</span>
                <ClubBadge club={second.club} size="md" />
                <span className="font-title text-body-md md:text-title-md text-on-surface truncate w-full">
                  {second.nickname}
                </span>
                <span className="font-mono text-mono-md text-on-surface-variant tabular-nums">
                  {formatPoints(second.score)}
                </span>
              </>
            ) : (
              <span className="text-on-surface-variant font-mono text-[12px]">—</span>
            )}
          </div>

          <div className="bg-[#161F30] border border-secondary border-t-4 rounded-[3px] p-3.5 md:p-5 flex flex-col items-center gap-2 text-center min-h-[196px] justify-end">
            {first && (
              <>
                <span className="font-mono text-[11px] text-secondary uppercase tracking-widest">
                  1º CAMPEÃO
                </span>
                <ClubBadge club={first.club} size="lg" highlighted />
                <span className="font-title text-title-md md:text-title-lg text-on-surface truncate w-full">
                  {first.nickname}
                </span>
                <span className="font-mono text-mono-md md:text-[16px] text-primary tabular-nums">
                  {formatPoints(first.score)} pts
                </span>
              </>
            )}
          </div>

          <div className="bg-[#111827] border border-white/[0.08] rounded-[3px] p-3 md:p-4 flex flex-col items-center gap-2 text-center min-h-[146px] justify-end">
            {third ? (
              <>
                <span className="font-mono text-[13px] text-on-surface-variant">3º</span>
                <ClubBadge club={third.club} size="md" />
                <span className="font-title text-body-md md:text-title-md text-on-surface truncate w-full">
                  {third.nickname}
                </span>
                <span className="font-mono text-mono-md text-on-surface-variant tabular-nums">
                  {formatPoints(third.score)}
                </span>
              </>
            ) : (
              <span className="text-on-surface-variant font-mono text-[12px]">—</span>
            )}
          </div>
        </section>

        {result.ranking_points_awarded > 0 && first && (
          <div className="w-full border-l-2 border-primary bg-[#111827] px-4 py-2.5 font-mono text-[12px] text-primary">
            +{result.ranking_points_awarded} pts somados para o {first.club.name} no ranking de hoje.
          </div>
        )}

        {/* Tabela Completa */}
        <section className="flex flex-col gap-2">
          <h2 className="font-headline text-headline-md text-on-surface uppercase pb-2 border-b border-white/10">
            Classificação Completa
          </h2>
          <ul className="divide-y divide-white/10 border-b border-white/10 max-h-72 overflow-y-auto">
            {result.leaderboard.map((entry) => {
              const isMe = entry.client_id === myClientId;
              const isLanterna =
                lastId !== null && entry.client_id === lastId && result.leaderboard.length >= 2;
              return (
                <li
                  key={entry.client_id}
                  className="flex items-center justify-between py-2.5 gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`font-mono text-[13px] w-6 text-center tabular-nums ${
                        entry.rank === 1 ? 'text-secondary font-bold' : 'text-on-surface-variant'
                      }`}
                    >
                      {entry.rank}
                    </span>
                    <ClubBadge club={entry.club} size="xs" highlighted={isMe} />
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-title text-title-md text-on-surface truncate">
                        {entry.nickname}
                        {isMe ? ' (você)' : ''}
                      </span>
                      {isLanterna && (
                        <span className="px-2 py-0.5 rounded-[3px] bg-error-container border border-error text-on-error-container font-mono text-[10px] uppercase shrink-0">
                          LANTERNA
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 tabular-nums">
                    <span className="font-mono text-[11px] text-on-surface-variant hidden sm:inline">
                      {entry.correct_count}/{result.total_rounds}
                    </span>
                    <span className="font-mono text-mono-md text-primary">
                      {formatPoints(entry.score)} pts
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {feedback && (
          <p className="font-mono text-[12px] text-secondary uppercase text-center">{feedback}</p>
        )}

        <footer className="flex flex-col gap-3">
          <div className={`grid grid-cols-1 ${isHost ? 'sm:grid-cols-2' : ''} gap-3`}>
            <button
              type="button"
              onClick={handleShareChampionCard}
              disabled={generating}
              className="w-full inline-flex items-center justify-center min-h-14 px-5 py-3 rounded-[3px] bg-secondary text-on-secondary font-headline text-label-lg uppercase tracking-wider hover:brightness-110 disabled:opacity-60"
            >
              {generating ? 'GERANDO CARD...' : 'COMPARTILHAR CARD DO CAMPEÃO'}
            </button>

            {isHost && (
              <button
                type="button"
                onClick={onRestartMatch}
                className="w-full inline-flex items-center justify-center min-h-14 px-5 py-3 rounded-[3px] bg-primary text-on-primary font-headline text-label-lg uppercase tracking-wider hover:brightness-110"
              >
                NOVA PARTIDA (MESMA SALA)
              </button>
            )}
          </div>

          {!isHost && (
            <p className="font-body text-body-md text-on-surface-variant text-center">
              Aguarde o Host iniciar uma nova partida ou volte ao início.
            </p>
          )}

          <button
            type="button"
            onClick={onLeave}
            className="w-full inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-[3px] text-on-surface-variant font-label text-label-md uppercase hover:text-on-surface"
          >
            Sair da sala
          </button>
        </footer>
      </div>

      {/* Off-screen 9:16 Champion Card */}
      <div className="fixed -left-[9999px] top-0 pointer-events-none" aria-hidden="true">
        <div
          ref={cardRef}
          style={{ width: '540px', height: '960px', backgroundColor: '#090D16' }}
          className="relative flex flex-col items-center justify-between px-10 py-14 text-center overflow-hidden"
        >
          <div className="relative z-10 flex flex-col items-center gap-3">
            <div className="px-5 py-2 bg-[#111827] border border-secondary">
              <span className="font-mono text-[15px] text-secondary uppercase tracking-widest font-bold">
                CAMPEÃO DA SALA DA GALERA
              </span>
            </div>
            <h2 className="font-display text-[50px] leading-none text-on-surface uppercase font-extrabold">
              SALA {result.room_code}
            </h2>
            <span className="font-mono text-[14px] text-on-surface-variant uppercase tabular-nums">
              {result.total_players} jogadores • {result.total_rounds} rodadas
            </span>
          </div>

          {first && (
            <div className="relative z-10 w-full bg-[#111827] border border-white/15 border-t-4 border-t-secondary p-8 flex flex-col items-center gap-5">
              <ClubBadge club={first.club} size="xl" highlighted />
              <div className="flex flex-col gap-1">
                <span className="font-display text-[42px] leading-none text-on-surface uppercase font-extrabold">
                  {first.nickname}
                </span>
                <span className="font-title text-[20px] text-secondary font-semibold">
                  {first.club.name}
                </span>
              </div>
              <span className="font-headline text-[46px] leading-none text-primary font-extrabold tabular-nums">
                {formatPoints(first.score)} pts
              </span>

              {(second || third) && (
                <div className="w-full border-t border-white/10 pt-4 flex justify-around text-center">
                  {second && (
                    <div>
                      <span className="font-mono text-[12px] text-on-surface-variant block">2º LUGAR</span>
                      <span className="font-title text-[17px] text-on-surface font-bold block">
                        {second.nickname}
                      </span>
                      <span className="font-mono text-[14px] text-on-surface-variant tabular-nums">
                        {formatPoints(second.score)}
                      </span>
                    </div>
                  )}
                  {third && (
                    <div>
                      <span className="font-mono text-[12px] text-on-surface-variant block">3º LUGAR</span>
                      <span className="font-title text-[17px] text-on-surface font-bold block">
                        {third.nickname}
                      </span>
                      <span className="font-mono text-[14px] text-on-surface-variant tabular-nums">
                        {formatPoints(third.score)}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="relative z-10 flex flex-col items-center gap-2">
            <span className="font-display text-[30px] text-on-surface uppercase font-extrabold">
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
