import { Calendar, Medal } from 'lucide-react'
import type { MonthlyRankingRow } from '../types/database'
import { formatMonthLabel } from '../utils/dates'
import { Avatar } from './Avatar'

interface MonthlyRankingViewProps {
  rows: MonthlyRankingRow[]
  monthKey: string
}

export function MonthlyRankingView({ rows, monthKey }: MonthlyRankingViewProps) {
  const maxPoints = rows[0]?.points ?? 0

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/30 p-5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300">
          <Calendar className="h-3.5 w-3.5" />
          Acumulado do Mês
        </div>
        <h2 className="mt-2 text-xl font-bold text-white sm:text-2xl">
          Ranking Mensal — {formatMonthLabel(monthKey)}
        </h2>
        <p className="text-sm text-slate-400">
          Soma todas as vitórias do mês inteiro (continua contando mesmo após o reset de sexta).
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-10 text-center">
          <Medal className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-3 text-base font-semibold text-slate-300">
            Nenhum jogador no ranking mensal ainda
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>Classificação Mensal ({rows.length})</span>
            <span>Pontos no Mês</span>
          </div>

          <div className="divide-y divide-slate-800/80">
            {rows.map((player) => {
              const barWidth =
                maxPoints > 0 ? Math.round((player.points / maxPoints) * 100) : 0

              return (
                <div
                  key={player.player_id}
                  className="px-4 py-3.5 transition hover:bg-slate-800/40"
                >
                  <div className="flex items-center justify-between gap-3">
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

                    <div className="shrink-0 text-right">
                      <span className="text-lg font-black text-cyan-400 sm:text-xl">
                        {player.points}
                      </span>
                      <span className="ml-1 text-xs text-slate-500">
                        {player.points === 1 ? 'pt' : 'pts'}
                      </span>
                    </div>
                  </div>

                  {maxPoints > 0 && (
                    <div className="mt-2.5 ml-10 h-1.5 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-500"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
