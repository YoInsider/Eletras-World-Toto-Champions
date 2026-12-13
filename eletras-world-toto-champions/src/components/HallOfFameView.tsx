import { Crown, Swords, Trash2, Trophy } from 'lucide-react'
import type { WeeklyChampion } from '../types/database'
import { formatWeekRange } from '../utils/dates'
import { Avatar } from './Avatar'

interface HallOfFameViewProps {
  champions: WeeklyChampion[]
  isAdmin: boolean
  onDeleteChampion: (weekKey: string) => void
}

interface TitleCount {
  id: string
  nickname: string
  fullName: string
  avatarUrl: string | null
  titles: number
  tiebreakerTitles: number
}

export function HallOfFameView({
  champions,
  isAdmin,
  onDeleteChampion,
}: HallOfFameViewProps) {
  const countsMap = new Map<string, TitleCount>()

  for (const item of champions) {
    if (!item.champion) continue
    const existing = countsMap.get(item.champion.id)
    if (existing) {
      existing.titles += 1
      if (item.was_tiebreaker) existing.tiebreakerTitles += 1
    } else {
      countsMap.set(item.champion.id, {
        id: item.champion.id,
        nickname: item.champion.nickname,
        fullName: item.champion.full_name,
        avatarUrl: item.champion.avatar_url,
        titles: 1,
        tiebreakerTitles: item.was_tiebreaker ? 1 : 0,
      })
    }
  }

  const titleLeaders = Array.from(countsMap.values()).sort(
    (a, b) => b.titles - a.titles || a.nickname.localeCompare(b.nickname),
  )

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/30 p-5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300">
          <Crown className="h-3.5 w-3.5" />
          Galeria de Campeões
        </div>
        <h2 className="mt-2 text-xl font-bold text-white sm:text-2xl">
          Hall da Fama
        </h2>
        <p className="text-sm text-slate-400">
          Histórico de quem já levou o brinde da semana (incluindo vitórias épicas no X1).
        </p>
      </div>

      {champions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-10 text-center">
          <Trophy className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-3 text-base font-semibold text-slate-300">
            Nenhum campeão semanal registrado ainda
          </p>
          <p className="mt-1 text-sm text-slate-500">
            No fim da semana, o admin registra o vencedor (ou o campeão do X1) e ele entra pra história aqui!
          </p>
        </div>
      ) : (
        <>
          {/* Quadro de Títulos */}
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
            <div className="border-b border-slate-800 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Maiores Vencedores
            </div>
            <div className="divide-y divide-slate-800/80">
              {titleLeaders.map((leader, index) => (
                <div
                  key={leader.id}
                  className="flex items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        index === 0
                          ? 'bg-amber-400/20 text-amber-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {index + 1}º
                    </span>
                    <Avatar
                      name={leader.nickname}
                      url={leader.avatarUrl}
                      size="md"
                      ringColor={index === 0 ? '#fbbf24' : undefined}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-white">
                        {leader.nickname}
                      </p>
                      {leader.tiebreakerTitles > 0 && (
                        <p className="text-xs text-rose-300">
                          {leader.tiebreakerTitles}{' '}
                          {leader.tiebreakerTitles === 1 ? 'título' : 'títulos'} no X1
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400/15 px-3 py-1 text-sm font-black text-amber-300">
                    <Trophy className="h-4 w-4" />
                    {leader.titles}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Linha do tempo semana a semana */}
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
            <div className="border-b border-slate-800 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Semanas Encerradas
            </div>
            <div className="divide-y divide-slate-800/80">
              {champions.map((entry) => (
                <div
                  key={entry.week_key}
                  className="flex items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      name={entry.champion?.nickname ?? '?'}
                      url={entry.champion?.avatar_url}
                      size="md"
                      ringColor="#fbbf24"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-bold text-white">
                          {entry.champion?.nickname ?? 'Jogador removido'}
                        </p>
                        {entry.was_tiebreaker && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-bold text-rose-300">
                            <Swords className="h-3 w-3" />
                            X1
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">
                        {formatWeekRange(entry.week_key)}
                        {entry.notes ? ` · ${entry.notes}` : ''}
                      </p>
                    </div>
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => onDeleteChampion(entry.week_key)}
                      title="Remover registro de campeão"
                      className="rounded-lg p-2 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
