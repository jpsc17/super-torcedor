import { useCallback, useEffect, useRef, useState } from 'react';
import {
  WS_URL,
  createRoom,
  fetchClubs,
  fetchTodayRanking,
  getOrCreateClientId,
  getSavedClubId,
  getSavedDailyResult,
  saveClubId,
} from './config';
import { ArenaDuelScreen } from './screens/ArenaDuelScreen';
import { ClubsScreen } from './screens/ClubsScreen';
import { DailyChallengeScreen } from './screens/DailyChallengeScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LandingScreen } from './screens/LandingScreen';
import { MatchResultScreen } from './screens/MatchResultScreen';
import { MatchmakingScreen } from './screens/MatchmakingScreen';
import type {
  Club,
  MatchEndEvent,
  MatchFoundEvent,
  RankingEntry,
  RankingSort,
  RoundResultEvent,
  RoundStartEvent,
  SavedDailyResult,
  Screen,
  ServerEvent,
} from './types';

const TAB_HIDDEN_GRACE_MS = 1500;

function extractRoomCodeFromUrl(): string | null {
  const match = window.location.pathname.match(/^\/sala\/([A-Za-z0-9]{4})\/?$/i);
  return match ? match[1].toUpperCase() : null;
}

export function App() {
  const [screen, setScreen] = useState<Screen>('landing');
  const [clubs, setClubs] = useState<Club[]>([]);
  const [selectedClub, setSelectedClub] = useState<Club | null>(null);
  const [ranking, setRanking] = useState<RankingEntry[]>([]);
  const [rankingSort, setRankingSort] = useState<RankingSort>('points');
  const [dailyCompleted, setDailyCompleted] = useState<SavedDailyResult | null>(() =>
    getSavedDailyResult(),
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Matchmaking / sala privada
  const [queueMode, setQueueMode] = useState<'random' | 'private'>('random');
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('Procurando torcedor rival...');

  // Estado da partida
  const [match, setMatch] = useState<MatchFoundEvent | null>(null);
  const [currentRound, setCurrentRound] = useState<RoundStartEvent | null>(null);
  const [roundResult, setRoundResult] = useState<RoundResultEvent | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [opponentAnswered, setOpponentAnswered] = useState(false);
  const [playerScore, setPlayerScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [playerCorrectCount, setPlayerCorrectCount] = useState(0);
  const [opponentCorrectCount, setOpponentCorrectCount] = useState(0);
  const [matchEnd, setMatchEnd] = useState<MatchEndEvent | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const tabHiddenRef = useRef(false);
  const hiddenTimerRef = useRef<number | null>(null);
  const pendingRoomRef = useRef<string | null>(extractRoomCodeFromUrl());

  const clearHiddenTimer = useCallback(() => {
    if (hiddenTimerRef.current !== null) {
      window.clearTimeout(hiddenTimerRef.current);
      hiddenTimerRef.current = null;
    }
  }, []);

  const closeSocket = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

  const loadRanking = useCallback(
    async (sortOverride?: RankingSort) => {
      const targetSort = sortOverride || rankingSort;
      try {
        const data = await fetchTodayRanking(targetSort);
        setRanking(data);
      } catch {
        // Silencioso se backend estiver momentaneamente indisponível
      }
    },
    [rankingSort],
  );

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      setLoading(true);
      setError(null);
      try {
        const [clubsData, rankingData] = await Promise.all([
          fetchClubs(),
          fetchTodayRanking('points').catch(() => [] as RankingEntry[]),
        ]);
        if (!active) return;
        setClubs(clubsData);
        setRanking(rankingData);

        const savedId = getSavedClubId();
        const found = savedId ? clubsData.find((c) => c.id === savedId) : null;
        setSelectedClub(found || clubsData[0] || null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Erro ao conectar com o servidor. Verifique se o backend está rodando.',
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    bootstrap();
    return () => {
      active = false;
      closeSocket();
      clearHiddenTimer();
    };
  }, [closeSocket, clearHiddenTimer]);

  // Tolerância anti-cola mobile: só marca tab_hidden após > 1500ms oculto durante a rodada
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (screen !== 'arena' || !currentRound || roundResult) {
        clearHiddenTimer();
        return;
      }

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
  }, [screen, currentRound, roundResult, clearHiddenTimer]);

  const resetMatchState = () => {
    setMatch(null);
    setCurrentRound(null);
    setRoundResult(null);
    setSelectedIndex(null);
    setOpponentAnswered(false);
    setPlayerScore(0);
    setOpponentScore(0);
    setPlayerCorrectCount(0);
    setOpponentCorrectCount(0);
    setMatchEnd(null);
    tabHiddenRef.current = false;
    clearHiddenTimer();
  };

  const connectMatchWebSocket = useCallback(
    (path: string, club: Club, mode: 'random' | 'private', code: string | null) => {
      closeSocket();
      resetMatchState();
      setError(null);
      setQueueMode(mode);
      setRoomCode(code);
      setStatusMessage(
        mode === 'private'
          ? 'Compartilhe o código! Se ninguém entrar em 5s, um rival bot assume.'
          : 'Procurando rival online (bot calibrado em 5s)...',
      );
      setScreen('matchmaking');

      const socket = new WebSocket(`${WS_URL}${path}`);
      wsRef.current = socket;

      socket.onopen = () => {
        socket.send(
          JSON.stringify({
            type: 'join_queue',
            club_id: club.id,
            client_id: getOrCreateClientId(),
            player_name: `Torcedor ${club.short_name}`,
          }),
        );
      };

      socket.onmessage = (evt) => {
        let data: ServerEvent;
        try {
          data = JSON.parse(evt.data) as ServerEvent;
        } catch {
          return;
        }

        switch (data.type) {
          case 'room_waiting':
            setStatusMessage(
              `Sala ${data.room_code} aberta! Aguardando amigo (${data.bot_fallback_seconds}s para bot)...`,
            );
            break;

          case 'match_found':
            setMatch(data);
            setScreen('arena');
            break;

          case 'round_start':
            clearHiddenTimer();
            tabHiddenRef.current = false;
            setCurrentRound(data);
            setRoundResult(null);
            setSelectedIndex(null);
            setOpponentAnswered(false);
            break;

          case 'opponent_answered':
            setOpponentAnswered(true);
            break;

          case 'round_result':
            clearHiddenTimer();
            setRoundResult(data);
            setPlayerScore(data.you.total_score);
            setOpponentScore(data.opponent.total_score);
            if (data.you.is_correct) {
              setPlayerCorrectCount((c) => c + 1);
            }
            if (data.opponent.is_correct) {
              setOpponentCorrectCount((c) => c + 1);
            }
            break;

          case 'match_end':
            clearHiddenTimer();
            setMatchEnd(data);
            setScreen('result');
            closeSocket();
            void loadRanking();
            break;

          case 'error':
            setError(data.message);
            setScreen('home');
            closeSocket();
            break;
        }
      };

      socket.onerror = () => {
        setError('Não foi possível conectar ao WebSocket do servidor.');
        setScreen('home');
      };

      socket.onclose = () => {
        wsRef.current = null;
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [closeSocket, clearHiddenTimer, loadRanking],
  );

  // Entra automaticamente se abriu via link /sala/ABCD
  useEffect(() => {
    if (selectedClub && pendingRoomRef.current) {
      const code = pendingRoomRef.current;
      pendingRoomRef.current = null;
      window.history.replaceState({}, '', '/');
      connectMatchWebSocket(`/ws/room/${code}`, selectedClub, 'private', code);
    }
  }, [selectedClub, connectMatchWebSocket]);

  const handleSelectClub = (club: Club) => {
    setSelectedClub(club);
    saveClubId(club.id);
  };

  const handleChangeRankingSort = (sort: RankingSort) => {
    setRankingSort(sort);
    void loadRanking(sort);
  };

  const handlePlayRandom = () => {
    if (!selectedClub) return;
    connectMatchWebSocket('/ws/matchmaking', selectedClub, 'random', null);
  };

  const handleCreateRoom = async () => {
    if (!selectedClub) return;
    setError(null);
    try {
      const created = await createRoom(selectedClub.id);
      connectMatchWebSocket(created.ws_path, selectedClub, 'private', created.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar sala privada.');
      setScreen('home');
    }
  };

  const handleSubmitAnswer = (index: number) => {
    if (!wsRef.current || !currentRound || selectedIndex !== null || roundResult) return;
    clearHiddenTimer();
    setSelectedIndex(index);
    wsRef.current.send(
      JSON.stringify({
        type: 'submit_answer',
        round: currentRound.round,
        selected_index: index,
        tab_hidden: tabHiddenRef.current,
      }),
    );
  };

  const handleCancelMatchmaking = () => {
    closeSocket();
    setRoomCode(null);
    setScreen('home');
  };

  if (screen === 'clubs') {
    return (
      <ClubsScreen
        clubs={clubs}
        selectedClub={selectedClub}
        onConfirm={(club) => {
          handleSelectClub(club);
          setScreen('home');
        }}
        onBack={() => setScreen('home')}
      />
    );
  }

  if (screen === 'daily' && selectedClub) {
    return (
      <DailyChallengeScreen
        selectedClub={selectedClub}
        onBackHome={() => {
          void loadRanking();
          setScreen('home');
        }}
        onCompleted={(res) => {
          setDailyCompleted(res);
          void loadRanking();
        }}
      />
    );
  }

  if (screen === 'matchmaking' && selectedClub) {
    return (
      <MatchmakingScreen
        selectedClub={selectedClub}
        mode={queueMode}
        roomCode={roomCode}
        statusMessage={statusMessage}
        onCancel={handleCancelMatchmaking}
      />
    );
  }

  if (screen === 'arena' && match) {
    return (
      <ArenaDuelScreen
        match={match}
        currentRound={currentRound}
        roundResult={roundResult}
        selectedIndex={selectedIndex}
        opponentAnswered={opponentAnswered}
        playerScore={playerScore}
        opponentScore={opponentScore}
        onSubmitAnswer={handleSubmitAnswer}
      />
    );
  }

  if (screen === 'result' && matchEnd) {
    return (
      <MatchResultScreen
        result={matchEnd}
        playerCorrectCount={playerCorrectCount}
        opponentCorrectCount={opponentCorrectCount}
        onRematch={handlePlayRandom}
        onGoHome={() => {
          void loadRanking();
          setScreen('home');
        }}
      />
    );
  }

  if (screen === 'home') {
    return (
      <HomeScreen
        selectedClub={selectedClub}
        ranking={ranking}
        rankingSort={rankingSort}
        loading={loading}
        error={error}
        dailyCompleted={dailyCompleted}
        onChangeRankingSort={handleChangeRankingSort}
        onOpenClubs={() => setScreen('clubs')}
        onOpenLanding={() => setScreen('landing')}
        onOpenDaily={() => setScreen('daily')}
        onPlayRandom={handlePlayRandom}
        onCreateRoom={handleCreateRoom}
        onRefreshRanking={() => void loadRanking()}
      />
    );
  }

  return (
    <LandingScreen
      clubs={clubs}
      selectedClub={selectedClub}
      ranking={ranking}
      loading={loading}
      onSelectClub={handleSelectClub}
      onGoHome={() => setScreen('home')}
      onOpenClubs={() => setScreen('clubs')}
      onPlayRandom={handlePlayRandom}
      onCreateRoom={handleCreateRoom}
    />
  );
}

export default App;
