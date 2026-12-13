import { useCallback, useEffect, useState } from 'react'
import {
  Calendar,
  Crown,
  Flame,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  Shield,
  Trophy,
  UserCog,
} from 'lucide-react'
import { AdminPanelView } from './components/AdminPanelView'
import { AuthModal } from './components/AuthModal'
import { Avatar } from './components/Avatar'
import { ChampionModal } from './components/ChampionModal'
import { EloRankingView } from './components/EloRankingView'
import { HallOfFameView } from './components/HallOfFameView'
import { MonthlyRankingView } from './components/MonthlyRankingView'
import { ProfileModal } from './components/ProfileModal'
import { WeeklyRankingView } from './components/WeeklyRankingView'
import { useAuth } from './contexts/authContext'
import {
  addPointToPlayer,
  deleteWeeklyChampion,
  fetchAllPlayers,
  fetchEloRanking,
  fetchMonthlyRanking,
  fetchRankTiers,
  fetchWeeklyChampions,
  fetchWeeklyRanking,
  removeLastWeeklyPoint,
} from './services/totoService'
import type {
  EloRankingRow,
  MonthlyRankingRow,
  Profile,
  RankTier,
  WeeklyChampion,
  WeeklyRankingRow,
} from './types/database'
import {
  getCurrentBrazilMonthKey,
  getCurrentBrazilWeekKey,
} from './utils/dates'

type TabKey = 'weekly' | 'monthly' | 'elo' | 'hall' | 'admin'

interface ToastState {
  message: string
  type: 'success' | 'error'
}

async function fetchDashboardSnapshot(includeAdmin: boolean) {
  const [weekly, monthly, elo, rankTiers, champs, players] = await Promise.all([
    fetchWeeklyRanking(),
    fetchMonthlyRanking(),
    fetchEloRanking(),
    fetchRankTiers(),
    fetchWeeklyChampions(),
    includeAdmin ? fetchAllPlayers() : Promise.resolve([]),
  ])
  return { weekly, monthly, elo, rankTiers, champs, players }
}

export default function App() {
  const { user, profile, isAdmin, loading: authLoading, signOut } = useAuth()

  const [activeTab, setActiveTab] = useState<TabKey>('weekly')
  const [weeklyRows, setWeeklyRows] = useState<WeeklyRankingRow[]>([])
  const [monthlyRows, setMonthlyRows] = useState<MonthlyRankingRow[]>([])
  const [eloRows, setEloRows] = useState<EloRankingRow[]>([])
  const [tiers, setTiers] = useState<RankTier[]>([])
  const [champions, setChampions] = useState<WeeklyChampion[]>([])
  const [allPlayers, setAllPlayers] = useState<Profile[]>([])

  const [loadingData, setLoadingData] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busyAction, setBusyAction] = useState<{
    playerId: string
    type: 'add' | 'remove'
  } | null>(null)

  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [profileModalOpen, setProfileModalOpen] = useState(false)
  const [championModal, setChampionModal] = useState<{
    candidates: WeeklyRankingRow[]
    isTiebreaker: boolean
  } | null>(null)

  const [toast, setToast] = useState<ToastState | null>(null)

  const notify = useCallback(
    (message: string, type: 'success' | 'error' = 'success') => {
      setToast({ message, type })
    },
    [],
  )

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const loadAllData = useCallback(
    async (options?: { silent?: boolean }) => {
      if (options?.silent) {
        setRefreshing(true)
      }
      try {
        const snapshot = await fetchDashboardSnapshot(isAdmin)
        setWeeklyRows(snapshot.weekly)
        setMonthlyRows(snapshot.monthly)
        setEloRows(snapshot.elo)
        setTiers(snapshot.rankTiers)
        setChampions(snapshot.champs)
        if (isAdmin) {
          setAllPlayers(snapshot.players)
        }
        setLoadError(null)
      } catch (err) {
        setLoadError(
          err instanceof Error ? err.message : 'Erro ao carregar os rankings.',
        )
      } finally {
        setLoadingData(false)
        setRefreshing(false)
      }
    },
    [isAdmin],
  )

  useEffect(() => {
    let cancelled = false
    fetchDashboardSnapshot(isAdmin)
      .then((snapshot) => {
        if (cancelled) return
        setWeeklyRows(snapshot.weekly)
        setMonthlyRows(snapshot.monthly)
        setEloRows(snapshot.elo)
        setTiers(snapshot.rankTiers)
        setChampions(snapshot.champs)
        if (isAdmin) {
          setAllPlayers(snapshot.players)
        }
        setLoadError(null)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setLoadError(
          err instanceof Error ? err.message : 'Erro ao carregar os rankings.',
        )
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingData(false)
          setRefreshing(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [isAdmin])

  const currentTab: TabKey =
    activeTab === 'admin' && !isAdmin ? 'weekly' : activeTab

  const weekKey = weeklyRows[0]?.week_key ?? getCurrentBrazilWeekKey()
  const monthKey = monthlyRows[0]?.month_key ?? getCurrentBrazilMonthKey()
  const currentChampion =
    champions.find((c) => c.week_key === weekKey) ?? null

  const handleAddPoint = async (player: WeeklyRankingRow) => {
    setBusyAction({ playerId: player.player_id, type: 'add' })
    try {
      await addPointToPlayer(player.player_id)
      await loadAllData({ silent: true })
      notify(`+1 ponto para ${player.nickname}!`)
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Erro ao adicionar ponto.',
        'error',
      )
    } finally {
      setBusyAction(null)
    }
  }

  const handleRemovePoint = async (player: WeeklyRankingRow) => {
    setBusyAction({ playerId: player.player_id, type: 'remove' })
    try {
      const removed = await removeLastWeeklyPoint(player.player_id, weekKey)
      if (removed) {
        await loadAllData({ silent: true })
        notify(`-1 ponto removido de ${player.nickname}.`)
      } else {
        notify(`${player.nickname} não possui pontos nesta semana.`, 'error')
      }
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Erro ao remover ponto.',
        'error',
      )
    } finally {
      setBusyAction(null)
    }
  }

  const handleDeleteChampion = async (targetWeekKey: string) => {
    try {
      await deleteWeeklyChampion(targetWeekKey)
      await loadAllData({ silent: true })
      notify('Registro de campeão removido.')
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Erro ao remover campeão.',
        'error',
      )
    }
  }

  const tabs: Array<{ key: TabKey; label: string; icon: typeof Trophy }> = [
    { key: 'weekly', label: 'Semanal', icon: Trophy },
    { key: 'monthly', label: 'Mensal', icon: Calendar },
    { key: 'elo', label: 'Elos', icon: Flame },
    { key: 'hall', label: 'Hall da Fama', icon: Crown },
    ...(isAdmin
      ? [{ key: 'admin' as const, label: 'Admin', icon: Shield }]
      : []),
  ]

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-lg shadow-emerald-500/20">
              <Trophy className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-black tracking-tight text-white sm:text-lg">
                Eletra&apos;s World Toto Champions
              </h1>
              <p className="hidden text-xs text-slate-400 sm:block">
                Campeonato de Totó
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => void loadAllData({ silent: true })}
              disabled={refreshing}
              title="Atualizar rankings"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white transition"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? 'animate-spin text-emerald-400' : ''}`}
              />
            </button>

            {authLoading ? (
              <div className="flex h-9 items-center px-3 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
            ) : user && profile ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(true)}
                  className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 py-1 pl-1.5 pr-3 hover:border-slate-700 transition"
                >
                  <Avatar
                    name={profile.nickname}
                    url={profile.avatar_url}
                    size="sm"
                    ringColor={isAdmin ? '#fbbf24' : undefined}
                  />
                  <div className="hidden text-left sm:block">
                    <p className="max-w-[120px] truncate text-xs font-bold text-white">
                      {profile.nickname}
                    </p>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {isAdmin ? (
                        <span className="text-amber-400">Admin</span>
                      ) : (
                        'Jogador'
                      )}
                    </p>
                  </div>
                  <UserCog className="h-3.5 w-3.5 text-slate-400 sm:hidden" />
                </button>

                <button
                  type="button"
                  onClick={() => void signOut()}
                  title="Sair"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition sm:text-sm"
              >
                <LogIn className="h-4 w-4" />
                <span>Entrar / Cadastrar</span>
              </button>
            )}
          </div>
        </div>

        {/* Navegação de Abas */}
        <div className="mx-auto max-w-4xl px-4 pb-3">
          <nav className="flex gap-1.5 overflow-x-auto pb-0.5">
            {tabs.map((tab) => {
              const Icon = tab.icon
              const active = currentTab === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                    active
                      ? tab.key === 'admin'
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="mx-auto max-w-4xl px-4 py-6 pb-16">
        {loadError && (
          <div className="mb-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            <strong>Erro ao conectar no Supabase:</strong> {loadError}
          </div>
        )}

        {loadingData ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
            <p className="text-sm font-medium">Carregando rankings...</p>
          </div>
        ) : (
          <>
            {currentTab === 'weekly' && (
              <WeeklyRankingView
                rows={weeklyRows}
                currentChampion={currentChampion}
                isAdmin={isAdmin}
                busyAction={busyAction}
                onAddPoint={handleAddPoint}
                onRemovePoint={handleRemovePoint}
                onOpenChampionModal={(candidates, isTiebreaker) =>
                  setChampionModal({ candidates, isTiebreaker })
                }
              />
            )}

            {currentTab === 'monthly' && (
              <MonthlyRankingView rows={monthlyRows} monthKey={monthKey} />
            )}

            {currentTab === 'elo' && (
              <EloRankingView rows={eloRows} tiers={tiers} />
            )}

            {currentTab === 'hall' && (
              <HallOfFameView
                champions={champions}
                isAdmin={isAdmin}
                onDeleteChampion={handleDeleteChampion}
              />
            )}

            {currentTab === 'admin' && isAdmin && (
              <AdminPanelView
                players={allPlayers}
                onRefresh={() => loadAllData({ silent: true })}
                onNotify={notify}
              />
            )}
          </>
        )}
      </main>

      {/* Modais (renderizados sob demanda para sempre iniciar limpos) */}
      {authModalOpen && (
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={() => {
            void loadAllData({ silent: true })
            notify('Bem-vindo à arena!')
          }}
        />
      )}

      {profileModalOpen && (
        <ProfileModal
          open={profileModalOpen}
          onClose={() => setProfileModalOpen(false)}
          onUpdated={() => {
            void loadAllData({ silent: true })
          }}
        />
      )}

      {championModal && (
        <ChampionModal
          open={Boolean(championModal)}
          weekKey={weekKey}
          candidates={championModal.candidates}
          defaultTiebreaker={championModal.isTiebreaker}
          onClose={() => setChampionModal(null)}
          onSaved={() => {
            void loadAllData({ silent: true })
            notify('Campeão da semana registrado no Hall da Fama!')
          }}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
          <div
            className={`rounded-xl border px-4 py-3 text-sm font-semibold shadow-2xl backdrop-blur ${
              toast.type === 'error'
                ? 'border-rose-500/40 bg-rose-950/90 text-rose-200'
                : 'border-emerald-500/40 bg-emerald-950/90 text-emerald-200'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </div>
  )
}
