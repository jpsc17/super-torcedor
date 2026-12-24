import { useCallback, useEffect, useRef, useState } from 'react';
import {
  WS_URL,
  createGroupRoom,
  createRoom,
  fetchClubs,
  fetchLiveStats,
  fetchOpenChallenges,
  fetchTodayRanking,
  getOrCreateClientId,
  getSavedClubId,
  getSavedDailyResult,
  saveClubId,
} from './config';
import { CookieBanner } from './components/CookieBanner';
import type { LegalRoute } from './components/SiteFooter';
import { AdminScreen } from './screens/AdminScreen';
import { ArenaDuelScreen } from './screens/ArenaDuelScreen';
import { ClubsScreen } from './screens/ClubsScreen';
import { DailyChallengeScreen } from './screens/DailyChallengeScreen';
import { GroupArenaScreen } from './screens/GroupArenaScreen';
import { GroupLobbyScreen } from './screens/GroupLobbyScreen';
import { GroupPodiumScreen } from './screens/GroupPodiumScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LandingScreen } from './screens/LandingScreen';
import { LegalPageScreen } from './screens/LegalPageScreen';
import { MatchResultScreen } from './screens/MatchResultScreen';
import { MatchmakingScreen } from './screens/MatchmakingScreen';
import type {
  Club,
  GroupAnswerProgressEvent,
  GroupLobbyUpdateEvent,
  GroupMatchEndEvent,
  GroupRoundResultEvent,
  GroupServerEvent,
  LiveStats,
  MatchEndEvent,
  MatchFoundEvent,
  OpenChallenge,
  QueueStatusEvent,
  RankingEntry,
  RankingSort,
  RoundResultEvent,
  RoundStartEvent,
  SavedDailyResult,
  Screen,
  ServerEvent,
} from './types';

const TAB_HIDDEN_GRACE_MS = 1500;

function extractPrivateRoomCodeFromUrl(): string | null {
  const match = window.location.pathname.match(/^\/sala\/([A-Za-z0-9]{4})\/?$/i);
  return match ? match[1].toUpperCase() : null;
}

function extractGroupRoomCodeFromUrl(): string | null {
  const match = window.location.pathname.match(/^\/grupo\/([A-Za-z0-9]{4})\/?$/i);
  return match ? match[1].toUpperCase() : null;
}

function isAdminPath(): boolean {
  return /^\/admin\/?$/i.test(window.location.pathname);
}

function extractLegalRouteFromUrl(): LegalRoute | null {
  const match = window.location.pathname.match(/^\/(regras|privacidade|termos|parcerias)\/?$/i);
  return match ? (match[1].toLowerCase() as LegalRoute) : null;
}

export function App() {
  const [clientId] = useState<string>(() => getOrCreateClientId());
  const [legalPage, setLegalPage] = useState<LegalRoute>(() => extractLegalRouteFromUrl() || 'regras');
  const [screen, setScreen] = useState<Screen>(() => {
    if (isAdminPath()) return 'admin';
    if (extractLegalRouteFromUrl()) return 'legal';
    if (extractGroupRoomCodeFromUrl()) return 'group_lobby';
    return 'landing';
  });
  const [clubs, setClubs] = useState<Club[]>([]);
  const [selectedClub, setSelectedClub] = useState<Club | null>(null);
  const [ranking, setRanking] = useState<RankingEntry[]>([]);
  const [rankingSort, setRankingSort] = useState<RankingSort>('points');
  const [openChallenges, setOpenChallenges] = useState<OpenChallenge[]>([]);
  const [liveStats, setLiveStats] = useState<LiveStats | null>(null);
  const [dailyCompleted, setDailyCompleted] = useState<SavedDailyResult | null>(() =>
    getSavedDailyResult(),
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Matchmaking / sala privada 1x1
  const [queueMode, setQueueMode] = useState<'random' | 'private'>('random');
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('Procurando torcedor rival...');
  const [queueStatus, setQueueStatus] = useState<QueueStatusEvent | null>(null);

  // Estado da partida 1x1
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

  // Estado da Sala da Galera (2 a 30 jogadores)
  const [initialGroupCode, setInitialGroupCode] = useState<string | null>(() =>
    extractGroupRoomCodeFromUrl(),
  );
  const [groupConnected, setGroupConnected] = useState(false);
  const [groupLobby, setGroupLobby] = useState<GroupLobbyUpdateEvent | null>(null);
  const [groupTotalRounds, setGroupTotalRounds] = useState(7);
  const [groupTotalPlayers, setGroupTotalPlayers] = useState(0);
  const [groupRound, setGroupRound] = useState<RoundStartEvent | null>(null);
  const [groupProgress, setGroupProgress] = useState<GroupAnswerProgressEvent | null>(null);
  const [groupRoundResult, setGroupRoundResult] = useState<GroupRoundResultEvent | null>(null);
  const [groupSelectedIndex, setGroupSelectedIndex] = useState<number | null>(null);
  const [groupMyScore, setGroupMyScore] = useState(0);
  const [groupMyRank, setGroupMyRank] = useState<number | null>(null);
  const [groupMatchEnd, setGroupMatchEnd] = useState<GroupMatchEndEvent | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const groupWsRef = useRef<WebSocket | null>(null);
  const tabHiddenRef = useRef(false);
  const hiddenTimerRef = useRef<number | null>(null);
  const pendingPrivateRoomRef = useRef<string | null>(extractPrivateRoomCodeFromUrl());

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

  const closeGroupSocket = useCallback(() => {
    if (groupWsRef.current) {
      groupWsRef.current.onclose = null;
      groupWsRef.current.close();
      groupWsRef.current = null;
    }
    setGroupConnected(false);
  }, []);

  const loadRanking = useCallback(
    async (sortOverride?: RankingSort) => {
      const targetSort = sortOverride || rankingSort;
      try {
        const data = await fetchTodayRanking(targetSort);
        setRanking(data);
      } catch {
        // Silencioso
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
        const [clubsData, rankingData, statsData] = await Promise.all([
          fetchClubs(),
          fetchTodayRanking('points').catch(() => [] as RankingEntry[]),
          fetchLiveStats().catch(() => null),
        ]);
        if (!active) return;
        setClubs(clubsData);
        setRanking(rankingData);
        if (statsData) setLiveStats(statsData);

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
      closeGroupSocket();
      clearHiddenTimer();
    };
  }, [closeSocket, closeGroupSocket, clearHiddenTimer]);

  const loadLobbyTelemetry = useCallback(async () => {
    try {
      const [openData, statsData] = await Promise.all([
        fetchOpenChallenges().catch(() => [] as OpenChallenge[]),
        fetchLiveStats().catch(() => null),
      ]);
      setOpenChallenges(openData);
      if (statsData) setLiveStats(statsData);
    } catch {
      // Silencioso
    }
  }, []);

  // Polling de desafios abertos e online_now a cada 5s na Home e Landing
  useEffect(() => {
    if (screen !== 'home' && screen !== 'landing') return;
    void loadLobbyTelemetry();
    const id = window.setInterval(() => {
      void loadLobbyTelemetry();
    }, 5000);
    return () => window.clearInterval(id);
  }, [screen, loadLobbyTelemetry]);

  // Suporte ao botão voltar/avançar do navegador para rotas legais e admin
  useEffect(() => {
    const handlePopState = () => {
      if (isAdminPath()) {
        setScreen('admin');
        return;
      }
      const legal = extractLegalRouteFromUrl();
      if (legal) {
        setLegalPage(legal);
        setScreen('legal');
        return;
      }
      if (window.location.pathname === '/' && (screen === 'legal' || screen === 'admin')) {
        setScreen('home');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [screen]);

  // Tolerância anti-cola mobile (> 1500ms oculto durante rodada 1x1 ou Sala da Galera)
  useEffect(() => {
    const activeDuelRound = screen === 'arena' && currentRound && !roundResult;
    const activeGroupRound = screen === 'group_arena' && groupRound && !groupRoundResult;

    const handleVisibilityChange = () => {
      if (!activeDuelRound && !activeGroupRound) {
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
  }, [screen, currentRound, roundResult, groupRound, groupRoundResult, clearHiddenTimer]);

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

  const resetGroupMatchState = () => {
    setGroupRound(null);
    setGroupProgress(null);
    setGroupRoundResult(null);
    setGroupSelectedIndex(null);
    setGroupMyScore(0);
    setGroupMyRank(null);
    setGroupMatchEnd(null);
    tabHiddenRef.current = false;
    clearHiddenTimer();
  };

  const connectMatchWebSocket = useCallback(
    (
      path: string,
      club: Club,
      mode: 'random' | 'private',
      code: string | null,
      acceptChallengeId?: string,
    ) => {
      closeGroupSocket();
      closeSocket();
      resetMatchState();
      setError(null);
      setQueueMode(mode);
      setRoomCode(code);
      setQueueStatus(null);
      setStatusMessage(
        mode === 'private'
          ? 'Compartilhe o código! A sala privada fica aberta por 20 minutos aguardando seu amigo.'
          : 'Seu desafio está aberto no saguão. Aguardando um rival real...',
      );
      setScreen('matchmaking');

      const socket = new WebSocket(`${WS_URL}${path}`);
      wsRef.current = socket;

      socket.onopen = () => {
        if (acceptChallengeId) {
          socket.send(
            JSON.stringify({
              type: 'accept_challenge',
              challenge_id: acceptChallengeId,
              club_id: club.id,
              client_id: clientId,
              player_name: `Torcedor ${club.short_name}`,
            }),
          );
        } else {
          socket.send(
            JSON.stringify({
              type: 'join_queue',
              club_id: club.id,
              client_id: clientId,
              player_name: `Torcedor ${club.short_name}`,
            }),
          );
        }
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
              `Sala ${data.room_code} aberta! Aguardando seu amigo entrar (válida por 20 min).`,
            );
            break;

          case 'queue_status':
            setQueueStatus(data);
            break;

          case 'challenge_unavailable':
            setStatusMessage(data.message);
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
            if (data.you.is_correct) setPlayerCorrectCount((c) => c + 1);
            if (data.opponent.is_correct) setOpponentCorrectCount((c) => c + 1);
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
    [clientId, closeSocket, closeGroupSocket, clearHiddenTimer, loadRanking],
  );

  // Conexão WebSocket da Sala da Galera (/ws/group/{code})
  const connectGroupWebSocket = useCallback(
    (code: string, nickname: string, club: Club) => {
      closeSocket();
      closeGroupSocket();
      resetGroupMatchState();
      setError(null);

      const normalized = code.toUpperCase().trim();
      window.history.replaceState({}, '', `/grupo/${normalized}`);

      const socket = new WebSocket(`${WS_URL}/ws/group/${normalized}`);
      groupWsRef.current = socket;

      socket.onopen = () => {
        setGroupConnected(true);
        socket.send(
          JSON.stringify({
            type: 'join_group',
            client_id: clientId,
            nickname,
            club_id: club.id,
          }),
        );
      };

      socket.onmessage = (evt) => {
        let data: GroupServerEvent;
        try {
          data = JSON.parse(evt.data) as GroupServerEvent;
        } catch {
          return;
        }

        switch (data.type) {
          case 'lobby_update':
            setGroupLobby(data);
            setGroupTotalRounds(data.rounds);
            setGroupTotalPlayers(data.players.length);
            if (data.status === 'lobby') {
              setScreen('group_lobby');
            }
            break;

          case 'group_match_start':
            resetGroupMatchState();
            setGroupTotalRounds(data.total_rounds);
            setGroupTotalPlayers(data.players_count);
            setScreen('group_arena');
            break;

          case 'round_start':
            clearHiddenTimer();
            tabHiddenRef.current = false;
            setGroupRound(data);
            setGroupRoundResult(null);
            setGroupSelectedIndex(null);
            setScreen('group_arena');
            break;

          case 'group_answer_progress':
            setGroupProgress(data);
            setGroupTotalPlayers(data.total_players);
            break;

          case 'group_round_result':
            clearHiddenTimer();
            setGroupRoundResult(data);
            setGroupMyScore(data.you.total_score);
            setGroupMyRank(data.you.rank);
            setGroupTotalPlayers(data.you.total_players);
            break;

          case 'group_match_end':
            clearHiddenTimer();
            setGroupMatchEnd(data);
            setScreen('group_podium');
            void loadRanking();
            break;

          case 'error':
            setError(data.message);
            break;
        }
      };

      socket.onerror = () => {
        setError('Não foi possível conectar na Sala da Galera.');
        setGroupConnected(false);
      };

      socket.onclose = () => {
        groupWsRef.current = null;
        setGroupConnected(false);
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clientId, closeSocket, closeGroupSocket, clearHiddenTimer, loadRanking],
  );

  // Entra automaticamente se abriu via link /sala/ABCD
  useEffect(() => {
    if (selectedClub && pendingPrivateRoomRef.current) {
      const code = pendingPrivateRoomRef.current;
      pendingPrivateRoomRef.current = null;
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

  const handleAcceptChallenge = (challengeId: string) => {
    if (!selectedClub) return;
    connectMatchWebSocket('/ws/matchmaking', selectedClub, 'random', null, challengeId);
  };

  const handlePlayBotNow = () => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'play_bot_now' }));
    }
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

  const handleOpenGroupEntry = () => {
    setError(null);
    setInitialGroupCode(null);
    setGroupLobby(null);
    closeGroupSocket();
    setScreen('group_lobby');
  };

  const handleCreateAndJoinGroup = async (nickname: string, club: Club, rounds: 7 | 10) => {
    setError(null);
    handleSelectClub(club);
    try {
      const created = await createGroupRoom(clientId, rounds);
      connectGroupWebSocket(created.code, nickname, club);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar Sala da Galera.');
    }
  };

  const handleJoinExistingGroup = (code: string, nickname: string, club: Club) => {
    setError(null);
    handleSelectClub(club);
    connectGroupWebSocket(code, nickname, club);
  };

  const handleChangeClubInLobby = (club: Club) => {
    handleSelectClub(club);
    if (groupWsRef.current && groupWsRef.current.readyState === WebSocket.OPEN) {
      groupWsRef.current.send(JSON.stringify({ type: 'update_club', club_id: club.id }));
    }
  };

  const handleStartGroupMatch = () => {
    if (groupWsRef.current && groupWsRef.current.readyState === WebSocket.OPEN) {
      groupWsRef.current.send(JSON.stringify({ type: 'start_group_match' }));
    }
  };

  const handleRestartGroupMatch = () => {
    if (groupWsRef.current && groupWsRef.current.readyState === WebSocket.OPEN) {
      groupWsRef.current.send(JSON.stringify({ type: 'restart_group_match' }));
    }
  };

  const handleSubmitGroupAnswer = (index: number) => {
    if (!groupWsRef.current || !groupRound || groupSelectedIndex !== null || groupRoundResult) return;
    clearHiddenTimer();
    setGroupSelectedIndex(index);
    groupWsRef.current.send(
      JSON.stringify({
        type: 'submit_answer',
        round: groupRound.round,
        selected_index: index,
        tab_hidden: tabHiddenRef.current,
      }),
    );
  };

  const handleLeaveGroup = () => {
    closeGroupSocket();
    setGroupLobby(null);
    setInitialGroupCode(null);
    resetGroupMatchState();
    window.history.replaceState({}, '', '/');
    void loadRanking();
    setScreen('home');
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

  const handleNavigateLegal = (route: LegalRoute) => {
    setLegalPage(route);
    window.history.pushState({}, '', `/${route}`);
    setScreen('legal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showCookieBanner =
    screen !== 'arena' && screen !== 'group_arena' && screen !== 'daily';

  const renderScreen = () => {
    if (screen === 'admin') {
      return (
        <AdminScreen
          onBackHome={() => {
            window.history.replaceState({}, '', '/');
            setScreen('home');
          }}
        />
      );
    }

    if (screen === 'legal') {
      return (
        <LegalPageScreen
          page={legalPage}
          onNavigateLegal={handleNavigateLegal}
          onBackHome={() => {
            window.history.pushState({}, '', '/');
            setScreen('home');
          }}
        />
      );
    }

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

    if (screen === 'group_lobby') {
      return (
        <GroupLobbyScreen
          clubs={clubs}
          selectedClub={selectedClub}
          clientId={clientId}
          initialRoomCode={initialGroupCode}
          lobby={groupLobby}
          connected={groupConnected}
          error={error}
          onSelectClub={handleSelectClub}
          onCreateAndJoin={(nick, club, r) => void handleCreateAndJoinGroup(nick, club, r)}
          onJoinExisting={handleJoinExistingGroup}
          onChangeClubInLobby={handleChangeClubInLobby}
          onStartMatch={handleStartGroupMatch}
          onLeave={handleLeaveGroup}
        />
      );
    }

    if (screen === 'group_arena' && selectedClub) {
      return (
        <GroupArenaScreen
          roomCode={groupLobby?.room_code || initialGroupCode || '----'}
          myClub={selectedClub}
          myClientId={clientId}
          totalRounds={groupTotalRounds}
          currentRound={groupRound}
          progress={groupProgress}
          roundResult={groupRoundResult}
          selectedIndex={groupSelectedIndex}
          myScore={groupMyScore}
          myRank={groupMyRank}
          totalPlayers={groupTotalPlayers}
          onSubmitAnswer={handleSubmitGroupAnswer}
        />
      );
    }

    if (screen === 'group_podium' && groupMatchEnd) {
      return (
        <GroupPodiumScreen
          result={groupMatchEnd}
          myClientId={clientId}
          onRestartMatch={handleRestartGroupMatch}
          onLeave={handleLeaveGroup}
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
          queueStatus={queueStatus}
          onPlayBotNow={handlePlayBotNow}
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
          openChallenges={openChallenges}
          liveStats={liveStats}
          loading={loading}
          error={error}
          dailyCompleted={dailyCompleted}
          onChangeRankingSort={handleChangeRankingSort}
          onOpenClubs={() => setScreen('clubs')}
          onOpenLanding={() => setScreen('landing')}
          onOpenDaily={() => setScreen('daily')}
          onOpenGroupRoom={handleOpenGroupEntry}
          onAcceptChallenge={handleAcceptChallenge}
          onPlayRandom={handlePlayRandom}
          onCreateRoom={handleCreateRoom}
          onRefreshRanking={() => void loadRanking()}
          onNavigateLegal={handleNavigateLegal}
        />
      );
    }

    return (
      <LandingScreen
        clubs={clubs}
        selectedClub={selectedClub}
        ranking={ranking}
        liveStats={liveStats}
        loading={loading}
        dailyCompleted={dailyCompleted}
        onSelectClub={handleSelectClub}
        onGoHome={() => setScreen('home')}
        onOpenClubs={() => setScreen('clubs')}
        onOpenDaily={() => setScreen('daily')}
        onPlayRandom={handlePlayRandom}
        onOpenGroupRoom={handleOpenGroupEntry}
        onCreateRoom={handleCreateRoom}
        onNavigateLegal={handleNavigateLegal}
      />
    );
  };

  return (
    <>
      {renderScreen()}
      {showCookieBanner && <CookieBanner onOpenPrivacy={handleNavigateLegal} />}
    </>
  );
}

export default App;
