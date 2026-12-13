import { useRef, useState, type ChangeEvent } from 'react'
import {
  AlertTriangle,
  Camera,
  Check,
  Loader2,
  Pencil,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import {
  deletePlayerAccount,
  updateProfileData,
  uploadUserAvatar,
} from '../services/totoService'
import type { Profile } from '../types/database'
import { Avatar } from './Avatar'

interface AdminPanelViewProps {
  players: Profile[]
  onRefresh: () => Promise<void>
  onNotify: (message: string, type?: 'success' | 'error') => void
}

export function AdminPanelView({
  players,
  onRefresh,
  onNotify,
}: AdminPanelViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editFullName, setEditFullName] = useState('')
  const [editNickname, setEditNickname] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmDeletePlayer, setConfirmDeletePlayer] =
    useState<Profile | null>(null)
  const [deleting, setDeleting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [avatarTargetId, setAvatarTargetId] = useState<string | null>(null)

  const startEdit = (player: Profile) => {
    setEditingId(player.id)
    setEditFullName(player.full_name)
    setEditNickname(player.nickname !== player.full_name ? player.nickname : '')
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditFullName('')
    setEditNickname('')
  }

  const saveEdit = async (playerId: string) => {
    if (!editFullName.trim()) {
      onNotify('O nome completo não pode ficar vazio.', 'error')
      return
    }
    setBusyId(playerId)
    try {
      await updateProfileData(playerId, {
        full_name: editFullName.trim(),
        nickname: editNickname.trim() || editFullName.trim(),
      })
      await onRefresh()
      cancelEdit()
      onNotify('Jogador atualizado!')
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Erro ao atualizar jogador.',
        'error',
      )
    } finally {
      setBusyId(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!confirmDeletePlayer) return
    setDeleting(true)
    try {
      const removedName = confirmDeletePlayer.nickname
      await deletePlayerAccount(confirmDeletePlayer.id)
      setConfirmDeletePlayer(null)
      await onRefresh()
      onNotify(`Cadastro de ${removedName} removido permanentemente.`)
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Erro ao remover jogador.',
        'error',
      )
    } finally {
      setDeleting(false)
    }
  }

  const triggerAvatarUpload = (playerId: string) => {
    setAvatarTargetId(playerId)
    fileInputRef.current?.click()
  }

  const handleAvatarSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !avatarTargetId) return

    setBusyId(avatarTargetId)
    try {
      await uploadUserAvatar(avatarTargetId, file)
      await onRefresh()
      onNotify('Avatar do jogador atualizado!')
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Erro ao enviar avatar.',
        'error',
      )
    } finally {
      setBusyId(null)
      setAvatarTargetId(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/25 p-5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300">
          <Shield className="h-3.5 w-3.5" />
          Área Restrita
        </div>
        <h2 className="mt-2 text-xl font-bold text-white sm:text-2xl">
          Gerenciar Jogadores
        </h2>
        <p className="text-sm text-slate-400">
          Edite nome, apelido, foto de avatar ou remova o cadastro de um jogador. Novos jogadores se cadastram direto pela tela inicial.
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={handleAvatarSelected}
        className="hidden"
      />

      {players.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-10 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-3 text-base font-semibold text-slate-300">
            Nenhum jogador cadastrado ainda
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Assim que os colegas criarem conta, eles aparecerão aqui para gerenciamento.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
          <div className="border-b border-slate-800 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Jogadores ({players.length})
          </div>

          <div className="divide-y divide-slate-800/80">
            {players.map((player) => {
              const isEditing = editingId === player.id
              const isBusy = busyId === player.id

              return (
                <div key={player.id} className="p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative">
                        <Avatar
                          name={player.nickname}
                          url={player.avatar_url}
                          size="md"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => triggerAvatarUpload(player.id)}
                          title="Trocar foto do jogador"
                          className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-slate-200 ring-2 ring-slate-900 hover:bg-emerald-500 hover:text-slate-950 transition"
                        >
                          <Camera className="h-3 w-3" />
                        </button>
                      </div>

                      {isEditing ? (
                        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
                          <input
                            type="text"
                            value={editFullName}
                            onChange={(e) => setEditFullName(e.target.value)}
                            placeholder="Nome completo"
                            className="w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                          />
                          <input
                            type="text"
                            value={editNickname}
                            onChange={(e) => setEditNickname(e.target.value)}
                            placeholder="Apelido (opcional)"
                            className="w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                          />
                        </div>
                      ) : (
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-white">
                            {player.nickname}
                          </p>
                          <p className="truncate text-xs text-slate-400">
                            {player.full_name}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => saveEdit(player.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            Salvar
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:text-white transition"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startEdit(player)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-500 transition"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Editar
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeletePlayer(player)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remover
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Modal de confirmação de remoção definitiva */}
      {confirmDeletePlayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-400">
                <AlertTriangle className="h-5 w-5" />
                <h3 className="text-lg font-bold text-white">
                  Remover Jogador
                </h3>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeletePlayer(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3">
              <Avatar
                name={confirmDeletePlayer.nickname}
                url={confirmDeletePlayer.avatar_url}
                size="md"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">
                  {confirmDeletePlayer.nickname}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {confirmDeletePlayer.full_name}
                </p>
              </div>
            </div>

            <p className="mb-6 text-sm text-slate-300">
              Tem certeza que deseja remover{' '}
              <strong className="text-white">
                {confirmDeletePlayer.nickname}
              </strong>
              ? O cadastro, pontos, foto de avatar e histórico dele serão
              apagados permanentemente.
            </p>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeletePlayer(null)}
                className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-500 px-4 py-2 text-sm font-bold text-white hover:bg-rose-400 disabled:opacity-60 transition"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                Sim, remover
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
