import { useCallback, useEffect, useState } from 'react';
import { ClubBadge } from '../components/ClubBadge';
import { PitchLines } from '../components/PitchLines';
import { fetchAdminOverview, formatPoints } from '../config';
import type { AdminOverviewResponse, AdminPeriodMetrics } from '../types';

const ADMIN_SESSION_STORAGE_KEY = 'super_torcedor_admin_key';

interface AdminScreenProps {
  onBackHome: () => void;
}

function PeriodCard({ title, data }: { title: string; data: AdminPeriodMetrics }) {
  const total = data.total_matches || 0;
  const pvpPct = total > 0 ? Math.round((data.human_vs_human / total) * 100) : 0;
  const botPct = total > 0 ? 100 - pvpPct : 0;

  return (
    <article className="broadcast-glass border rounded-lg p-5 flex flex-col gap-4">
      <h2 className="font-headline text-headline-md text-on-surface uppercase border-b border-outline-variant pb-2">
        {title}
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="rounded-md bg-surface-container-high/80 border border-outline p-3">
          <span className="font-label text-[11px] text-on-surface-variant uppercase block">
            Jogadores Únicos
          </span>
          <span className="font-headline text-[28px] text-primary tabular-nums leading-tight">
            {formatPoints(data.unique_players)}
          </span>
        </div>

        <div className="rounded-md bg-surface-container-high/80 border border-outline p-3">
          <span className="font-label text-[11px] text-on-surface-variant uppercase block">
            Total de Partidas
          </span>
          <span className="font-headline text-[28px] text-on-surface tabular-nums leading-tight">
            {formatPoints(data.total_matches)}
          </span>
        </div>

        <div className="rounded-md bg-surface-container-high/80 border border-outline p-3">
          <span className="font-label text-[11px] text-on-surface-variant uppercase block">
            Média / Jogador
          </span>
          <span className="font-headline text-[28px] text-secondary tabular-nums leading-tight">
            {data.avg_matches_per_player.toFixed(2)}
          </span>
        </div>

        <div className="rounded-md bg-surface-container-high/80 border border-outline p-3">
          <span className="font-label text-[11px] text-on-surface-variant uppercase block">
            Humano × Humano
          </span>
          <span className="font-headline text-[26px] text-primary tabular-nums leading-tight">
            {formatPoints(data.human_vs_human)}
          </span>
        </div>

        <div className="rounded-md bg-surface-container-high/80 border border-outline p-3">
          <span className="font-label text-[11px] text-on-surface-variant uppercase block">
            Humano × Bot
          </span>
          <span className="font-headline text-[26px] text-on-surface-variant tabular-nums leading-tight">
            {formatPoints(data.human_vs_bot)}
          </span>
        </div>

        <div className="rounded-md bg-surface-container-high/80 border border-outline p-3">
          <span className="font-label text-[11px] text-on-surface-variant uppercase block">
            Desafio Diário
          </span>
          <span className="font-headline text-[26px] text-secondary tabular-nums leading-tight">
            {formatPoints(data.daily_completions)}
          </span>
        </div>
      </div>

      {/* Proporção Humano vs Bot */}
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between font-mono text-[11px] text-on-surface-variant">
          <span>PvP: {pvpPct}%</span>
          <span>Bot: {botPct}%</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-surface-container-high border border-outline overflow-hidden flex">
          <div className="h-full bg-primary" style={{ width: `${pvpPct}%` }} />
          <div className="h-full bg-secondary/70" style={{ width: `${botPct}%` }} />
        </div>
      </div>
    </article>
  );
}

export function AdminScreen({ onBackHome }: AdminScreenProps) {
  const [adminKey, setAdminKey] = useState<string>(() => {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [inputKey, setInputKey] = useState('');
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const loadData = useCallback(async (keyToUse: string) => {
    if (!keyToUse) return;
    setLoading(true);
    setError(null);
    try {
      const overview = await fetchAdminOverview(keyToUse);
      setData(overview);
      setLastUpdated(new Date().toLocaleTimeString('pt-BR'));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao carregar painel.';
      setError(msg);
      if (msg.toLowerCase().includes('inválida')) {
        try {
          sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
        } catch {
          // ignore
        }
        setAdminKey('');
        setData(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!adminKey) return;
    void loadData(adminKey);
    const id = window.setInterval(() => {
      void loadData(adminKey);
    }, 10000);
    return () => window.clearInterval(id);
  }, [adminKey, loadData]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputKey.trim();
    if (!cleaned) return;
    try {
      sessionStorage.setItem(ADMIN_SESSION_STORAGE_KEY, cleaned);
    } catch {
      // ignore
    }
    setAdminKey(cleaned);
    setInputKey('');
  };

  const handleLogout = () => {
    try {
      sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
    setAdminKey('');
    setData(null);
    setError(null);
  };

  // Tela de autenticação
  if (!adminKey) {
    return (
      <div className="stadium-backdrop min-h-screen w-full relative overflow-hidden flex flex-col justify-center px-4 py-8">
        <PitchLines />
        <div className="relative z-10 w-full max-w-md mx-auto broadcast-glass border rounded-lg p-6 flex flex-col gap-5">
          <header className="flex items-center justify-between">
            <div>
              <span className="font-label text-label-sm text-secondary uppercase">
                Acesso Restrito
              </span>
              <h1 className="font-display text-display-lg-mobile text-on-surface uppercase leading-none">
                PAINEL <span className="text-primary">ADMIN</span>
              </h1>
            </div>
            <button
              type="button"
              onClick={onBackHome}
              className="w-10 h-10 rounded bg-surface-container-high border border-outline flex items-center justify-center text-on-surface hover:border-primary"
              aria-label="Voltar ao jogo"
            >
              <span className="material-symbols-outlined text-[20px]">home</span>
            </button>
          </header>

          {error && (
            <div className="rounded-md border border-error bg-error-container px-4 py-2.5 text-center">
              <span className="font-body text-body-md text-on-error-container">{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-key-input"
                className="font-label text-label-sm text-on-surface-variant uppercase"
              >
                Chave de Acesso (X-Admin-Key)
              </label>
              <input
                id="admin-key-input"
                type="password"
                autoComplete="off"
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                placeholder="Digite a ADMIN_KEY..."
                className="w-full min-h-12 px-4 py-2 rounded bg-surface-container-high border border-outline text-on-surface placeholder:text-on-surface-variant font-mono text-body-md focus:border-primary focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="cta-glow w-full min-h-12 px-5 py-3 rounded bg-primary text-on-primary font-headline text-label-lg uppercase tracking-wide hover:brightness-110"
            >
              ENTRAR NO PAINEL
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="stadium-backdrop min-h-screen w-full relative overflow-x-hidden px-4 py-6 md:px-8 md:py-8">
      <PitchLines />

      <div className="relative z-10 w-full max-w-6xl mx-auto flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-label text-label-sm text-secondary uppercase">
              Telemetria em Tempo Real • Auto-refresh 10s
            </span>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase leading-none">
              SUPER TORCEDOR — <span className="text-primary">ADMIN</span>
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {lastUpdated && (
              <span className="font-mono text-[12px] text-on-surface-variant">
                Atualizado às {lastUpdated}
              </span>
            )}
            <button
              type="button"
              onClick={() => void loadData(adminKey)}
              disabled={loading}
              className="px-3.5 py-2 rounded bg-surface-container-high border border-outline text-on-surface font-label text-label-sm uppercase hover:border-primary"
            >
              {loading ? '...' : 'Atualizar'}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-2 rounded bg-error-container border border-error text-on-error-container font-label text-label-sm uppercase"
            >
              Sair
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="px-3.5 py-2 rounded bg-primary text-on-primary font-label text-label-sm uppercase"
            >
              Jogo
            </button>
          </div>
        </header>

        {error && (
          <div className="rounded-lg border border-error bg-error-container px-4 py-2.5">
            <span className="font-body text-body-md text-on-error-container">{error}</span>
          </div>
        )}

        {/* Live Telemetry Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="broadcast-glass border border-primary/50 rounded-lg p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-primary uppercase">Online Agora</span>
            <span className="font-display text-[42px] leading-none text-on-surface tabular-nums">
              {data?.live.online_now ?? '—'}
            </span>
          </div>

          <div className="broadcast-glass border border-secondary/50 rounded-lg p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-secondary uppercase">Na Fila 1x1</span>
            <span className="font-display text-[42px] leading-none text-on-surface tabular-nums">
              {data?.live.in_queue ?? '—'}
            </span>
          </div>

          <div className="broadcast-glass border rounded-lg p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant uppercase">
              Partidas 1x1 Ativas
            </span>
            <span className="font-display text-[42px] leading-none text-on-surface tabular-nums">
              {data?.live.active_matches ?? '—'}
            </span>
          </div>

          <div className="broadcast-glass border rounded-lg p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant uppercase">
              Salas da Galera Ativas
            </span>
            <span className="font-display text-[42px] leading-none text-on-surface tabular-nums">
              {data?.live.active_group_rooms ?? '—'}
            </span>
          </div>
        </section>

        {/* Hoje vs Acumulado */}
        {data && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <PeriodCard title="Métricas de Hoje" data={data.today} />
            <PeriodCard title="Total Acumulado" data={data.all_time} />
          </section>
        )}

        {/* Top 10 Clubes do Dia */}
        {data && (
          <section className="broadcast-glass border rounded-lg p-5 flex flex-col gap-3">
            <h2 className="font-headline text-headline-md text-on-surface uppercase border-b border-outline-variant pb-2">
              Top 10 Clubes de Hoje
            </h2>
            {data.top_clubs_today.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-variant py-4 text-center">
                Nenhuma partida pontuada hoje ainda.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant font-label text-label-sm text-on-surface-variant uppercase">
                      <th className="py-2 pr-3">#</th>
                      <th className="py-2 pr-3">Clube</th>
                      <th className="py-2 px-3 text-right">Pts</th>
                      <th className="py-2 px-3 text-right">Jogos</th>
                      <th className="py-2 px-3 text-right">V / E / D</th>
                      <th className="py-2 pl-3 text-right">Aprov.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant font-mono text-body-md">
                    {data.top_clubs_today.map((c) => (
                      <tr key={c.club_id}>
                        <td className="py-2.5 pr-3 font-headline text-headline-md text-secondary">
                          {c.position}
                        </td>
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2.5">
                            <ClubBadge
                              club={{
                                name: c.club_name,
                                short_name: c.short_name,
                                slug: c.slug,
                                primary_color: c.primary_color,
                                secondary_color: c.secondary_color,
                                badge_url: c.badge_url,
                              }}
                              size="xs"
                            />
                            <span className="font-title text-on-surface">{c.club_name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right text-primary font-semibold">
                          {formatPoints(c.points)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-on-surface">
                          {c.matches_played}
                        </td>
                        <td className="py-2.5 px-3 text-right text-on-surface-variant">
                          {c.wins}/{c.draws}/{c.losses}
                        </td>
                        <td className="py-2.5 pl-3 text-right text-secondary">
                          {c.win_rate.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
