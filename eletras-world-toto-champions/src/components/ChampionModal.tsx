import { useState, type FormEvent } from 'react'
import { Loader2, Swords, Trophy, X } from 'lucide-react'
import { saveWeeklyChampion } from '../services/totoService'
import type { WeeklyRankingRow } from '../types/database'
import { formatWeekRange } from '../utils/dates'
import { Avatar } from './Avatar'

interface ChampionModalProps {
  open: boolean
  weekKey: string
  candidates: WeeklyRankingRow[]
  defaultTiebreaker: boolean
  onClose: () => void
  onSaved: () => void
}

export function ChampionModal({
  open,
  weekKey,
  candidates,
  defaultTiebreaker,
  onClose,
  onSaved,
}: ChampionModalProps) {
  const [selectedId, setSelectedId] = useState(candidates[0]?.player_id ?? '')
  const [wasTiebreaker, setWasTiebreaker] = useState(defaultTiebreaker)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  const effectiveSelectedId = selectedId || candidates[0]?.player_id || ''

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!effectiveSelectedId) {
      setError('Selecione o campeão.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      await saveWeeklyChampion({
        weekKey,
        championId: effectiveSelectedId,
        wasTiebreaker,
        notes,
      })
      onSaved()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar campeão.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {wasTiebreaker ? (
              <Swords className="h-5 w-5 text-amber-400" />
            ) : (
              <Trophy className="h-5 w-5 text-amber-400" />
            )}
            <h2 className="text-lg font-bold text-white">
              {wasTiebreaker
                ? 'Registrar Vencedor do X1'
                : 'Registrar Campeão da Semana'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-sm text-slate-400">
          Semana: <span className="font-semibold text-slate-200">{formatWeekRange(weekKey)}</span>
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {candidates.map((player) => {
              const selected = effectiveSelectedId === player.player_id
              return (
                <button
                  key={player.player_id}
                  type="button"
                  onClick={() => setSelectedId(player.player_id)}
                  className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition ${
                    selected
                      ? 'border-amber-400 bg-amber-400/10'
                      : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Avatar
                      name={player.nickname}
                      url={player.avatar_url}
                      size="sm"
                    />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {player.nickname}
                      </p>
                      {player.nickname !== player.full_name && (
                        <p className="text-xs text-slate-400">{player.full_name}</p>
                      )}
                    </div>
                  </div>
                  <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-emerald-400">
                    {player.points} {player.points === 1 ? 'pt' : 'pts'}
                  </span>
                </button>
              )
            })}
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={wasTiebreaker}
              onChange={(e) => setWasTiebreaker(e.target.checked)}
              className="h-4 w-4 accent-amber-400"
            />
            <span>Decidido no X1 de desempate</span>
          </label>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Observação <span className="font-normal normal-case text-slate-500">(opcional)</span>
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: Venceu o X1 final por 7x5"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving || candidates.length === 0}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Confirmar Campeão
          </button>
        </form>
      </div>
    </div>
  )
}
