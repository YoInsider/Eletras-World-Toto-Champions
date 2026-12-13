import { useCallback, useEffect, useRef, useState } from 'react'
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

function applyOptimisticPoints<
  T extends {
    player_id: string
    points: number
    nickname: string
    position: number
  },
>(rows: T[], playerId: string, delta: 1 | -1): T[] {
  const updated = rows.map((row) =>
    row.player_id === playerId
      ? { ...row, points: Math.max(row.points + delta, 0) }
      : row,
  )

  updated.sort(
    (a, b) =>
      b.points - a.points || a.nickname.localeCompare(b.nickname, 'pt-BR'),
  )

  let currentRank = 0
  let prevPoints: number | null = null
  return updated.map((row) => {
    if (prevPoints === null || row.points < prevPoints) {
      currentRank += 1
      prevPoints = row.points
    }
    return { ...row, position: currentRank }
  })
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

  const playerQueuesRef = useRef<Map<string, Promise<void>>>(new Map())
  const inFlightPointsRef = useRef(0)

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

  const syncPointRankings = useCallback(async () => {
    try {
      const [weekly, monthly] = await Promise.all([
        fetchWeeklyRanking(),
        fetchMonthlyRanking(),
      ])
      if (inFlightPointsRef.current === 0) {
        setWeeklyRows(weekly)
        setMonthlyRows(monthly)
      }
    } catch {
      // Mantém estado atual; erros de escrita são tratados na própria mutação
    }
  }, [])

  const enqueuePointMutation = useCallback(
    (player: WeeklyRankingRow, delta: 1 | -1) => {
      const playerId = player.player_id

      // 1. Atualização otimista instantânea (0ms) no Semanal e Mensal
      setWeeklyRows((prev) => applyOptimisticPoints(prev, playerId, delta))
      setMonthlyRows((prev) => applyOptimisticPoints(prev, playerId, delta))

      inFlightPointsRef.current += 1
      const previousTask =
        playerQueuesRef.current.get(playerId) ?? Promise.resolve()

      const nextTask = previousTask
        .catch(() => undefined)
        .then(async () => {
          try {
            if (delta === 1) {
              await addPointToPlayer(playerId)
            } else {
              const removed = await removeLastWeeklyPoint(playerId, weekKey)
              if (!removed) {
                throw new Error(
                  `${player.nickname} não possui pontos nesta semana.`,
                )
              }
            }
          } catch (err) {
            notify(
              err instanceof Error
                ? err.message
                : delta === 1
                  ? 'Erro ao adicionar ponto.'
                  : 'Erro ao remover ponto.',
              'error',
            )
            // Rollback trazendo os dados reais do banco
            const [weekly, monthly] = await Promise.all([
              fetchWeeklyRanking(),
              fetchMonthlyRanking(),
            ])
            setWeeklyRows(weekly)
            setMonthlyRows(monthly)
          } finally {
            inFlightPointsRef.current = Math.max(
              inFlightPointsRef.current - 1,
              0,
            )
            if (inFlightPointsRef.current === 0) {
              void syncPointRankings()
            }
          }
        })

      playerQueuesRef.current.set(playerId, nextTask)
    },
    [notify, syncPointRankings, weekKey],
  )

  const handleAddPoint = (player: WeeklyRankingRow) => {
    enqueuePointMutation(player, 1)
  }

  const handleRemovePoint = (player: WeeklyRankingRow) => {
    if (player.points <= 0) return
    enqueuePointMutation(player, -1)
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
    { key: 'hall', label: 'Vencedores', icon: Crown },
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition sm:px-3.5 sm:text-sm"
              >
                <LogIn className="h-4 w-4" />
                <span>
                  Entrar<span className="hidden sm:inline"> / Cadastrar</span>
                </span>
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
          <div key={currentTab} className="tab-panel-enter">
            {currentTab === 'weekly' && (
              <WeeklyRankingView
                rows={weeklyRows}
                weekKey={weekKey}
                currentChampion={currentChampion}
                isAdmin={isAdmin}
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
          </div>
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
            notify('Campeão da semana registrado em Vencedores!')
          }}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-4 left-4 right-4 z-50 sm:bottom-5 sm:left-auto sm:right-5 sm:max-w-sm">
          <div
            className={`rounded-xl border px-4 py-3 text-center text-sm font-semibold shadow-2xl backdrop-blur sm:text-left ${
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
