import {
  CalendarClock,
  Crown,
  Loader2,
  Minus,
  Plus,
  Swords,
  Trophy,
} from 'lucide-react'
import type { WeeklyChampion, WeeklyRankingRow } from '../types/database'
import { Avatar } from './Avatar'

interface WeeklyRankingViewProps {
  rows: WeeklyRankingRow[]
  currentChampion: WeeklyChampion | null
  isAdmin: boolean
  busyAction: { playerId: string; type: 'add' | 'remove' } | null
  onAddPoint: (player: WeeklyRankingRow) => void
  onRemovePoint: (player: WeeklyRankingRow) => void
  onOpenChampionModal: (candidates: WeeklyRankingRow[], isTiebreaker: boolean) => void
}

export function WeeklyRankingView({
  rows,
  currentChampion,
  isAdmin,
  busyAction,
  onAddPoint,
  onRemovePoint,
  onOpenChampionModal,
}: WeeklyRankingViewProps) {
  const maxPoints = rows[0]?.points ?? 0
  const leaders = maxPoints > 0 ? rows.filter((r) => r.points === maxPoints) : []
  const hasTieForFirst = leaders.length > 1
  const topThree = rows.slice(0, 3)

  return (
    <div className="space-y-6">
      {/* Banner da Semana */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
            <CalendarClock className="h-3.5 w-3.5" />
            Reseta toda sexta às 23:59
          </div>
          <h2 className="mt-2 text-xl font-bold text-white sm:text-2xl">
            Campeonato da Semana
          </h2>
        </div>

        {isAdmin && rows.length > 0 && maxPoints > 0 && (
          <button
            type="button"
            onClick={() =>
              onOpenChampionModal(
                hasTieForFirst ? leaders : rows,
                hasTieForFirst,
              )
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 transition shrink-0"
          >
            {hasTieForFirst ? (
              <>
                <Swords className="h-4 w-4" />
                Definir Campeão do X1
              </>
            ) : (
              <>
                <Trophy className="h-4 w-4" />
                {currentChampion ? 'Alterar Campeão' : 'Cravar Campeão'}
              </>
            )}
          </button>
        )}
      </div>

      {/* Campeão já registrado nesta semana */}
      {currentChampion && currentChampion.champion && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="relative">
              <Avatar
                name={currentChampion.champion.nickname}
                url={currentChampion.champion.avatar_url}
                size="lg"
                ringColor="#fbbf24"
              />
              <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow">
                <Crown className="h-3.5 w-3.5" />
              </span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Campeão da Semana
                </span>
                {currentChampion.was_tiebreaker && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-bold text-rose-300">
                    <Swords className="h-3 w-3" />
                    Venceu no X1
                  </span>
                )}
              </div>
              <p className="text-lg font-bold text-white">
                {currentChampion.champion.nickname}
              </p>
              {currentChampion.notes && (
                <p className="text-xs text-amber-200/80">{currentChampion.notes}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Alerta automático de Empate (X1) */}
      {!currentChampion && hasTieForFirst && (
        <div className="flex flex-col gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300">
              <Swords className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-rose-200">
                Empate na liderança ({maxPoints} {maxPoints === 1 ? 'ponto' : 'pontos'}) — Hora do X1!
              </h3>
              <p className="mt-0.5 text-sm text-rose-200/80">
                Disputa de desempate entre{' '}
                <strong className="text-white">
                  {leaders.map((l) => l.nickname).join(', ')}
                </strong>
                . Quem ganhar o X1 leva o brinde!
              </p>
            </div>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onOpenChampionModal(leaders, true)}
              className="shrink-0 rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-400 transition"
            >
              Registrar Vencedor do X1
            </button>
          )}
        </div>
      )}

      {/* Estado vazio */}
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-10 text-center">
          <Trophy className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-3 text-base font-semibold text-slate-300">
            Nenhum jogador cadastrado ainda
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Peça para os colegas criarem conta em &ldquo;Entrar / Cadastrar&rdquo; para aparecerem na tabela!
          </p>
        </div>
      ) : (
        <>
          {/* Pódio Top 3 */}
          {topThree.length >= 2 && maxPoints > 0 && (
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
              {[topThree[1], topThree[0], topThree[2]].map((player, idx) => {
                if (!player) return <div key={idx} />
                const isFirst = idx === 1
                const isSecond = idx === 0
                const medalColor = isFirst
                  ? '#fbbf24'
                  : isSecond
                    ? '#cbd5e1'
                    : '#d97706'
                const badgeBg = isFirst
                  ? 'bg-amber-400 text-slate-950'
                  : isSecond
                    ? 'bg-slate-300 text-slate-950'
                    : 'bg-amber-700 text-white'

                return (
                  <div
                    key={player.player_id}
                    className={`flex flex-col items-center rounded-2xl border p-3 sm:p-5 text-center ${
                      isFirst
                        ? 'border-amber-400/40 bg-gradient-to-b from-amber-500/15 to-slate-900 -mt-1 sm:-mt-2'
                        : 'border-slate-800 bg-slate-900/80 mt-2'
                    }`}
                  >
                    <span
                      className={`mb-2 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-black ${badgeBg}`}
                    >
                      {player.position}º
                    </span>
                    <Avatar
                      name={player.nickname}
                      url={player.avatar_url}
                      size={isFirst ? 'lg' : 'md'}
                      ringColor={medalColor}
                    />
                    <p className="mt-2.5 w-full truncate text-sm font-bold text-white">
                      {player.nickname}
                    </p>
                    <p className="mt-0.5 text-lg font-black text-emerald-400">
                      {player.points}
                      <span className="ml-1 text-xs font-medium text-slate-400">
                        {player.points === 1 ? 'pt' : 'pts'}
                      </span>
                    </p>
                  </div>
                )
              })}
            </div>
          )}

          {/* Lista completa */}
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <span>Classificação da Semana ({rows.length})</span>
              <span>{isAdmin ? 'Pontos / Ações Admin' : 'Pontos'}</span>
            </div>

            <div className="divide-y divide-slate-800/80">
              {rows.map((player) => {
                const isBusy = busyAction?.playerId === player.player_id
                const isAdding = isBusy && busyAction?.type === 'add'
                const isRemoving = isBusy && busyAction?.type === 'remove'
                const isLeader = player.points > 0 && player.points === maxPoints

                return (
                  <div
                    key={player.player_id}
                    className={`flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-slate-800/40 ${
                      isLeader ? 'bg-emerald-500/[0.04]' : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          player.position === 1 && player.points > 0
                            ? 'bg-amber-400/20 text-amber-300'
                            : player.position === 2 && player.points > 0
                              ? 'bg-slate-300/15 text-slate-200'
                              : player.position === 3 && player.points > 0
                                ? 'bg-amber-700/25 text-amber-400'
                                : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {player.position}º
                      </span>

                      <Avatar
                        name={player.nickname}
                        url={player.avatar_url}
                        size="md"
                      />

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white sm:text-base">
                          {player.nickname}
                        </p>
                        {player.nickname !== player.full_name && (
                          <p className="truncate text-xs text-slate-400">
                            {player.full_name}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                      <div className="min-w-[3.25rem] text-right">
                        <span className="text-lg font-black text-emerald-400 sm:text-xl">
                          {player.points}
                        </span>
                        <span className="ml-1 text-xs text-slate-500">
                          {player.points === 1 ? 'pt' : 'pts'}
                        </span>
                      </div>

                      {isAdmin && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy || player.points === 0}
                            onClick={() => onRemovePoint(player)}
                            title="Remover 1 ponto (corrigir erro)"
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-slate-300 hover:border-rose-500/60 hover:text-rose-300 disabled:opacity-45 transition"
                          >
                            {isRemoving ? (
                              <Loader2 className="h-4 w-4 animate-spin text-rose-400" />
                            ) : (
                              <Minus className="h-4 w-4" />
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onAddPoint(player)}
                            title="Adicionar +1 ponto"
                            className="flex h-9 min-w-[3.25rem] items-center justify-center gap-1 rounded-xl bg-emerald-500 px-3 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 active:scale-95 disabled:opacity-60 transition"
                          >
                            {isAdding ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                <Plus className="h-4 w-4 stroke-[3]" />1
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
