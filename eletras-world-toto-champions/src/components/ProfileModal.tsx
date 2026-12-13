import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Camera, Loader2, Shield, X } from 'lucide-react'
import { useAuth } from '../contexts/authContext'
import { updateProfileData, uploadUserAvatar } from '../services/totoService'
import { Avatar } from './Avatar'

interface ProfileModalProps {
  open: boolean
  onClose: () => void
  onUpdated: () => void
}

export function ProfileModal({ open, onClose, onUpdated }: ProfileModalProps) {
  const { profile, user, isAdmin, refreshProfile } = useAuth()
  const [fullName, setFullName] = useState(profile?.full_name ?? '')
  const [nickname, setNickname] = useState(
    profile && profile.nickname !== profile.full_name ? profile.nickname : '',
  )
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  if (!open || !profile) return null

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setError(null)
    setSuccess(null)
    setUploading(true)
    try {
      await uploadUserAvatar(profile.id, file)
      await refreshProfile()
      onUpdated()
      setSuccess('Foto de avatar atualizada!')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar imagem.')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (!fullName.trim()) {
      setError('O nome completo não pode ficar vazio.')
      return
    }

    setSaving(true)
    try {
      await updateProfileData(profile.id, {
        full_name: fullName.trim(),
        nickname: nickname.trim() || fullName.trim(),
      })
      await refreshProfile()
      onUpdated()
      setSuccess('Perfil atualizado com sucesso!')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar perfil.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">Meu Perfil</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isAdmin && (
          <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            <Shield className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              Conta <strong>Admin</strong> — você gerencia jogadores e pontos, e
              não entra nas tabelas de ranking.
            </span>
          </div>
        )}

        <div className="mb-6 flex flex-col items-center gap-3">
          <div className="relative">
            <Avatar name={profile.nickname} url={profile.avatar_url} size="xl" />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-slate-950 shadow-lg hover:bg-emerald-400 disabled:opacity-60 transition"
              title="Alterar foto de avatar"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-slate-300">{user?.email}</p>
            <p className="text-xs text-slate-500">
              PNG, JPG, WebP ou GIF animado (máx. 11 MB)
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Nome completo *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Apelido <span className="font-normal normal-case text-slate-500">(opcional)</span>
            </label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Se vazio, usamos seu nome completo"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-300">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 transition"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Salvar Alterações
          </button>
        </form>
      </div>
    </div>
  )
}
